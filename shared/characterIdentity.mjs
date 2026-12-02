/**
 * shared/characterIdentity.mjs
 *
 * Identidade de um personagem, independente de QUAL visual (costume) ele está
 * usando no momento.
 *
 * Por que existe: o bloco "mudar aparência" (setcostume) troca `sprite.md5` ao
 * executar (ver Prims.SetCostume: `s.md5 = md5`) e esse md5 é gravado no
 * projeto. Então o MESMO personagem da biblioteca aparece com md5 diferentes
 * conforme o estado em que o projeto foi salvo - o professor testou a animação
 * e salvou com a aparência 2, o aluno ainda está na 1. Comparar personagens só
 * por md5 exato fazia o personagem que o aluno JÁ colocou deixar de contar
 * (progresso, dicas, sombra de posicionamento, galeria) e ele precisava
 * colocá-lo de novo.
 *
 * Aqui todo visual do mesmo personagem colapsa num md5 "canônico" (o menor, em
 * ordem alfabética, do grupo de visuais) - o que os manifestos, as comparações
 * e as sombras passam a usar. Personagem sem variantes continua sendo ele
 * mesmo (canônico = o próprio md5), e personagens/desenhos de usuário também.
 *
 * ATENÇÃO - esta tabela precisa ficar em sincronia com `costumeVariants` em
 * src/app/src/editor/engine/Page.js (que define quais personagens GANHAM a
 * lista de visuais ao serem adicionados) e com COSTUME_VARIANTS de
 * backend/src/services/activityProjectBuilder.js (CommonJS, não importa este
 * módulo). Ao cadastrar um personagem com mais de um visual, atualize os três.
 * Aqui os dois sentidos estão listados (Dracula e Morcego) de propósito: para
 * IDENTIDADE basta qualquer visual conhecer o grupo.
 */

/** md5 de qualquer visual -> lista completa dos visuais (ordem dos índices do bloco). */
export const COSTUME_VARIANTS = {
    'HY-SaciPerere1.svg': ['HY-SaciPerere1.svg', 'HY-SaciPerere2.svg'],
    'HY-SaciPerere2.svg': ['HY-SaciPerere1.svg', 'HY-SaciPerere2.svg'],
    'HY-Dracula.svg': ['HY-Dracula.svg', 'HY-Morcego.svg'],
    'HY-Morcego.svg': ['HY-Dracula.svg', 'HY-Morcego.svg'],
};

/**
 * md5 canônico do personagem. `costumes` (opcional) é a lista de visuais
 * gravada no próprio sprite (sprite.costumes) - vale quando tem 2+ itens;
 * senão cai na tabela COSTUME_VARIANTS (projetos salvos antes de o personagem
 * ganhar variantes). Idempotente: canonicalCharacterMd5(canônico) = canônico.
 */
export function canonicalCharacterMd5 (md5, costumes) {
    if (typeof md5 !== 'string' || !md5) {
        return md5;
    }
    const group = (Array.isArray(costumes) && costumes.length > 1) ? costumes : COSTUME_VARIANTS[md5];
    if (!Array.isArray(group) || group.length < 2) {
        return md5;
    }
    return Array.from(new Set(group.concat([md5]).filter(function (item) {
        return typeof item === 'string' && item;
    }))).sort()[0];
}

/** Mesmo personagem, qualquer que seja o visual de cada lado (a/b são md5 crus). */
export function sameCharacterMd5 (a, b) {
    return canonicalCharacterMd5(a) === canonicalCharacterMd5(b);
}

/**
 * Canoniza as CHAVES de um mapa md5 -> número somando as colisões (dois
 * visuais do mesmo personagem viram uma chave só). Não muta a entrada.
 */
export function canonicalizeCountMap (counts) {
    const out = {};
    if (!counts || typeof counts !== 'object') {
        return out;
    }
    Object.keys(counts).forEach(function (md5) {
        const key = canonicalCharacterMd5(md5);
        out[key] = (out[key] || 0) + (Number(counts[md5]) || 0);
    });
    return out;
}
