/**
 * backend/src/services/identity.js
 *
 * Resolve a identidade (userId) a partir de um token JWT recebido no header
 * Authorization. Contrato confirmado por e-mail com o time da HelloYotta —
 * professor e aluno usam mecanismos de verificação DIFERENTES:
 *
 *  - Token do PROFESSOR: { sub, role: "professor", turma_id, iat, exp },
 *    assinado com QUBITJR_JWT_SECRET (HMAC compartilhado) — verificado
 *    LOCALMENTE aqui, sem chamada de rede.
 *  - Token do ALUNO: { id_usuario, sub, iss: "helloyotta-auth",
 *    aud: "qubitjr", turma_id, iat, exp }, assinado com uma chave que a
 *    HelloYotta NÃO compartilha — verificado remotamente via
 *    services/helloyotta.js#verifyStudentToken (POST /api/auth/verify-token).
 *
 * Os dois formatos têm `sub`, mas só o do professor tem `role`. Usamos isso
 * pra rotear qual verificação aplicar (ver verifyAndDecode). O peek inicial
 * é sempre inseguro (não verificado) — só usado pra decidir o caminho, nunca
 * pra confiar na identidade em si.
 *
 * Cache de verificação de aluno: identityMiddleware roda em toda request
 * (ver backend/src/index.js), então sem cache um cliente fazendo polling
 * (ex.: LiveWatch) reverifica o MESMO token a cada chamada — cada uma bate
 * na HelloYotta e conta como leitura no Firestore deles. Estourou a cota de
 * leituras do plano Spark por causa disso (2026-08). Corrigido guardando o
 * resultado da verificação em memória, chaveado pelo token, até o `exp` do
 * próprio JWT vencer: um token só é verificado remotamente uma vez.
 */

const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { createClient } = require('@supabase/supabase-js');
const { verifyStudentToken } = require('./helloyotta');

// Cache compartilhado entre instâncias (tabela token_verification_cache, ver
// migrations/20261201_token_verification_cache.sql). Best-effort: qualquer
// erro cai de volta pra verificação remota normal. Só guarda verificações
// ACEITAS, chaveadas por sha256 do token.
const SHARED_CACHE_PURGE_CHANCE = 0.02;
let _supabase = null;
function getSharedDb() {
    if (_supabase) return _supabase;
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) return null;
    _supabase = createClient(url, key);
    return _supabase;
}

function hashToken(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
}

async function readSharedClaims(token) {
    const db = getSharedDb();
    if (!db) return undefined;
    try {
        const { data, error } = await db
            .from('token_verification_cache')
            .select('claims, expires_at')
            .eq('token_hash', hashToken(token))
            .maybeSingle();
        if (error || !data) return undefined;
        const expiresAt = Date.parse(data.expires_at);
        if (!(expiresAt > Date.now())) return undefined;
        return { claims: data.claims, expiresAt };
    } catch (_) {
        return undefined;
    }
}

async function writeSharedClaims(token, claims, peek) {
    const db = getSharedDb();
    if (!db || !claims || !peek || typeof peek.exp !== 'number') return;
    try {
        await db.from('token_verification_cache').upsert({
            token_hash: hashToken(token),
            claims,
            expires_at: new Date(peek.exp * 1000).toISOString(),
        }, { onConflict: 'token_hash' });
        // Limpeza oportunista: em ~2% das escritas apaga linhas já expiradas
        // (usa idx_token_verification_cache_expires). Evita cron e mantém a
        // tabela pequena sem custo em toda escrita.
        if (Math.random() < SHARED_CACHE_PURGE_CHANCE) {
            await db.from('token_verification_cache')
                .delete()
                .lt('expires_at', new Date().toISOString());
        }
    } catch (_) { /* best-effort */ }
}

// token -> { claims, expiresAt (ms epoch) }. Local ao processo — não
// sobrevive a cold start em serverless, mas já elimina a reverificação
// repetida numa mesma instância quente (o caso comum de polling).
const studentTokenCache = new Map();
// token -> Promise da verificação remota em andamento (ver verifyAndDecode).
const inflightStudentVerifications = new Map();

function getCachedStudentClaims(token) {
    const entry = studentTokenCache.get(token);
    if (!entry) return undefined; // undefined = "não cacheado" (claims em si pode ser null)
    if (Date.now() >= entry.expiresAt) {
        studentTokenCache.delete(token);
        return undefined;
    }
    return entry.claims;
}

function setCachedStudentClaims(token, claims, peek) {
    // Sem `exp` no peek não dá pra saber até quando o cache é válido — não
    // cacheia, pra não reter claims (ou uma rejeição) indefinidamente.
    if (!peek || typeof peek.exp !== 'number') return;
    studentTokenCache.set(token, { claims, expiresAt: peek.exp * 1000 });
}

function decodeJwtPayloadUnsafe(token) {
    try {
        if (!token || typeof token !== 'string') return null;
        const parts = token.split('.');
        if (parts.length < 2) return null;
        const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        const padded = b64 + '='.repeat((4 - (b64.length % 4 || 4)) % 4);
        const json = Buffer.from(padded, 'base64').toString('utf8');
        return JSON.parse(json);
    } catch (_) {
        return null;
    }
}

/**
 * Verificação local do token do PROFESSOR OU ADMIN (HMAC, QUBITJR_JWT_SECRET)
 * - mesmo formato/segredo pros dois, só o `role` nas claims muda. Trade-off
 * aceito conscientemente: com HMAC, quem verifica também consegue assinar -
 * se QUBITJR_JWT_SECRET vazar do nosso lado, dá pra forjar token de
 * professor OU admin. Guardar como segredo de verdade (nunca commitar,
 * nunca logar).
 */
function verifyTeacherToken(token) {
    const secret = process.env.QUBITJR_JWT_SECRET;

    if (!secret) {
        console.warn('[identity] QUBITJR_JWT_SECRET não configurada — aceitando token de professor SEM verificar assinatura (inseguro, só ok fora de produção)');
        return decodeJwtPayloadUnsafe(token);
    }

    try {
        return jwt.verify(token, secret, { algorithms: ['HS256'] });
    } catch (err) {
        console.warn('[identity] Token de professor rejeitado — assinatura inválida ou expirada:', err.message);
        return null;
    }
}

/**
 * Roteia pra verificação certa com base no formato das claims (peek
 * inseguro só pra decidir o caminho). Assíncrono porque a verificação do
 * aluno é uma chamada de rede pra HelloYotta.
 *
 * [2026-10] `peek.role === 'professor'` sozinho NÃO é suficiente pra decidir
 * o caminho local (achado em produção: professor logando pela URL da
 * HelloYotta recebia 401 sempre, mesmo com token recém-emitido). O token
 * LOCAL legado (QUBITJR_JWT_SECRET, HS256) é {sub, role, turma_id, iat, exp}
 * — SEM `iss`. Só que a HelloYotta hoje manda o professor logar com o
 * idToken do Firebase (ver WebInterface.js#extractAuthParams), que TAMBÉM
 * carrega `role: "professor"` (custom claim deles) mas é assinado RS256
 * pelo Firebase, com `iss: "https://securetoken.google.com/..."` — caía
 * aqui mesmo assim (role bate), e `jwt.verify(token, QUBITJR_JWT_SECRET,
 * {algorithms:['HS256']})` rejeita IMEDIATAMENTE com "invalid algorithm",
 * nunca verifica de verdade. `iss` ausente é o sinal confiável de "token
 * local legado"; qualquer token com `iss` (Firebase OU helloyotta-auth) só
 * a HelloYotta sabe verificar — mesmo caminho remoto do aluno, ver
 * verifyStudentToken em services/helloyotta.js (aceita idToken Firebase cru
 * OU o authToken próprio deles, não só o formato "aluno").
 *
 * [2026-10] `role === 'admin'` entra na MESMA checagem de `role === 'professor'`
 * acima - mesmo formato/segredo de token local, só o valor de `role` muda
 * (ver GET /api/assignments/official e GET/PUT /:id/project em
 * routes/assignments.js, que distinguem admin de professor-autor por esse
 * campo). Sem isso, um token admin sem `iss` cairia no caminho remoto de
 * verificação do aluno e seria rejeitado sempre - mesma classe do bug já
 * documentado acima pro professor via Firebase, só que pro lado local.
 */
async function verifyAndDecode(token) {
    const peek = decodeJwtPayloadUnsafe(token);
    if (!peek) return null;

    // Sessão do QubitJr (emitida por POST /api/auth/session): verificada
    // localmente, sem chamada de rede à HelloYotta.
    if (peek.iss === SESSION_ISSUER) return verifySessionToken(token);

    if ((peek.role === 'professor' || peek.role === 'admin') && !peek.iss) {
        return verifyTeacherToken(token);
    }

    // Token verificado remotamente (aluno, ou professor via idToken Firebase
    // — ver docblock acima): só a HelloYotta consegue verificar a assinatura.
    const mode = process.env.HELLOYOTTA_MODE || 'mock';
    if (mode === 'mock') {
        console.warn('[identity] HELLOYOTTA_MODE=mock — aceitando token SEM verificação remota (inseguro, só ok fora de produção)');
        return peek;
    }

    const cached = getCachedStudentClaims(token);
    if (cached !== undefined) return cached;

    // [2026-11-30] Dedupe de verificações em andamento: ao abrir o editor o
    // front dispara ~8 requests /api/* em paralelo com o MESMO token, e o
    // cache acima só é preenchido depois do await — todos davam miss e cada
    // um batia em POST /api/auth/verify-token da HelloYotta (8 chamadas em
    // ~3s, reportado por eles). Requests concorrentes agora compartilham a
    // mesma Promise.
    const pending = inflightStudentVerifications.get(token);
    if (pending) return pending;

    const promise = verifyRemoteAndCache(token, peek).finally(() => {
        inflightStudentVerifications.delete(token);
    });
    inflightStudentVerifications.set(token, promise);
    return promise;
}

async function verifyRemoteAndCache(token, peek) {
    // Outra instância pode já ter verificado este token — evita nova chamada
    // à HelloYotta.
    const shared = await readSharedClaims(token);
    if (shared) {
        studentTokenCache.set(token, shared);
        return shared.claims;
    }

    let claims = await verifyStudentToken(token);
    if (!claims) {
        console.warn('[identity] Token rejeitado pela verificação remota da HelloYotta');
    } else if (peek.role) {
        // verifyStudentToken só devolve {sub, id_usuario, turma_id} (contrato
        // aluno) — sem isso, um professor verificado por este mesmo caminho
        // perderia req.role==='professor' (routes/assignments.js e o limite
        // diário de projetos em db.js dependem dele). `peek.role` já é
        // confiável aqui: a chamada remota acima validou a assinatura do
        // MESMO token de onde peek veio, então seus outros campos (inclusive
        // role) não são forjáveis — qualquer adulteração teria invalidado a
        // assinatura e `claims` já seria null.
        claims = { ...claims, role: peek.role };
    }
    // Cacheia os dois desfechos (aceito e rejeitado) — uma rejeição também
    // não deve ser reverificada a cada request do mesmo token inválido.
    setCachedStudentClaims(token, claims, peek);
    // Await: em serverless a função pode ser congelada após a resposta, e o
    // write em background se perderia.
    await writeSharedClaims(token, claims, peek);
    return claims;
}

// ---------------------------------------------------------------------------
// Sessão do QubitJr. A HelloYotta passou a mandar token de 1 h na URL; a
// primeira chamada do app o troca (POST /api/auth/session, ver index.js) por
// um JWT NOSSO de vida mais longa, que carrega as mesmas claims de identidade
// (sub, id_usuario, role, turma_id...) pra que as leituras locais do cliente
// (decodeJwtPayloadUnsafe) continuem funcionando. Verificação 100% local.
// ---------------------------------------------------------------------------
const SESSION_ISSUER = 'qubitjr-session';
const SESSION_TTL_SECONDS = Number(process.env.QUBITJR_SESSION_TTL_SECONDS) || 8 * 60 * 60;
const SESSION_CARRIED_CLAIMS = ['sub', 'id_usuario', 'user_id', 'role', 'turma_id', 'school_id', 'name', 'nivel', 'grade', 'status'];

function getSessionSecret() {
    if (process.env.QUBITJR_SESSION_SECRET) return process.env.QUBITJR_SESSION_SECRET;
    // Fallback derivado: um segredo diferente do HMAC compartilhado com a
    // HelloYotta (eles não conseguem forjar uma sessão nossa com ele).
    const base = process.env.QUBITJR_JWT_SECRET;
    return base ? crypto.createHmac('sha256', base).update('qubitjr-session-v1').digest('hex') : null;
}

function issueSessionToken(claims, upstreamToken) {
    const secret = getSessionSecret();
    if (!secret || !claims) return null;
    const payload = {};
    for (const k of SESSION_CARRIED_CLAIMS) {
        if (claims[k] !== undefined && claims[k] !== null) payload[k] = claims[k];
    }
    if (!getUserIdFromClaims(payload)) return null;
    // Token ORIGINAL da HelloYotta, guardado só pra chamadas servidor-a-servidor
    // (roster, créditos - ver index.js req.upstreamToken): a HelloYotta não
    // reconhece a nossa sessão. Vale o que o original valer (1 h); depois disso
    // essas chamadas voltam a falhar até uma nova abertura pela URL deles.
    if (typeof upstreamToken === 'string' && upstreamToken && !upstreamToken.startsWith('Bearer')
        && (decodeJwtPayloadUnsafe(upstreamToken) || {}).iss !== SESSION_ISSUER) {
        payload.hy = upstreamToken;
    }
    // Sem `exp` do token original não limitamos a sessão por ele; com `exp`
    // a sessão NÃO passa de SESSION_TTL_SECONDS (o token de 1 h é só a
    // credencial da troca, não o teto da sessão).
    const token = jwt.sign(payload, secret, {
        algorithm: 'HS256',
        issuer: SESSION_ISSUER,
        expiresIn: SESSION_TTL_SECONDS,
    });
    const { exp } = jwt.decode(token);
    return { token, expiresAt: exp * 1000 };
}

function verifySessionToken(token) {
    const secret = getSessionSecret();
    if (!secret) {
        console.warn('[identity] Token de sessão recebido, mas QUBITJR_SESSION_SECRET/QUBITJR_JWT_SECRET não configurada');
        return null;
    }
    try {
        return jwt.verify(token, secret, { algorithms: ['HS256'], issuer: SESSION_ISSUER });
    } catch (err) {
        console.warn('[identity] Sessão rejeitada:', err.message);
        return null;
    }
}

function getUserIdFromClaims(claims) {
    if (!claims || typeof claims !== 'object') return null;
    return claims.user_id || claims.sub || claims.studentId || claims.id_usuario || null;
}

/**
 * turma_id embarcado no token — confirmado no contrato: tanto o token do
 * professor quanto o do aluno trazem `turma_id` assinado.
 * Não usar o parâmetro de URL `classId` (WebInterface.js) para isso — ele não
 * é assinado e qualquer cliente pode alterá-lo.
 */
function getTurmaIdFromClaims(claims) {
    if (!claims || typeof claims !== 'object') return null;
    return claims.turma_id || claims.turmaId || claims.classroom_id || null;
}

/**
 * Status de presença (ex.: "presente") embarcado no token pela HelloYotta.
 * Ainda não confirmado no contrato — capturado, mas nenhuma rota depende disso hoje.
 */
function getPresenceStatusFromClaims(claims) {
    if (!claims || typeof claims !== 'object') return null;
    return claims.status || claims.presence_status || null;
}

/**
 * Nível/ano escolar (ex.: "3" para 3º Ano) embarcado no token pela HelloYotta.
 * Ainda não confirmado no contrato com o mesmo nível de certeza de turma_id —
 * capturado com os mesmos nomes alternativos plausíveis de getTurmaIdFromClaims,
 * usado pela rota de assignments (routes/assignments.js) pra registrar/filtrar
 * missões por nível.
 */
function getNivelFromClaims(claims) {
    if (!claims || typeof claims !== 'object') return null;
    return claims.nivel || claims.grade || claims.gradeLevel || null;
}

module.exports = {
    verifyAndDecode,
    issueSessionToken,
    SESSION_ISSUER,
    getUserIdFromClaims,
    getTurmaIdFromClaims,
    getPresenceStatusFromClaims,
    getNivelFromClaims,
};
