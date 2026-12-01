/**
 * src/app/src/editor/ui/AssignmentAuthorBar.js
 *
 * Botão flutuante "Cadastrar aula" - existe em dois contextos (ver init()):
 * (1) quando o professor abre o editor em modo autor: editor.html?token=...
 * &teacherMode=author&projectName=Sistema+Solar (URL construída pela
 * HelloYotta, lançamento original de uma missão nova) - ver entry/editor.js
 * (editorMain) pro fluxo que cria um projeto novo em branco ANTES de
 * ScratchJr.appinit() rodar nesse modo; (2) quando o professor reabre um
 * projeto que JÁ é o molde de uma missão sua pela lobby normal (sem esse
 * parâmetro - Home.gotoEditor nunca inclui teacherMode=author, achado em
 * teste real), via GET /assignments/by-project/:id (_checkExistingMission).
 * Este módulo só cuida do botão e do registro da missão, não da criação do
 * projeto (isso é entry/editor.js, só no caso (1)).
 *
 * Ao clicar:
 *  1. Salva o projeto atual - ScratchJr.saveAndFlip navegaria de volta pro
 *     lobby depois de salvar, então usamos ScratchJr.saveProject direto
 *     (mesmo padrão de "salvar só, sem navegar" já usado por
 *     teacher.js:_releaseControl e LiveWatch.js:saveThenSignalReady -
 *     ambos chamam `ScratchJr.saveProject(null, fn, true)`).
 *  2. POST /api/assignments/register com { projectId: ScratchJr.currentProject }.
 *  3. Mostra confirmação reaproveitando Alert.js (mesmo balão usado pelo
 *     indicador "Saving" em Project.js) - erros usam window.alert, mesmo
 *     padrão simples já usado por teacher.js pra essa classe de UI
 *     flutuante fora do palco. Na sequência, _showContextPrompt() pede um
 *     contexto opcional (texto livre, salvo em assignments.hint_context,
 *     pré-preenchido da última vez) antes de _runHintFlow() gerar as
 *     dicas - ver docblocks daquelas duas.
 *  4. Se a URL trouxer um `returnUrl` válido (pedido da HelloYotta, e-mail
 *     2026-08), navega de volta pra lá depois da confirmação - ver
 *     isAllowedReturnUrl: só helloyotta.com/*.helloyotta.com, nunca um
 *     destino arbitrário (evita virar um open-redirect através do nosso
 *     domínio). Sem returnUrl ou com um valor que não passa na checagem,
 *     comportamento atual sem mudança nenhuma: fica no editor.
 *  5. Ao voltar pro returnUrl, ecoa activityId/projectName/authorId como
 *     query params (contrato confirmado com a HelloYotta) - assignmentId e
 *     projectName vêm direto do corpo da resposta de /register;
 *     authorId é o id do professor que está chamando. Não existe hoje
 *     nenhum lugar client-side que já exponha esse id (window.__AUTH_CONTEXT__
 *     só guarda studentId/classId - ver services/WebInterface.js), então
 *     decodificamos localmente o payload do próprio window.__AUTH_TOKEN__
 *     (peek inseguro, não-verificado - mesma técnica de
 *     backend/src/services/identity.js#decodeJwtPayloadUnsafe, só que aqui é
 *     só pra incluir um identificador na URL de retorno, nunca pra uma
 *     decisão de segurança).
 */

import ScratchJr from '../ScratchJr.js';
import Alert from './Alert.js';
import { newHTML, getUrlVars, frame } from '../../utils/lib.js';
import { decodeJwtPayloadUnsafe } from '../../utils/jwtUnsafe.js';
import { MANUAL_WHEN_TYPE } from '../../../../../shared/hintSchema.mjs';

const ALLOWED_RETURN_HOST = 'helloyotta.com';

export function isAllowedReturnUrl (raw) {
    if (!raw) {
        return false;
    }
    var url;
    try {
        url = new URL(raw);
    } catch (err) {
        return false; // não é uma URL absoluta válida - não arrisca
    }
    if (url.protocol !== 'https:') {
        return false; // nunca redireciona pra http:/javascript:/etc
    }
    var host = url.hostname.toLowerCase();
    return host === ALLOWED_RETURN_HOST || host.endsWith('.' + ALLOWED_RETURN_HOST);
}

/**
 * Id do professor autenticado, extraído das claims do próprio
 * window.__AUTH_TOKEN__ (mesmos nomes alternativos aceitos pelo backend em
 * identity.js#getUserIdFromClaims). Retorna null se não der pra determinar -
 * a chamada em _register() trata isso como "omite authorId", não como erro.
 */
export function getAuthorId () {
    var claims = decodeJwtPayloadUnsafe(window.__AUTH_TOKEN__);
    if (!claims) {
        return null;
    }
    return claims.user_id || claims.sub || claims.id_usuario || null;
}

const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
const API_BASE_URL = window.API_URL || (isLocal ? 'http://localhost:5000/api' : (window.location.origin + '/api'));

const IDLE_LABEL = '📋 Cadastrar aula';
// O clique faz PUT /assignments/:id/project: atualiza a MESMA missão (mesmo id,
// mesmo projeto-molde), nunca cria uma nova - por isso "Atualizar", não "Salvar".
const ADMIN_EDIT_IDLE_LABEL = '🔄 Atualizar missão (admin)';

let barEl = null;
let editHintsBtnEl = null;
let busy = false;
// Rótulo ocioso do botão flutuante - IDLE_LABEL no fluxo normal (criar/
// reautorar via /register), ADMIN_EDIT_IDLE_LABEL em initAdminEdit() (editar
// uma missão existente de QUALQUER dono, sem passar por /register). Decide
// qual _onClick usar (ver barEl.onclick em cada init) e o texto pro qual
// _finish()/_onAdminSaveClick voltam depois de salvar.
let idleLabel = IDLE_LABEL;
// Contexto livre (assignments.hint_context) da última vez que o professor
// escreveu um pra esta missão - preenchido por _checkExistingMission() (ver
// GET /assignments/by-project/:id) quando reabrindo um molde já existente;
// fica '' pra uma missão nova (teacherMode=author, ainda sem hint_context
// nenhum salvo). Pré-preenche a caixa de _showContextPrompt.
let cachedHintContext = '';
// Dicas JÁ salvas desta missão (assignments.hints) e o id da missão -
// preenchidos junto de cachedHintContext por _checkExistingMission(), só
// quando reabrindo um molde já existente (nunca no lançamento original
// via teacherMode=author, onde a missão ainda nem foi registrada). Alimenta
// o botão "✏️ Editar dicas" (_show()) e _openHintsEditor() - permite abrir a
// mesma tela de revisão (_showHintReview) direto sobre o que já está
// publicado, sem precisar regenerar via IA primeiro.
let cachedHints = [];
let cachedAssignmentId = null;

function authHeader () {
    var token = window.__AUTH_TOKEN__;
    return token ? {Authorization: 'Bearer ' + token} : {};
}

function apiFetch (path, options) {
    options = options || {};
    return fetch(API_BASE_URL + path, {
        ...options,
        headers: {'Content-Type': 'application/json', ...authHeader(), ...(options.headers || {})},
    });
}

/**
 * Rótulos amigáveis (PT-BR) pra when.type de cada dica gerada - o professor
 * vê isso ao lado do texto da dica na tela de revisão, pra entender quando
 * ela vai aparecer pro aluno, sem precisar decifrar o JSON cru devolvido
 * por POST /assignments/:id/generate-hints. Tipo desconhecido/futuro cai no
 * fallback genérico em vez de quebrar a tela de revisão.
 */
const HINT_WHEN_LABELS = {
    scene_missing: '🎬 aparece quando faltar essa cena',
    character_missing: '🧑 aparece quando esse personagem não existir ainda',
    character_no_script: '📝 aparece quando esse personagem não tiver nenhum script',
    character_missing_block_type: '🧩 aparece quando faltar esse tipo de bloco',
    message_not_received: '✉️ aparece quando a mensagem não for recebida por ninguém',
    default_character_present: '🧹 aparece quando o personagem default (Ruby) ainda estiver na cena',
    mission_intro: '🎬 sempre a primeira dica, assim que o aluno abrir a missão',
    [MANUAL_WHEN_TYPE]: '✍️ escrita por você - fica disponível até o aluno fechar, sem checagem automática',
};

export function hintWhenLabel (when) {
    var type = when && when.type;
    return HINT_WHEN_LABELS[type] || '💡 dica geral';
}

export default class AssignmentAuthorBar {
    /**
     * Dois jeitos de chegar no botão "Cadastrar aula":
     *  1. Lançamento original da HelloYotta (URL com teacherMode=author) -
     *     mostra na hora, sem round-trip nenhum.
     *  2. Reabertura normal de um projeto pela lobby (Home.gotoEditor nunca
     *     inclui teacherMode=author - achado em teste real) - só sabe se
     *     este projeto é o molde de uma missão própria perguntando ao
     *     servidor (_checkExistingMission), então tem uma pequena latência
     *     assíncrona antes do botão aparecer, se aparecer.
     */
    static init () {
        if (getUrlVars().teacherMode === 'author') {
            AssignmentAuthorBar._show();
            AssignmentAuthorBar._checkExistingMission();
            return;
        }
        AssignmentAuthorBar._checkExistingMission();
    }

    /**
     * Só vale a pena perguntar ao servidor se o token é de professor (role
     * vem das claims, mesmo peek inseguro de decodeJwtPayloadUnsafe já usado
     * acima pra authorId) - evita uma chamada de rede desperdiçada pro caso
     * de longe mais comum (aluno abrindo o próprio projeto de missão, que
     * também tem assignment_id setado mas não é dele autorar). A checagem
     * de verdade (dono do projeto/autor da missão bate com quem está
     * chamando) continua sendo feita no servidor, tanto aqui (GET
     * /assignments/by-project/:id) quanto no clique de verdade (POST
     * /assignments/register) - este filtro client-side é só uma otimização,
     * nunca uma fronteira de segurança.
     *
     * O botão aparece sempre que a chamada for bem-sucedida (res.ok),
     * mesmo quando `data.assignment` vier nulo (projeto ainda não é uma
     * missão) - professor ou admin abrindo um projeto qualquer fora do
     * fluxo teacherMode=author (ex.: link direto ?pmd5=...&token=..., sem
     * esse parâmetro) ainda pode querer cadastrá-lo como missão pela
     * primeira vez; quem decide create-vs-update de verdade é o /register
     * no backend (via project.assignment_id), nunca esta checagem. Se
     * `data` vier nulo (resposta não-ok: 401, projeto de outro dono via
     * algum fluxo futuro, etc.) o botão não aparece - aí sim o professor
     * não tem nada a fazer aqui.
     */
    static _checkExistingMission () {
        if (!ScratchJr.currentProject) {
            return;
        }
        var claims = decodeJwtPayloadUnsafe(window.__AUTH_TOKEN__);
        if (!claims || (claims.role !== 'professor' && claims.role !== 'admin')) {
            return;
        }
        apiFetch('/assignments/by-project/' + encodeURIComponent(ScratchJr.currentProject))
            .then(function (res) {
                return res.ok ? res.json() : null;
            })
            .then(function (data) {
                if (!data) {
                    return;
                }
                if (data.assignment) {
                    cachedHintContext = data.assignment.hintContext || '';
                    cachedHints = Array.isArray(data.assignment.hints) ? data.assignment.hints : [];
                    cachedAssignmentId = data.assignment.id;
                }
                AssignmentAuthorBar._show();
                if (data.assignment) AssignmentAuthorBar._captureMissingImages(data.assignment.id);
            })
            .catch(function () {}); // best-effort - nunca quebra o boot do editor
    }

    static _show () {
        if (!barEl) {
            barEl = newHTML('button', 'assignmentAuthorBtn', document.body);
            barEl.type = 'button';
            barEl.textContent = idleLabel;
            barEl.onclick = AssignmentAuthorBar._onClick;
        }
        // Só existe quando reabrindo um molde que JÁ tem pelo menos uma dica
        // salva (cachedHints preenchido por _checkExistingMission logo antes
        // desta chamada) - nunca no lançamento original de uma missão nova
        // (teacherMode=author chama _show() direto, sem passar por
        // _checkExistingMission, então cachedHints continua [] nesse caso).
        if (!editHintsBtnEl && cachedHints.length > 0) {
            editHintsBtnEl = newHTML('button', 'assignmentEditHintsBtn', document.body);
            editHintsBtnEl.type = 'button';
            editHintsBtnEl.textContent = '✏️ Editar dicas';
            editHintsBtnEl.onclick = AssignmentAuthorBar._openHintsEditor;
        }
    }

    /**
     * Abre a mesma tela de revisão (_showHintReview) usada logo após gerar um
     * lote novo via IA, só que sobre as dicas JÁ PUBLICADAS desta missão
     * (cachedHints) - permite corrigir o texto de uma dica confusa, remover
     * uma que não faz sentido, reordenar, ou adicionar uma manual, sem
     * precisar reautorar/regenerar tudo de novo primeiro. Cada dica começa
     * `approved` (não neutra como no fluxo de revisão de rascunho) - elas já
     * estão ao vivo pro aluno, então "não mexer em nada e clicar Concluir"
     * precisa continuar salvando o mesmo conjunto, não esvaziar a missão.
     * `onSaved` atualiza cachedHints com o que foi de fato salvo, pra reabrir
     * o editor de novo na mesma sessão (sem reload) já refletir a edição
     * anterior, em vez de voltar pro estado pré-edição.
     */
    static _openHintsEditor () {
        if (busy || !cachedAssignmentId || document.querySelector('.assignmentHintsOverlay')) {
            return;
        }
        AssignmentAuthorBar._showHintReview(cachedAssignmentId, cachedHints, function () {}, {
            startApproved: true,
            title: '✏️ Editar dicas desta missão',
            subtitle: 'Edite o texto, aprove/rejeite ou reordene com ▲▼, depois clique em Concluir pra salvar.',
            skipLabel: 'Cancelar',
            onSaved: function (approved) {
                cachedHints = approved;
            },
        });
    }

    /**
     * Segundo contexto de chegada (ver docblock de topo do arquivo, item 2):
     * admin (ou o próprio professor-autor) editando uma missão EXISTENTE de
     * qualquer dono, via editor.html?token=...&editAssignmentId=<id>
     * (entry/editor.js já aplicou o patch de IO antes de appinit() carregar
     * o projeto - ver patchIOForAssignmentEdit lá). Diferente do fluxo normal
     * (init/_show/_onClick/_register): nunca chama POST /assignments/register
     * (a missão já existe, não há nada pra "cadastrar" de novo) - só salva o
     * projeto (ScratchJr.saveProject, que cai no IO.saveProject já patchado,
     * então bate em PUT /assignments/:id/project em vez do /api/db normal) e
     * segue direto pro mesmo passo opcional de contexto + geração de dicas
     * (_showContextPrompt/_runHintFlow) que o fluxo normal usa.
     */
    static initAdminEdit (assignmentId) {
        if (barEl) {
            return;
        }
        cachedAssignmentId = assignmentId;
        idleLabel = ADMIN_EDIT_IDLE_LABEL;
        barEl = newHTML('button', 'assignmentAuthorBtn', document.body);
        barEl.type = 'button';
        barEl.textContent = idleLabel;
        barEl.onclick = AssignmentAuthorBar._onAdminSaveClick;
        AssignmentAuthorBar._captureMissingImages(assignmentId);
        // Diferente do fluxo normal (_checkExistingMission, via GET
        // /by-project/:projectId - owner-filtrado, nunca devolveria nada pro
        // admin editando a missão de OUTRO professor), aqui buscamos direto
        // por assignmentId (GET /assignments/:id/hints, autorização
        // canEditAssignment no backend) - sem isso cachedHints nunca era
        // preenchido neste modo e o botão "✏️ Editar dicas" (_show(), que só
        // aparece com cachedHints.length > 0) nunca existia, mesmo a missão
        // já tendo dicas publicadas.
        apiFetch('/assignments/' + encodeURIComponent(assignmentId) + '/hints')
            .then(function (res) {
                return res.ok ? res.json() : null;
            })
            .then(function (data) {
                if (!data) {
                    return;
                }
                cachedHintContext = data.hintContext || '';
                cachedHints = Array.isArray(data.hints) ? data.hints : [];
                AssignmentAuthorBar._show();
            })
            .catch(function () {}); // best-effort - nunca quebra o editor em modo admin
    }

    static _captureMissingImages (assignmentId, force) {
        var overlay;
        var label;
        var previousHold;
        import('./AssignmentCapture.js').then(function (captureModule) {
            return captureModule.ensureAssignmentCaptures(assignmentId, apiFetch, {
                force: force === true,
                canStart: function () { return !busy && !document.querySelector('.assignmentHintsOverlay'); },
                onStart: function () {
                    busy = true;
                    previousHold = ScratchJr.onHold;
                    ScratchJr.onHold = true;
                    if (barEl) barEl.disabled = true;
                    if (editHintsBtnEl) editHintsBtnEl.disabled = true;
                    overlay = newHTML('div', 'assignmentHintsOverlay', document.body);
                    var card = newHTML('div', 'assignmentHintsCard', overlay);
                    var title = newHTML('div', 'assignmentHintsTitle', card);
                    title.textContent = 'Preparando imagens do projeto';
                    label = newHTML('div', 'assignmentHintsSubtitle', card);
                    label.setAttribute('role', 'status');
                    label.setAttribute('aria-live', 'polite');
                    label.textContent = 'Mantenha esta página aberta até terminar.';
                },
                onProgress: function (message) { if (label) label.textContent = message; },
                onFinish: function () {
                    if (overlay) overlay.remove();
                    ScratchJr.onHold = previousHold;
                    busy = false;
                    if (barEl) barEl.disabled = false;
                    if (editHintsBtnEl) editHintsBtnEl.disabled = false;
                },
            });
        }).catch(function (err) {
            console.error('[AssignmentAuthorBar] automatic capture error:', err);
            window.alert('Não foi possível gerar automaticamente as imagens. ' + err.message +
                '\nAs dicas foram preservadas. Feche e reabra o projeto para tentar novamente.');
        });
    }

    static _onAdminSaveClick () {
        if (busy || !barEl) {
            return;
        }
        busy = true;
        barEl.disabled = true;
        barEl.textContent = 'Salvando...';
        ScratchJr.saveProject(null, function () {
            busy = false;
            if (!barEl) {
                return;
            }
            barEl.disabled = false;
            barEl.textContent = '✅ Atualizada!';
            Alert.open(frame, barEl, 'Missão atualizada!', '#01bebc');
            window.setTimeout(function () {
                Alert.close();
                // Sem returnUrl/canReturn neste fluxo - admin não vem de um
                // lançamento com retorno pra HelloYotta, fica no editor.
                AssignmentAuthorBar._showContextPrompt(cachedAssignmentId, false, null);
            }, 1500);
        }, true);
    }

    static _onClick () {
        if (busy || !barEl) {
            return;
        }
        busy = true;
        barEl.disabled = true;
        barEl.textContent = 'Salvando...';
        ScratchJr.saveProject(null, function () {
            AssignmentAuthorBar._register();
        }, true);
    }

    static _register () {
        barEl.textContent = 'Cadastrando...';
        apiFetch('/assignments/register', {
            method: 'POST',
            body: JSON.stringify({projectId: ScratchJr.currentProject}),
        }).then(function (res) {
            return res.json().catch(function () {
                return {};
            }).then(function (body) {
                return {ok: res.ok, body: body};
            });
        }).then(function (result) {
            busy = false;
            if (!barEl) {
                return;
            }
            barEl.disabled = false;
            if (result.ok && result.body && result.body.success) {
                var rawReturnUrl = getUrlVars().returnUrl;
                var returnUrl = rawReturnUrl ? decodeURIComponent(rawReturnUrl) : null;
                var canReturn = isAllowedReturnUrl(returnUrl);
                var assignmentId = result.body.assignmentId;

                if (canReturn) {
                    var projectName = result.body.projectName;
                    var authorId = getAuthorId();

                    var params = 'activityId=' + encodeURIComponent(assignmentId) +
                        '&projectName=' + encodeURIComponent(projectName);
                    if (authorId) {
                        params += '&authorId=' + encodeURIComponent(authorId);
                    }
                    returnUrl += (returnUrl.indexOf('?') === -1 ? '?' : '&') + params;
                }

                barEl.textContent = '✅ Aula cadastrada!';
                Alert.open(frame, barEl, 'Aula cadastrada!', '#01bebc');
                window.setTimeout(function () {
                    Alert.close();
                    // Dois passos extras entre a confirmação acima e o fim do
                    // fluxo - contexto opcional (_showContextPrompt) e depois
                    // as dicas geradas por IA (_runHintFlow). O
                    // redirecionamento pro returnUrl (ou reset do botão, se
                    // não houver returnUrl) continua acontecendo sempre, só
                    // que agora dentro de _finish(), chamado ao final dos dois
                    // passos - o destino final não muda, só adia por alguns
                    // segundos pra dar chance de revisão.
                    AssignmentAuthorBar._showContextPrompt(assignmentId, canReturn, returnUrl);
                }, 2000);
            } else {
                barEl.textContent = IDLE_LABEL;
                window.alert((result.body && result.body.error) || 'Não foi possível cadastrar a aula.');
            }
        }).catch(function (err) {
            busy = false;
            console.error('[AssignmentAuthorBar] register error:', err);
            if (barEl) {
                barEl.disabled = false;
                barEl.textContent = IDLE_LABEL;
            }
            window.alert('Não foi possível cadastrar a aula.');
        });
    }

    /**
     * Passo extra entre "aula cadastrada" e a geração de dicas em si
     * (_runHintFlow): caixa de texto opcional pro professor descrever em
     * poucas palavras do que se trata a atividade ("uma história sobre o
     * folclore brasileiro, cada cena numa casa diferente...") - vira
     * `hintContext`, incluído no corpo de POST /generate-hints e usado como
     * contexto extra pra LLM (ver docblock de hintsGeneration.js). Pré-
     * preenchida com o que o professor escreveu da última vez (ver
     * cachedHintContext/_checkExistingMission), editável antes de gerar de
     * novo. "Pular" segue com contexto vazio - a geração de dicas continua
     * acontecendo normalmente, só sem esse extra (nunca é obrigatório
     * escrever nada aqui). Mesma guarda contra empilhar tela repetida que
     * _showHintReview já usa (professor clicando "Cadastrar aula" mais de
     * uma vez antes de fechar a anterior).
     */
    static _showContextPrompt (assignmentId, canReturn, returnUrl) {
        var proceed = function (hintContext) {
            AssignmentAuthorBar._runHintFlow(assignmentId, canReturn, returnUrl, hintContext);
        };
        if (document.querySelector('.assignmentHintsOverlay')) {
            proceed('');
            return;
        }

        var overlayEl = newHTML('div', 'assignmentHintsOverlay', document.body);
        var card = newHTML('div', 'assignmentHintsCard', overlayEl);
        var title = newHTML('div', 'assignmentHintsTitle', card);
        title.textContent = '📝 Sobre o que é esta atividade?';
        var subtitle = newHTML('div', 'assignmentHintsSubtitle', card);
        subtitle.textContent = 'Opcional - ajuda a IA a gerar dicas melhores. Fica salvo pra próxima vez que você reautorar esta missão.';
        var textarea = newHTML('textarea', 'assignmentContextTextarea', card);
        textarea.maxLength = 1000;
        textarea.placeholder = 'Ex.: uma história sobre o folclore brasileiro, cada cena se passa numa casa diferente...';
        // Missão nova gerada por IA (GenerateActivityModal): ainda sem
        // hint_context salvo, então preenche com a descrição que a IA acabou
        // de mostrar pro professor - mesma chave gravada lá.
        var generatedKey = 'scratchjr_activity_description_' + ScratchJr.currentProject;
        var generatedDescription = '';
        try { generatedDescription = sessionStorage.getItem(generatedKey) || ''; } catch (err) { /* noop */ }
        textarea.value = cachedHintContext || generatedDescription.slice(0, textarea.maxLength);

        var footer = newHTML('div', 'assignmentHintsFooter', card);
        var skipBtn = newHTML('button', 'assignmentHintsSkipBtn', footer);
        skipBtn.type = 'button';
        skipBtn.textContent = 'Pular';
        var goBtn = newHTML('button', 'assignmentHintsSaveBtn', footer);
        goBtn.type = 'button';
        goBtn.textContent = 'Gerar dicas';

        var close = function () {
            if (overlayEl.parentNode) {
                overlayEl.parentNode.removeChild(overlayEl);
            }
        };
        var consumeGenerated = function () {
            try { sessionStorage.removeItem(generatedKey); } catch (err) { /* noop */ }
        };
        skipBtn.onclick = function () {
            consumeGenerated();
            close();
            proceed('');
        };
        goBtn.onclick = function () {
            var text = textarea.value.trim();
            consumeGenerated();
            close();
            proceed(text);
        };
    }

    /**
     * Passo extra entre "aula cadastrada" e o fim do fluxo (redirecionamento
     * pro returnUrl, ou reset do botão): pede à IA um lote de dicas-rascunho
     * pra esta missão (POST /assignments/:id/generate-hints, com
     * `hintContext` vindo de _showContextPrompt no corpo) e, se vier alguma,
     * abre a tela de revisão (_showHintReview) pro professor aprovar ou
     * rejeitar cada uma. `finish` (definido aqui, repassado adiante) é o
     * único jeito de sair desse passo - sempre encerra chamando _finish com
     * o mesmo (canReturn, returnUrl) calculados lá em _register, então o
     * destino final do fluxo original nunca muda, só o momento em que ele
     * acontece. Qualquer falha (503 sem IA configurada, erro de rede, lote
     * vazio) cai direto em finish() - dica é extra, nunca pode travar o
     * cadastro da aula.
     */
    static _runHintFlow (assignmentId, canReturn, returnUrl, hintContext) {
        var finish = function () {
            AssignmentAuthorBar._finish(canReturn, returnUrl);
        };
        if (!assignmentId) {
            finish();
            return;
        }
        if (barEl) {
            barEl.textContent = 'Gerando dicas com IA... ⏳';
        }
        apiFetch('/assignments/' + encodeURIComponent(assignmentId) + '/generate-hints', {
            method: 'POST',
            body: JSON.stringify({hintContext: hintContext || ''}),
        }).then(function (res) {
            return res.json().catch(function () {
                return {};
            }).then(function (body) {
                return {ok: res.ok, body: body};
            });
        }).then(function (result) {
            if (!barEl) {
                finish();
                return;
            }
            barEl.textContent = idleLabel;
            if (!result.ok) {
                // 503 (IA não configurada no servidor), 404/400/500 - falha
                // silenciosa e não alarmante: reaproveita o mesmo balão do
                // Alert.js usado pra "Aula cadastrada!", só que cinza/breve,
                // e segue o fluxo normalmente sem bloquear o professor.
                Alert.open(frame, barEl, 'Não foi possível gerar dicas agora', '#999');
                window.setTimeout(function () {
                    Alert.close();
                    finish();
                }, 1500);
                return;
            }
            var hints = result.body && Array.isArray(result.body.hints) ? result.body.hints : [];
            if (!hints.length) {
                finish(); // nenhuma dica sugerida - segue direto, sem alarde
                return;
            }
            AssignmentAuthorBar._showHintReview(assignmentId, hints, finish);
        }).catch(function (err) {
            console.error('[AssignmentAuthorBar] generate-hints error:', err);
            finish();
        });
    }

    /**
     * Fim do fluxo de "Cadastrar aula" - idêntico ao comportamento original
     * (antes deste passo de dicas existir): redireciona pro returnUrl já
     * montado em _register (se ele passou em isAllowedReturnUrl), ou volta
     * o botão flutuante pro rótulo ocioso.
     */
    static _finish (canReturn, returnUrl) {
        // Modo admin ("Atualizar missao"): o projeto acabou de mudar. Se a revisao
        // de dicas foi pulada/falhou, ninguem regenerou as imagens - faz aqui
        // (no-op se a revisao ja gerou: a captura atual e reconhecida).
        if (idleLabel === ADMIN_EDIT_IDLE_LABEL && cachedAssignmentId) {
            AssignmentAuthorBar._captureMissingImages(cachedAssignmentId, true);
        }
        if (canReturn) {
            window.location.href = returnUrl;
            return; // saindo da página - não precisa restaurar o texto do botão
        }
        if (barEl) {
            barEl.textContent = idleLabel;
        }
    }

    /**
     * Tela de revisão das dicas-rascunho (overlay central, mesmo idioma
     * visual do resto da feature de missões - ver assignment.css, seção
     * "Hints review UI"). Cada dica começa neutra (nem aprovada nem
     * rejeitada) - o professor decide uma a uma clicando em ✅ Aprovar ou
     * ❌ Rejeitar (clicar de novo no mesmo botão desfaz, voltando a neutro).
     * O texto é editável (textarea, pré-preenchida com a sugestão da IA) -
     * o professor pode ajustar a redação antes de aprovar, sem perder a
     * dica em si; e a ordem é reordenável (▲/▼ trocam com o vizinho) - a
     * ordem final na tela é a ordem salva (POST /:id/hints grava o array
     * exatamente como enviado, sem reordenar/renumerar - por isso o `id`
     * original de cada dica é preservado ao montar `approved` abaixo, só o
     * texto e a posição no array mudam). "Concluir" salva só o subconjunto
     * aprovado, com o texto JÁ editado, via POST
     * /assignments/:id/hints (se nada foi aprovado, nem chama o endpoint -
     * equivalente a pular). "Pular por agora" fecha sem salvar nada. Os dois
     * caminhos (e qualquer falha do POST de salvar) terminam chamando
     * `onDone` - nunca deixam o professor preso nesta tela.
     *
     * Guarda contra chamada repetida: se o professor clicar "Cadastrar
     * aula" mais de uma vez na mesma aba (ex.: durante um teste, ou um
     * clique duplo) antes de fechar a revisão anterior, sem isso cada
     * chamada empilhava mais uma tela por baixo/por cima da anterior -
     * nunca removidas, só acumulando no body.
     *
     * `opts` (todos opcionais) generalizam esta tela pro caso de EDITAR
     * dicas já publicadas (_openHintsEditor), reaproveitando a mesma UI do
     * fluxo original de revisão de rascunho pós-IA:
     *  - `startApproved`: cada entrada nasce com status 'approved' em vez de
     *    neutra (null) - as dicas de `hints` já estão ao vivo pro aluno
     *    nesse caso, então "não mexer em nada e clicar Concluir" precisa
     *    continuar salvando o mesmo conjunto, não esvaziar a missão.
     *  - `title`/`subtitle`: sobrescrevem o texto padrão da tela (que fala
     *    de "dicas sugeridas", errado pra edição de algo já aprovado antes).
     *  - `onSaved(approved)`: chamado com o array `approved` (mesmo formato
     *    salvo no POST) logo após o save ter sido tentado - usado por
     *    _openHintsEditor pra manter cachedHints em dia com a última edição,
     *    sem precisar recarregar a página pra reabrir o editor de novo.
     */
    static _showHintReview (assignmentId, hints, onDone, opts) {
        opts = opts || {};
        if (document.querySelector('.assignmentHintsOverlay')) {
            onDone(); // já tem uma revisão aberta - não empilha outra
            return;
        }
        var initialStatus = opts.startApproved ? 'approved' : null;
        // `text` começa igual a hint.text mas é editável (ver textEl.oninput
        // abaixo) - hint.when nunca muda aqui, só o texto que o aluno vê.
        var entries = hints.map(function (hint) {
            return {hint: hint, status: initialStatus, text: hint.text}; // status: null | 'approved' | 'rejected'
        });

        var overlayEl = newHTML('div', 'assignmentHintsOverlay', document.body);
        var card = newHTML('div', 'assignmentHintsCard', overlayEl);
        var title = newHTML('div', 'assignmentHintsTitle', card);
        title.textContent = opts.title || '💡 Revisar dicas sugeridas';
        var subtitle = newHTML('div', 'assignmentHintsSubtitle', card);
        subtitle.textContent = opts.subtitle || 'Aprove ou rejeite cada dica, edite o texto ou reordene com ▲▼ antes de salvar.';

        // Dica escrita à mão pelo professor - vai pro FIM da lista, quem
        // decide a posição final é o próprio ▲▼ já existente (mesmo
        // mecanismo de reordenar das dicas geradas pela LLM). when.manual
        // nunca é checado contra o projeto do aluno (ver
        // HintEngine.js#hintConditionHolds, case 'manual') - fica disponível
        // pro aluno até ele mesmo fechar, sem resolver sozinha.
        var addBtn = newHTML('button', 'assignmentHintsAddBtn', card);
        addBtn.type = 'button';
        addBtn.textContent = '＋ Adicionar dica manualmente';
        var justAddedIndex = -1;

        var list = newHTML('div', 'assignmentHintsList', card);

        // Reconstrói list.innerHTML inteiro a cada mudança de ORDEM (não a
        // cada tecla digitada - ver oninput, que só atualiza entry.text) -
        // mais simples e robusto que mover nós do DOM na mão, ao custo de
        // perder o foco/scroll momentaneamente num reorder (aceitável pra
        // essa ação, o professor já está olhando pra nova posição mesmo).
        function renderList () {
            list.innerHTML = '';
            entries.forEach(function (entry, index) {
                var row = newHTML('div', 'assignmentHintRow', list);

                var reorderCol = newHTML('div', 'assignmentHintReorder', row);
                var upBtn = newHTML('button', 'assignmentHintReorderBtn', reorderCol);
                upBtn.type = 'button';
                upBtn.textContent = '▲';
                upBtn.title = 'Mover pra cima';
                upBtn.disabled = index === 0;
                var downBtn = newHTML('button', 'assignmentHintReorderBtn', reorderCol);
                downBtn.type = 'button';
                downBtn.textContent = '▼';
                downBtn.title = 'Mover pra baixo';
                downBtn.disabled = index === entries.length - 1;

                var contentCol = newHTML('div', 'assignmentHintContent', row);
                var textEl = newHTML('textarea', 'assignmentHintText', contentCol);
                textEl.value = entry.text;
                textEl.rows = 2;
                var whenEl = newHTML('div', 'assignmentHintWhen', contentCol);
                whenEl.textContent = hintWhenLabel(entry.hint.when);
                var actions = newHTML('div', 'assignmentHintActions', contentCol);
                var approveBtn = newHTML('button', 'assignmentHintApproveBtn', actions);
                approveBtn.type = 'button';
                approveBtn.textContent = '✅ Aprovar';
                var rejectBtn = newHTML('button', 'assignmentHintRejectBtn', actions);
                rejectBtn.type = 'button';
                rejectBtn.textContent = '❌ Rejeitar';
                approveBtn.classList.toggle('selected', entry.status === 'approved');
                rejectBtn.classList.toggle('selected', entry.status === 'rejected');

                textEl.oninput = function () {
                    entry.text = textEl.value;
                };
                approveBtn.onclick = function () {
                    entry.status = entry.status === 'approved' ? null : 'approved';
                    approveBtn.classList.toggle('selected', entry.status === 'approved');
                    rejectBtn.classList.toggle('selected', entry.status === 'rejected');
                };
                rejectBtn.onclick = function () {
                    entry.status = entry.status === 'rejected' ? null : 'rejected';
                    approveBtn.classList.toggle('selected', entry.status === 'approved');
                    rejectBtn.classList.toggle('selected', entry.status === 'rejected');
                };
                upBtn.onclick = function () {
                    if (index === 0) return;
                    var tmp = entries[index - 1];
                    entries[index - 1] = entries[index];
                    entries[index] = tmp;
                    renderList();
                };
                downBtn.onclick = function () {
                    if (index === entries.length - 1) return;
                    var tmp = entries[index + 1];
                    entries[index + 1] = entries[index];
                    entries[index] = tmp;
                    renderList();
                };

                // Foca a textarea da dica recém-adicionada manualmente, pra
                // o professor já poder digitar sem precisar procurar/clicar
                // nela primeiro (ver addBtn.onclick abaixo).
                if (index === justAddedIndex) {
                    justAddedIndex = -1;
                    textEl.focus();
                }
            });
        }
        renderList();

        addBtn.onclick = function () {
            var newEntry = {
                hint: {
                    id: 'manual-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
                    text: '',
                    when: {type: MANUAL_WHEN_TYPE},
                },
                status: null,
                text: '',
            };
            entries.push(newEntry);
            justAddedIndex = entries.length - 1;
            renderList();
        };

        var footer = newHTML('div', 'assignmentHintsFooter', card);
        var skipBtn = newHTML('button', 'assignmentHintsSkipBtn', footer);
        skipBtn.type = 'button';
        skipBtn.textContent = opts.skipLabel || 'Pular por agora';
        var saveBtn = newHTML('button', 'assignmentHintsSaveBtn', footer);
        saveBtn.type = 'button';
        saveBtn.textContent = 'Concluir';

        var closeOverlay = function () {
            if (overlayEl.parentNode) {
                overlayEl.parentNode.removeChild(overlayEl);
            }
        };

        skipBtn.onclick = function () {
            closeOverlay();
            onDone();
        };

        saveBtn.onclick = function () {
            // A ORDEM aqui é a ordem final salva (mesma ordem da tela,
            // depois de qualquer reorder ▲▼), o texto é o JÁ EDITADO
            // (entry.text, não o original de entry.hint.text), e o `id`
            // é preservado do rascunho original (POST /:id/hints exige um
            // id não-vazio por dica e nunca reatribui - ver docblock acima;
            // não precisa ser sequencial pra continuar funcionando, só
            // único, e cada dica já tem o seu desde generate-hints).
            var approved = entries.filter(function (entry) {
                return entry.status === 'approved';
            }).map(function (entry) {
                return {id: entry.hint.id, text: entry.text, when: entry.hint.when};
            });

            // Achado ao adicionar dica manual (texto livre, sem garantia de
            // não-vazio como as geradas pela LLM) - POST /:id/hints rejeita
            // o LOTE INTEIRO se qualquer dica tiver texto vazio
            // (isValidHintShape no backend), então uma única dica manual
            // esquecida em branco travaria o salvamento de TODAS as outras
            // já aprovadas, sem aviso nenhum pro professor. Barra aqui antes
            // de nem tentar.
            var hasEmptyText = approved.some(function (h) {
                return !h.text || !h.text.trim();
            });
            if (hasEmptyText) {
                window.alert('Uma das dicas aprovadas está sem texto - escreva algo nela (ou rejeite-a) antes de salvar.');
                return;
            }

            if (!approved.length) {
                // Achado em produção: "Concluir" sem aprovar NENHUMA dica
                // individualmente (cada uma nasce neutra, ver docblock acima)
                // saía do fluxo em silêncio, igual a "Pular por agora" - o
                // professor lia "Concluir" como "terminei de revisar, tá tudo
                // bem" e não fazia ideia de que nada tinha sido salvo (missão
                // ficava sem nenhuma dica, sem aviso nenhum). Confirmação
                // explícita fecha essa armadilha sem contradizer a regra de
                // nunca aprovar em lote automaticamente.
                var reallySkip = window.confirm(
                    'Nenhuma dica foi aprovada - esta missão ficará SEM dicas de coaching. Continuar mesmo assim?'
                );
                if (!reallySkip) {
                    return; // professor volta pra tela de revisão pra aprovar algo
                }
                if (opts.onSaved) {
                    opts.onSaved(approved); // approved é [] aqui - missão fica mesmo sem dicas
                }
                closeOverlay();
                onDone();
                return;
            }
            saveBtn.disabled = true;
            skipBtn.disabled = true;
            saveBtn.textContent = 'Salvando dicas...';
            var saveSucceeded = false;
            apiFetch('/assignments/' + encodeURIComponent(assignmentId) + '/hints', {
                method: 'POST',
                body: JSON.stringify({hints: approved}),
            }).then(async function (res) {
                if (!res.ok) throw new Error('Falha ao salvar dicas.');
                saveSucceeded = true;
                var retry = true;
                while (retry) {
                    try {
                        var captureModule = await import('./AssignmentCapture.js');
                        await captureModule.saveAssignmentCaptures(assignmentId, approved, apiFetch, function (label) {
                            saveBtn.textContent = label;
                        });
                        retry = false;
                    } catch (captureError) {
                        console.error('[AssignmentAuthorBar] capture error:', captureError);
                        retry = window.confirm('As dicas foram salvas, mas as imagens ficaram pendentes. ' +
                            captureError.message + '\n\nTentar gerar as imagens novamente?');
                    }
                }
            }).catch(function (err) {
                // Best-effort: salvar dicas é um extra sobre um cadastro que
                // já teve sucesso - uma falha aqui não pode travar o professor
                // nesta tela nem reverter a aula já cadastrada. Mas ele
                // precisa SABER que falhou (achado ao adicionar dica manual -
                // antes disso só ia pro console, nunca pra tela), senão
                // acha que salvou e a missão fica sem as dicas revisadas.
                console.error('[AssignmentAuthorBar] save hints error:', err);
                window.alert('Não foi possível salvar as dicas agora. A aula já foi cadastrada normalmente - tente "Cadastrar aula" de novo depois pra tentar salvar as dicas outra vez.');
            }).then(function () {
                // Só atualiza o estado local (cachedHints, via onSaved) quando
                // o POST realmente confirmou sucesso - numa falha de rede/
                // servidor, o que está salvo no banco continua sendo o
                // conjunto ANTERIOR à edição, e reabrir o editor precisa
                // continuar mostrando esse estado real, não a tentativa que
                // não foi persistida.
                if (saveSucceeded && opts.onSaved) {
                    opts.onSaved(approved);
                }
                closeOverlay();
                onDone();
            });
        };
    }
}
