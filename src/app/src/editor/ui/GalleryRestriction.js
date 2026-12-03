/**
 * src/app/src/editor/ui/GalleryRestriction.js
 *
 * Canal de estado mínimo entre AssignmentBadge.js (quem PROVÊ o valor, ao
 * vivo, conforme a missão progride - ver AssignmentBadge.galleryRestriction)
 * e Library.js (quem LÊ, toda vez que abre a galeria de personagens/fundos,
 * pra restringi-la ao que o projeto de referência do professor usa - "siga
 * o exemplo do professor primeiro, libere tudo depois de concluir").
 * Mesmo papel, depois, pra outros leitores leves: Palette.js (blocos
 * zerados), UI.js (bandeira bloqueada) e Stage.js/Thumbs.js/LiveMirror.js
 * (sombra de posicionamento no palco - ver StagePlacementGhost.js).
 *
 * Existe como arquivo À PARTE, sem importar nada além do helper puro
 * shared/characterIdentity.mjs (que Library.js já importa), só pra
 * EVITAR que Library.js precise importar AssignmentBadge.js diretamente.
 * Library.js é importado por UI.js, que por sua vez é importado por
 * entry/player.js - o viewer PÚBLICO e read-only de projetos compartilhados
 * (ver CLAUDE.md: "Nunca importar *_player.js de páginas do editor" - a
 * mesma fronteira, na direção oposta, também importa aqui). Se Library.js
 * importasse AssignmentBadge.js direto, todo o grafo de dependências dele
 * (Project.js, assignmentScoring.js, detailedManifest.js - nada disso
 * relevante pro viewer público) entraria também no bundle do player.js -
 * achado em teste real de build (o bundle do player cresceu ~18kB só de
 * código morto na primeira tentativa dessa feature).
 *
 * Este arquivo continua {provider: null} pra sempre em qualquer contexto
 * que nunca registre um provider (como entry/player.js, que nunca importa
 * AssignmentBadge.js) - getGalleryRestriction() simplesmente devolve null
 * (sem restrição) nesse caso, o mesmo "sem missão ativa" de sempre.
 */

import {canonicalCharacterMd5} from '../../../../../shared/characterIdentity.mjs';

let provider = null;

/**
 * Chamado por AssignmentBadge.js (uma única vez, ao carregar o módulo) pra
 * se registrar como a fonte de verdade da restrição atual. `fn` é chamada
 * DE NOVO a cada getGalleryRestriction() - nunca cacheado aqui - pra sempre
 * refletir o estado mais recente (missão trocou, progrediu, concluiu).
 */
export function registerGalleryRestrictionProvider (fn) {
    provider = fn;
}

let zeroDefaultsProvider = null;

/**
 * AssignmentBadge.js registra aqui (uma vez) a pergunta "os blocos NOVOS da
 * paleta devem nascer zerados?" - true só dentro do projeto de uma missão
 * ainda não concluída. Provider separado e leve (não reaproveita
 * getGalleryRestriction, que lê o projeto inteiro a cada chamada) porque
 * Palette.js pergunta isso uma vez POR BLOCO ao montar a paleta.
 */
export function registerZeroBlockDefaultsProvider (fn) {
    zeroDefaultsProvider = fn;
}

export function useZeroBlockDefaults () {
    return zeroDefaultsProvider ? !!zeroDefaultsProvider() : false;
}

export function getGalleryRestriction () {
    return provider ? provider() : null;
}

let missionPendingProvider = null;

/**
 * AssignmentBadge.js registra aqui (uma vez) a pergunta "existe uma missão
 * ativa, dentro do projeto dela, ainda não concluída?" - mesmas condições
 * de zeroDefaultsActive/galleryRestriction (ver AssignmentBadge.js). Usado
 * por UI.js#toggleRun pra bloquear a bandeira verde até a missão terminar,
 * sem precisar importar AssignmentBadge.js direto (mesmo motivo do resto
 * deste arquivo - ver docblock no topo).
 */
export function registerMissionPendingProvider (fn) {
    missionPendingProvider = fn;
}

export function isMissionPending () {
    return missionPendingProvider ? !!missionPendingProvider() : false;
}

let stagePlacementsProvider = null;

/**
 * Sombra de posicionamento no palco (ver StagePlacementGhost.js) - mesmo
 * padrão de registerMissionPendingProvider acima. AssignmentBadge.js
 * registra aqui (uma vez) quem responde "que sombras a cena atual deve
 * mostrar agora?": devolve {page, sceneIndex, placements, hidden,
 * inFullscreen} - ver AssignmentBadge.stagePlacementsState - ou null quando
 * não há sombra nenhuma pra mostrar (sem missão, fora do projeto dela,
 * missão já concluída). Fora do editor do aluno (player.js, teacher.js)
 * ninguém registra e getStagePlacements() fica null pra sempre.
 */
export function registerStagePlacementsProvider (fn) {
    stagePlacementsProvider = fn;
}

export function getStagePlacements () {
    return stagePlacementsProvider ? stagePlacementsProvider() : null;
}

let stagePlacementGhostRenderer = null;

/**
 * O outro sentido do mesmo canal: Stage.js/Thumbs.js/LiveMirror.js avisam
 * "o palco mudou, redesenhe as sombras" chamando
 * refreshStagePlacementGhosts() - sem importar StagePlacementGhost.js
 * (que só o editor do aluno carrega, via AssignmentBadge.js). Sem renderer
 * registrado (player.js, teacher.js, editor do professor) é um no-op.
 * opts.droppedSprite: o sprite que o aluno acabou de soltar num arrasto -
 * confere se ele chegou perto da sombra dele (Stage.js#mouseUp).
 */
export function registerStagePlacementGhostRenderer (fn) {
    stagePlacementGhostRenderer = fn;
}

export function refreshStagePlacementGhosts (opts) {
    if (stagePlacementGhostRenderer) {
        stagePlacementGhostRenderer(opts || {});
    }
}

/**
 * O personagem `md5` já atingiu o limite de quantidade da missão (ver
 * AssignmentBadge.galleryRestriction: characterMaxCounts/characterCounts,
 * escopados à cena atual quando o professor tem contagem por cena -
 * characterLimitScope === 'scene' - ou ao projeto todo, missões antigas).
 * No escopo de cena, um personagem que NÃO aparece naquela cena do exemplo
 * do professor tem limite 0. Sem limites (missão antiga/leitura falhou) = false.
 */
export function isCharacterAtLimit (restriction, rawMd5) {
    if (!restriction || !restriction.characterMaxCounts) {
        return false;
    }
    // As tabelas de limite/contagem são por IDENTIDADE do personagem (ver
    // AssignmentBadge.galleryRestriction e shared/characterIdentity.mjs).
    const md5 = canonicalCharacterMd5(rawMd5);
    let cap = restriction.characterMaxCounts[md5];
    if (cap === undefined) {
        cap = restriction.characterLimitScope === 'scene' ? 0 : Infinity;
    }
    return ((restriction.characterCounts || {})[md5] || 0) >= cap;
}

/**
 * Todos os personagens que a missão oferece (os do catálogo cujo md5 o
 * professor usou) já estão no limite - não sobra nenhum pra adicionar.
 * false se não há restrição/limite ou nenhum md5 da missão existe no
 * catálogo (mesmo fallback "nunca travar sem opção" de Library.js).
 */
export function allCharactersAtLimit (restriction, catalogMd5s) {
    if (!restriction || !restriction.characterMd5s || !restriction.characterMaxCounts) {
        return false;
    }
    const matched = catalogMd5s.filter(function (md5) {
        return restriction.characterMd5s.has(canonicalCharacterMd5(md5));
    });
    return matched.length > 0 && matched.every(function (md5) {
        return isCharacterAtLimit(restriction, md5);
    });
}

/**
 * Aviso curto na base da tela (some sozinho) - usado quando um botão
 * bloqueado pelo limite da missão (novo personagem/nova cena) é tocado.
 * Só DOM puro, sem dependências, pelo mesmo motivo do resto deste arquivo.
 */
export function showAssignmentToast (text) {
    const old = document.getElementById('assignmentToast');
    if (old && old.parentNode) {
        old.parentNode.removeChild(old);
    }
    const el = document.createElement('div');
    el.id = 'assignmentToast';
    el.className = 'assignmentToast';
    el.textContent = text;
    document.body.appendChild(el);
    window.setTimeout(function () {
        if (el.parentNode) {
            el.parentNode.removeChild(el);
        }
    }, 4000);
}

let blockModalEl = null;

/**
 * Modal central (não um toast que some sozinho) pedindo pro aluno terminar
 * as tarefas da missão antes de testar a animação - usado por
 * UI.js#toggleRun (ver isMissionPending acima). Reaproveita as MESMAS
 * classes CSS do cartão de dica (.assignmentCompleteOverlay/Card/Emoji/
 * Text/Close + acento âmbar .assignmentCoachCard - ver
 * AssignmentBadge.js#_showCoachModal e assignment.css) pra ficar visualmente
 * idêntico, mas é reconstruído aqui, só com DOM puro, pelo mesmo motivo do
 * resto deste arquivo (não puxar o grafo de dependências de
 * AssignmentBadge.js pro bundle do player.js - ver docblock no topo).
 * Um modal por vez (fecha o anterior, se houver, antes de abrir outro).
 */
export function showAssignmentBlockModal (text) {
    if (blockModalEl && blockModalEl.parentNode) {
        blockModalEl.parentNode.removeChild(blockModalEl);
    }
    const overlay = document.createElement('div');
    overlay.className = 'assignmentCompleteOverlay';
    const card = document.createElement('div');
    card.className = 'assignmentCompleteCard assignmentCoachCard';
    overlay.appendChild(card);

    const emoji = document.createElement('div');
    emoji.className = 'assignmentCompleteEmoji';
    emoji.textContent = '🎯';
    card.appendChild(emoji);

    const textEl = document.createElement('div');
    textEl.className = 'assignmentCompleteText';
    textEl.textContent = text;
    card.appendChild(textEl);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'assignmentCompleteClose';
    closeBtn.textContent = 'Fechar';
    closeBtn.onclick = function () {
        if (overlay.parentNode) {
            overlay.parentNode.removeChild(overlay);
        }
        if (blockModalEl === overlay) {
            blockModalEl = null;
        }
    };
    card.appendChild(closeBtn);

    document.body.appendChild(overlay);
    blockModalEl = overlay;
}
