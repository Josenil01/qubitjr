/**
 * src/app/src/editor/ui/AssignmentBadge.js
 *
 * Selo flutuante de progresso da missão (lado do ALUNO). Chamado de
 * entry/editor.js (editorMain), só no ramo NORMAL (não professor-autor),
 * depois de ScratchJr.appinit().
 *
 * Fluxo:
 *  1. init() consulta GET /api/assignments/for-student-project/<projeto
 *     aberto agora> primeiro - resolve a missão vinculada a ESTE projeto
 *     (seja ela a ativa da turma ou uma mais antiga do histórico aberta via
 *     lobby/MissionsMenu.js), e só cai pra GET /api/assignments/active (a
 *     missão ativa da turma, pra decidir se mostra o banner de "iniciar")
 *     quando o projeto aberto não está vinculado a missão nenhuma ainda.
 *     Sem turma_id no token (a maioria dos alunos, fora do contexto
 *     HelloYotta) os dois devolvem { assignment: null } (ou nem 200) -
 *     no-op silencioso, mesma filosofia de initLiveWatch() (ver comentário
 *     em entry/editor.js e em LiveWatch.js).
 *  2. Se a missão existe mas ainda não foi iniciada (existingProjectId
 *     null) e o projeto aberto agora não é o dela, mostra um banner
 *     dispensável ("Nova missão: X - Iniciar?"), NÃO bloqueante. Ao clicar
 *     "Iniciar", cria um projeto novo já vinculado à missão via
 *     Project.createNewProject({name, assignmentId}, ...) - ver Part 3/
 *     IO.js (createProject grava assignment_id quando presente).
 *  3. Se o projeto aberto agora já é o da missão (ou o aluno acabou de
 *     iniciar no passo 2), mostra o selo colapsado: 🎯 metCount/3, contando
 *     quantos dos 3 grupos de requisito de topo (scenes/characters/blocks)
 *     têm met:true - as 6 notas de pensamento computacional (ctScores)
 *     ficam de fora da visão do aluno neste primeiro momento (mais úteis
 *     pro professor do que pra uma criança de 6 anos decifrar).
 *  4. O lado ATUAL do checklist (quantas cenas/atores/blocos o projeto TEM
 *     agora) é recalculado EM TEMPO REAL, direto da memória do navegador -
 *     computeProjectManifest(Project.getProject(...)) roda a cada poucos
 *     segundos (ACTUAL_REFRESH_MS) usando o mesmo snapshot que Project.save()
 *     usaria pra salvar, sem esperar o autosave nem ida-e-volta ao servidor.
 *     Isso é só um retorno visual otimista pro aluno em pleno trabalho - o
 *     lado REQUISITADO (o que o professor pediu) ainda vem do servidor via
 *     GET /api/assignments/active, recarregado a cada REQUIREMENTS_REFRESH_MS
 *     (bem mais raro) só pra pegar o caso do professor reautorar a missão
 *     no meio da sessão do aluno. A fonte de verdade pra correção/nota
 *     continua sendo o servidor lendo o projeto SALVO (GET /api/public/
 *     students/:id/assignment-score, consultado pela HelloYotta) - o que
 *     está aqui é só feedback ao vivo, nunca usado pra decisão de avaliação.
 *     Ver services/assignmentScoring.js (cópia client-side, ver seu docblock).
 *  5. Clicar no selo expande um popover com o detalhamento (cenas/atores/
 *     blocos, requerido vs atual). Clicar fora fecha.
 *  6. Na transição de "ainda não" pra "completou" (scenes+characters+blocks
 *     todos met - campo `completed` de compareManifests, ctScores NÃO
 *     entram nessa conta) mostra um modal central de parabéns, uma vez só
 *     por sessão de aba. Reabrir uma missão já concluída em sessões
 *     anteriores não reexibe o modal (wasComplete começa null - só dispara
 *     numa transição observada AO VIVO, não no primeiro cálculo).
 *  7. Enquanto a missão NÃO está completa, o mesmo componente visual do
 *     modal de parabéns é reaproveitado (_showCoachModal, generalizado a
 *     partir do antigo _showCompleteModal) pra mostrar "dicas de coach"
 *     (assignment.hints, geradas pelo professor - ver AssignmentAuthorBar.js
 *     e POST /assignments/:id/generate-hints) quando a condição de alguma
 *     delas está batendo AGORA no projeto do aluno. A avaliação roda dentro
 *     do mesmo tick de _recomputeLocal(), usando computeDetailedManifest
 *     (detailedManifest.js) sobre o mesmíssimo projectJson já lido pra
 *     computeProjectManifest - sem round-trip extra ao servidor. Cada dica
 *     já mostrada+fechada nesta sessão de aba nunca reaparece sozinha (mesma
 *     filosofia não-chata de dismissedThisSession pro banner de início), e
 *     nenhuma dica aparece depois que a missão já completou de vez.
 *
 *     Cadência (achado em teste real - dica demorando/aparecendo em bloco;
 *     mecanismo inteiro mora em PollScheduler.js desde a refatoração Fase 3):
 *     o poll roda mais rápido (800ms) enquanto houver dica pendente, volta
 *     pro ritmo normal (2s) quando não; um recheck imediato dispara em
 *     visibilitychange (o poll PARA por completo com a aba oculta - sem
 *     isso, todo progresso feito nesse meio-tempo só aparecia no próximo
 *     tick); e uma dica só aparece sozinha depois que o aluno fica PARADO
 *     (sem clicar/arrastar/digitar, ver PollScheduler.idleFor()/
 *     IDLE_BEFORE_HINT_MS aqui) por um tempo - achado em teste
 *     real (2ª rodada, "cadência desordenada"): um cooldown de tempo FIXO
 *     desde a última dica fechada (a versão anterior deste mecanismo) não
 *     tinha relação nenhuma com o que o aluno estava fazendo - podia
 *     interromper ele no meio de um arrasto, ou várias condições satisfeitas
 *     ao mesmo tempo (ex.: progresso feito com a aba oculta) apareciam em
 *     sequência rígida de X em X segundos independente de estar mexendo ou
 *     não. Esperar o aluno ficar ocioso garante que a próxima dica só
 *     interrompe numa pausa natural, nunca no meio de uma ação.
 *     O botão flutuante de dica (hintButtonEl, _createHintButton) NÃO
 *     depende desse timing - clique abre um painel navegável
 *     (hintsPanelEl, _openHintsPanel/_renderHintsPanel) com TODAS as dicas
 *     da missão, Anterior/Próxima, cada uma com seu status (✅ já resolvida
 *     / 💡 ainda vale) recalculado na hora. Existe em paralelo ao modal
 *     automático (mantido de propósito, ver feedback de teste real) - os
 *     dois se excluem mutuamente (_evaluateHints não interrompe com o
 *     automático enquanto o painel está aberto; abrir o painel fecha o
 *     automático primeiro) pra nunca ter dois overlays empilhados.
 */

import ScratchJr from '../ScratchJr.js';
import {LIBRARY_ASSET_VERSION} from '../../utils/libraryAssets.js';
import Project from './Project.js';
import {newHTML, gn} from '../../utils/lib.js';
import {computeProjectManifest, compareManifests} from '../../../../../shared/assignmentScoring.mjs';
import {computeDetailedManifest} from '../../../../../shared/detailedManifest.mjs';
import {canonicalCharacterMd5, canonicalizeCountMap} from '../../../../../shared/characterIdentity.mjs';
import MediaLib from '../../iPad/MediaLib.js';
import IO from '../../iPad/IO.js';
import Palette from './Palette.js';
import {
    registerGalleryRestrictionProvider,
    registerZeroBlockDefaultsProvider,
    registerMissionPendingProvider,
    registerStagePlacementsProvider,
    refreshStagePlacementGhosts,
    allCharactersAtLimit,
} from './GalleryRestriction.js';
// Só pelo efeito colateral: registra o renderer da sombra de posicionamento
// em GalleryRestriction.js (ver StagePlacementGhost.js) - este arquivo é o
// único que o importa, então ele nunca entra no bundle de player.js.
import './StagePlacementGhost.js';
import {isLockOverlayShown} from '../LiveMirror.js';
import {
    hintConditionHolds,
    decideHintAction,
    actorLabelFor,
    alertText,
    expectedResultsFor,
    freshAlignmentTarget,
    resolveLiveBlock,
} from './HintEngine.js';
import PollScheduler from './PollScheduler.js';
import {showCenterModal, closeCenterModal, isCenterModalOpen} from './CenterModal.js';

const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
const API_BASE_URL = window.API_URL || (isLocal ? 'http://localhost:5000/api' : (window.location.origin + '/api'));
// IDLE_BEFORE_HINT_MS (ociosidade antes da dica proativa), ALERT_IDLE_MS
// (antes do alerta "Quase!") e FILL_IDLE_MS (antes do alerta de bloco
// zerado) moram em HintEngine.js, junto de decideHintAction - que é quem
// compara a ociosidade com eles (Fase 1, R4). Este arquivo só passa
// PollScheduler.idleFor() e executa a decisão.
const MISTAKE_BLINK_MS = 8000; // por quanto tempo o bloco errado pisca depois do aluno fechar o alerta
// Achado em teste real: fechar a dica/painel clicando fora do cartão, ou
// clicando no botão de fechar rápido demais (reflexo/clique duplo), dispensava
// a mensagem antes da criança dar tempo de ler. Agora só o botão dentro do
// cartão fecha (nunca o clique no fundo), e esse botão fica desabilitado
// pelos primeiros CLOSE_DELAY_MS depois de aberto - ver _showCoachModal/
// _renderHintsPanel.
const CLOSE_DELAY_MS = 2000;

/**
 * Caminho do thumbnail PNG (pnglibrary) de um personagem a partir do seu
 * characterMd5 (ex.: 'HY-Tamandua.svg') - mesmo padrão de
 * Library.js#addLocalThumbChoose (MediaLib.path é o svglibrary; os PNGs
 * pré-reduzidos vivem no mesmo nome de pasta trocando svg->png). null
 * quando não há characterMd5 (dica sem personagem) ou a lib de mídia ainda
 * não carregou (MediaLib.path indefinido antes de loadMediaLib terminar).
 */
function characterThumbSrc (characterMd5) {
    if (!characterMd5 || !MediaLib.path) {
        return null;
    }
    return MediaLib.path.replace('svg', 'png') + IO.getFilename(characterMd5) + '.png?v=' + LIBRARY_ASSET_VERSION;
}

let assignment = null; // { id, projectName, requirements, stagePlacements, nivel, turmaId, existingProjectId }
let lastProgress = null; // último resultado calculado (pro popover não ficar vazio ao abrir)
let bannerEl = null;
let badgeEl = null;
let popoverEl = null;
let hintButtonEl = null; // botão flutuante "💡" - abre o painel com todas as dicas da missão
let hintsPanelEl = null; // painel navegável (Anterior/Próxima) aberto pelo botão - ver _openHintsPanel
let keypadEl = null; // <div class="picokeyboard">, ver _watchKeypad
let keypadObserver = null; // MutationObserver do class attribute de keypadEl, ver _watchKeypad
// Modal de "parabéns"/dica de coach - DOM e estado de abertura agora moram em
// CenterModal.js (compartilhado com LiveWatch.js, ver seu docblock). Este
// arquivo só chama isCenterModalOpen()/showCenterModal()/closeCenterModal().
let dismissedThisSession = false;
let dismissedHintIds = new Set(); // ids de dica já mostrada+fechada nesta sessão de aba - nunca mais reexibida automaticamente
let zeroDefaultsApplied = false; // último estado aplicado à paleta (ver _syncPaletteDefaults)
let blockBlinkEls = []; // <div>s de bloco piscando agora (ver _highlightMistake)
let blockBlinkTimer = null;
let wrongValueAlerted = new Set(); // assinaturas (ver mistakeInfo em HintEngine.js) de "valor/gatilho errado" já avisadas nesta sessão de aba
// null = ainda não sabemos (primeiro cálculo desta sessão de aba) - fica
// assim de propósito pra não disparar o modal de parabéns só por reabrir
// uma missão que já estava completa antes. Só vira true/false depois do
// primeiro _applyProgress(), e o modal só aparece numa transição
// false -> true observada DEPOIS disso.
let wasComplete = null;
// "Uma vez concluída, a missão fica concluída" (decisão explícita do
// usuário) - sticky pra sempre nesta sessão a partir do instante em que
// isComplete vira true (ver _applyProgress), e SEMEADO como true já no
// init() se o servidor disser que esta missão já foi concluída antes (ver
// GET /active#completedAt, gravado por POST /:id/complete). Ao contrário de
// wasComplete (o valor AO VIVO de cada recálculo, que volta a false se o
// aluno apagar um bloco depois), everCompleted NUNCA volta a false - é o
// flag que galleryRestriction/zeroDefaultsActive/_recomputeLocal consultam
// pra travar a conquista e parar de reavaliar a missão pra sempre.
let everCompleted = false;

// [2026-12] Trava de saida: enquanto a conclusao ainda nao foi confirmada pelo
// servidor (ver _reportCompletion), fechar/recarregar a aba faria o professor
// nunca ver que o aluno terminou. beforeunload pede confirmacao ao aluno.
let completionReportPending = false;
function completionLeaveGuard (ev) {
    ev.preventDefault();
    ev.returnValue = '';
    return '';
}
function setCompletionPending (pending) {
    if (pending === completionReportPending) {
        return;
    }
    completionReportPending = pending;
    if (pending) {
        window.addEventListener('beforeunload', completionLeaveGuard);
    } else {
        window.removeEventListener('beforeunload', completionLeaveGuard);
    }
}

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
 * Fire-and-forget: registra no servidor (hint_events, ver backend/src/routes/
 * assignments.js) que uma dica de coach foi mostrada/dispensada nesta missão -
 * sinal de dificuldade/engajamento que antes só existia como dismissedHintIds
 * em memória, perdido ao fechar a aba. Nunca bloqueia nem interrompe o fluxo
 * do aluno: erro de rede aqui é só um log, o badge continua funcionando
 * normalmente mesmo sem persistir o evento.
 */
function recordHintEvent (hintId, eventType) {
    if (!assignment || !assignment.id) {
        return;
    }
    apiFetch('/assignments/' + assignment.id + '/hints/' + encodeURIComponent(hintId) + '/event', {
        method: 'POST',
        body: JSON.stringify({eventType: eventType}),
    }).catch(function (err) {
        console.warn('[AssignmentBadge] recordHintEvent falhou (não-fatal):', err && err.message);
    });
}

export default class AssignmentBadge {
    /**
     * Consultado por Library.js pra restringir a galeria de personagens/
     * fundos ao que o professor usou no projeto de referência desta missão -
     * "siga o exemplo do professor primeiro, libere tudo depois que
     * concluir" (decisão explícita do usuário). Retorna `null` quando a
     * restrição NÃO deve valer - nenhum caso trava a galeria por acidente:
     *  - sem missão ativa (projeto livre/lobby, `assignment` nunca setado);
     *  - `assignment.requirements` ausente (dado antigo/nunca calculado);
     *  - missão já concluída, mesmo que só nesta sessão (`everCompleted` -
     *    sticky pra sempre, ver docblock da variável e _applyProgress).
     * Quando não-null, characterMd5s/sceneMd5s podem INDIVIDUALMENTE ser
     * `null` (não só o objeto inteiro) - decisão explícita do usuário:
     * requirements vazios/ausentes pra UMA das duas galerias (ex.: projeto
     * de referência sem nenhum personagem, o que não devia acontecer mas
     * não custa proteger) nunca deve travar o aluno sem NENHUMA opção
     * pra escolher - melhor liberar aquela galeria específica do que
     * mostrar uma lista vazia.
     *
     * Prefere `req.characters.present`/`req.scenes.present` (todo md5 que
     * existe FISICAMENTE no projeto do professor, script ou não) a
     * `.used` (que exige pelo menos um script não-vazio pro CT scoring -
     * ver docblock de assignmentScoring.js#presentCharacterMd5Set). Achado
     * em teste real - "coloquei o vovô na missão e ele não aparecia pro
     * aluno escolher": o professor tinha posto o personagem na cena sem
     * ainda dar script a ele, então `.used` nunca o incluía, e a galeria
     * filtrava por `.used` - o personagem sumia da lista de opções por
     * completo, não só da contagem de progresso. Cai pra `.used` só quando
     * `.present` está ausente (requirements antigos, calculados antes
     * desta mudança, sem o campo novo ainda salvo).
     */
    static get galleryRestriction () {
        if (!assignment || !assignment.requirements) return null;
        if (everCompleted) return null;
        // Só restringe DENTRO do projeto da própria missão. Projeto autoral/
        // livre (ou missão ainda não iniciada) nunca é travado pelos assets
        // do professor - senão a missão ativa da turma vazava pra qualquer
        // projeto do aluno, e everCompleted (só atualizado no projeto da
        // missão) nunca liberava.
        if (!assignment.existingProjectId ||
            String(ScratchJr.currentProject) !== String(assignment.existingProjectId)) return null;
        const req = assignment.requirements;
        // Personagens por IDENTIDADE (shared/characterIdentity.mjs): requisitos de
        // missões antigas guardam o md5 cru de um visual; canoniza aqui.
        const characterMd5s = ((req.characters && Array.isArray(req.characters.present)) ? req.characters.present :
            (req.characters && Array.isArray(req.characters.used)) ? req.characters.used : [])
            .map(function (md5) { return canonicalCharacterMd5(md5); });
        const sceneMd5s = (req.scenes && Array.isArray(req.scenes.present)) ? req.scenes.present :
            (req.scenes && Array.isArray(req.scenes.used)) ? req.scenes.used : [];
        // Limite de QUANTIDADE (pedido do professor): o exemplo dele usa N
        // vezes cada personagem e M cenas - o aluno não passa disso enquanto a
        // missão não conclui. characterMaxCounts/maxScenes ausentes (missão
        // cadastrada antes deste recurso, sem presentCounts/pageCount) = sem
        // limite, como sempre foi. Os contadores do aluno são lidos AGORA (não
        // cacheados) do palco, mesma leitura de _readProjectJson.
        const maxCounts = (req.characters && req.characters.presentCounts &&
            typeof req.characters.presentCounts === 'object') ?
            canonicalizeCountMap(req.characters.presentCounts) : null;
        const maxScenes = (req.scenes && Number.isFinite(req.scenes.pageCount) && req.scenes.pageCount > 0) ?
            req.scenes.pageCount : null;
        const counts = {};
        const countsByScene = []; // aluno, por cena, na ordem das páginas
        const pageIds = [];
        let sceneCount = 0;
        const projectJson = (maxCounts || maxScenes) ? AssignmentBadge._readProjectJson() : null;
        if (projectJson && Array.isArray(projectJson.pages)) {
            sceneCount = projectJson.pages.length;
            projectJson.pages.forEach(function (pageId) {
                const page = projectJson[pageId];
                if (!page || typeof page !== 'object') {
                    return; // mesma regra do manifesto: página fantasma não conta/indexa
                }
                pageIds.push(pageId);
                const inScene = {};
                (Array.isArray(page.sprites) ? page.sprites : []).forEach(function (spriteId) {
                    const sprite = page[spriteId];
                    if (sprite && sprite.type === 'sprite' && sprite.md5) {
                        const key = canonicalCharacterMd5(sprite.md5, sprite.costumes);
                        counts[key] = (counts[key] || 0) + 1;
                        inScene[key] = (inScene[key] || 0) + 1;
                    }
                });
                countsByScene.push(inScene);
            });
        }
        // Limite POR CENA quando o exemplo do professor tem contagem por cena
        // (presentCountsByScene): na cena i do aluno, vale o que o professor
        // tem na cena i - dois "jarra" no exemplo, um em cada cena, não deixam
        // o aluno pôr os dois na mesma. Sem isso (missão só com presentCounts,
        // ou cena atual além das do exemplo), cai no limite do projeto todo.
        const byScene = (req.characters && Array.isArray(req.characters.presentCountsByScene)) ?
            req.characters.presentCountsByScene.map(canonicalizeCountMap) : null;
        const stage = ScratchJr.stage;
        const currentIdx = (projectJson && stage && stage.currentPage) ? pageIds.indexOf(stage.currentPage.id) : -1;
        const useScene = !!(byScene && currentIdx >= 0 && currentIdx < byScene.length);
        return {
            // Os limites por cena dependem da POSIÇÃO da cena (cena i do aluno
            // = cena i do exemplo) - reordenar as cenas os embaralharia. Com
            // contagem por cena disponível, Thumbs.pageMouseDown não deixa
            // arrastar cena até a missão concluir.
            sceneOrderLocked: !!byScene,
            characterLimitScope: useScene ? 'scene' : 'total',
            characterMd5s: characterMd5s.length > 0 ? new Set(characterMd5s) : null,
            sceneMd5s: sceneMd5s.length > 0 ? new Set(sceneMd5s) : null,
            // Só devolve limites quando conseguiu ler o projeto do aluno
            // (senão não dá pra saber se já atingiu - melhor não travar).
            characterMaxCounts: projectJson ? (useScene ? byScene[currentIdx] : maxCounts) : null,
            characterCounts: useScene ? countsByScene[currentIdx] : counts,
            maxScenes: projectJson ? maxScenes : null,
            sceneCount: sceneCount,
        };
    }

    /**
     * A paleta deve começar os blocos zerados agora? Mesmas condições da
     * restrição de galeria (missão ativa, projeto dela, ainda não concluída)
     * - ver galleryRestriction e Palette.newScaledBlock.
     */
    static get zeroDefaultsActive () {
        if (!assignment || !assignment.requirements) return false;
        if (everCompleted) return false;
        return !!assignment.existingProjectId &&
            String(ScratchJr.currentProject) === String(assignment.existingProjectId);
    }

    /**
     * Mesma condição de zeroDefaultsActive acima (missão ativa, dentro do
     * projeto dela, ainda não concluída) - usado por
     * GalleryRestriction.js#isMissionPending pra UI.js#toggleRun bloquear a
     * bandeira verde até a missão terminar, pedindo pro aluno terminar as
     * tarefas antes de testar a animação.
     */
    static get missionPending () {
        return AssignmentBadge.zeroDefaultsActive;
    }

    /**
     * Estado da sombra de posicionamento no palco (StagePlacementGhost.js,
     * via GalleryRestriction.js#getStagePlacements): onde o professor deixou
     * cada personagem DA CENA ATUAL. Mesma guarda de missionPending/
     * zeroDefaultsActive (missão ativa, dentro do projeto dela, ainda não
     * concluída - everCompleted devolve null aqui igual lá), então concluir a
     * missão apaga todas as sombras. null também sem stagePlacements (missão
     * cadastrada antes do recurso / coluna ainda não migrada) ou com o palco
     * ainda não montado.
     *  - sceneIndex: posição da cena atual em stage.pages - mesma ordem de
     *    project.pages que buildStagePlacements indexa (Project.getProject
     *    grava as páginas nessa ordem; página fantasma não existe ao vivo).
     *  - hidden: professor pilotando o editor do aluno pelo LiveWatch (vidro
     *    de LiveMirror.showLockOverlay) - sombra fora até o controle voltar.
     *  - inFullscreen: a sombra já some por CSS em tela cheia; aqui só pra
     *    não contar um arrasto em tela cheia como "posicionou".
     */
    static get stagePlacementsState () {
        if (!AssignmentBadge.missionPending) return null;
        const all = assignment.stagePlacements;
        if (!Array.isArray(all) || !all.length) return null;
        const stage = ScratchJr.stage;
        if (!stage || !stage.currentPage || !Array.isArray(stage.pages)) return null;
        const sceneIndex = stage.pages.indexOf(stage.currentPage);
        return {
            page: stage.currentPage,
            sceneIndex: sceneIndex,
            placements: (sceneIndex >= 0 && Array.isArray(all[sceneIndex])) ? all[sceneIndex] : [],
            hidden: isLockOverlayShown(),
            inFullscreen: !!ScratchJr.inFullscreen,
        };
    }

    /**
     * Reconstrói a paleta quando o modo "blocos zerados" liga/desliga (missão
     * começou ou concluiu) - a paleta é montada por categoria, então sem isso
     * a categoria já aberta ficaria com os padrões antigos (ou com os zeros,
     * depois da conclusão) até o aluno trocar de aba. Só na MUDANÇA de estado.
     */
    static _syncPaletteDefaults () {
        const active = AssignmentBadge.zeroDefaultsActive;
        if (active === zeroDefaultsApplied) {
            return;
        }
        zeroDefaultsApplied = active;
        try {
            Palette.selectCategory(Palette.numcat);
        } catch (err) {
            console.warn('[AssignmentBadge] refresh da paleta falhou (não-fatal):', err && err.message);
        }
    }

    static async init () {
        let data = null;

        // 1) Tenta a missão vinculada ao PROJETO que está aberto agora (via
        // projects.assignment_id, ver GET /for-student-project no backend) -
        // seja ela a ativa da turma ou uma mais antiga. Achado em teste real
        // [2026-11]: lobby/MissionsMenu.js lista o HISTÓRICO inteiro de
        // missões (GET /mine) e abre uma já iniciada direto por pmd5=, sem
        // assignmentId na URL - só consultar GET /active (abaixo) nunca
        // enxergava essa missão antiga assim que a turma avançava pra uma
        // nova (outro existingProjectId), e o selo/as dicas simplesmente não
        // apareciam pra ela.
        if (ScratchJr.currentProject) {
            try {
                const res = await apiFetch('/assignments/for-student-project/' + encodeURIComponent(ScratchJr.currentProject));
                if (res.ok) {
                    const body = await res.json().catch(function () {
                        return {};
                    });
                    if (body && body.assignment) {
                        data = body;
                    }
                }
            } catch (err) {
                console.warn('[AssignmentBadge] /assignments/for-student-project falhou:', err && err.message);
            }
        }

        // 2) Projeto aberto não é (ainda) uma missão - caminho antigo: só
        // serve pra decidir se mostra o banner de "iniciar" a missão ativa
        // da turma (o aluno nunca criou um projeto pra ela ainda).
        if (!data) {
            let res;
            try {
                res = await apiFetch('/assignments/active');
            } catch (err) {
                console.warn('[AssignmentBadge] /assignments/active falhou:', err && err.message);
                return;
            }
            if (!res.ok) {
                return; // sem turma_id compatível no token, ou endpoint indisponível - no-op silencioso
            }
            data = await res.json().catch(function () {
                return {};
            });
        }

        if (!data || !data.assignment) {
            return;
        }
        assignment = data.assignment;

        // Missão já concluída em sessão/dia anterior (ver services/
        // completionSnapshot.js no backend) - trava como conquista permanente
        // já ANTES de qualquer recálculo, e pré-popula o popover com a foto
        // congelada pra não ficar "Carregando..." até o aluno clicar de novo
        // em algo que dispare um recálculo (que, sticky, nunca mais roda).
        if (assignment.completedAt) {
            everCompleted = true;
            wasComplete = true;
            if (assignment.completionSnapshot) {
                lastProgress = {projectName: assignment.projectName, ...assignment.completionSnapshot};
            }
        }

        // Recarrega as dicas que este aluno já fechou (antes só existiam em
        // memória - um F5 fazia a de introdução voltar toda vez). Best-effort:
        // falha/sem rede = começa vazio, como sempre foi.
        try {
            const dismissedRes = await apiFetch('/assignments/' + assignment.id + '/hints/dismissed');
            if (dismissedRes.ok) {
                const body = await dismissedRes.json().catch(function () {
                    return {};
                });
                (Array.isArray(body.dismissed) ? body.dismissed : []).forEach(function (id) {
                    dismissedHintIds.add(id);
                });
            }
        } catch (err) {
            console.warn('[AssignmentBadge] hints/dismissed falhou (não-fatal):', err && err.message);
        }

        const isCurrentProject = !!assignment.existingProjectId &&
            String(ScratchJr.currentProject) === String(assignment.existingProjectId);

        if (isCurrentProject) {
            AssignmentBadge._showBadge();
        } else if (!assignment.existingProjectId) {
            AssignmentBadge._showStartBanner();
        }
        // else: só pode acontecer vindo do caminho #2 (GET /active) - a
        // missão ATIVA da turma já foi iniciada só que NOUTRO projeto, e o
        // aluno está olhando pra este agora (projeto livre, sem missão
        // vinculada - senão o caminho #1 já teria resolvido e teria batido
        // aqui). Fica em silêncio (ver comentário no topo do arquivo).
    }

    /**
     * Liga/desliga o visual "desabilitado" do botão de nova cena (tile
     * #emptypage, ver Thumbs.js) conforme o limite de cenas da missão -
     * roda a cada avaliação, então acompanha o aluno adicionando/apagando
     * cenas e some sozinho quando a missão conclui (galleryRestriction
     * volta null). O clique em si é barrado em Thumbs.clickOnEmptyPage.
     */
    static _syncSceneLimitUi () {
        const r = AssignmentBadge.galleryRestriction;
        const tile = document.getElementById('emptypage');
        if (tile) {
            tile.classList.toggle('assignmentLimitReached', !!(r && r.maxScenes && r.sceneCount >= r.maxScenes));
        }
        // Botão de novo personagem: desabilitado quando não sobra nenhum
        // personagem da missão pra adicionar nesta cena (ver UI.addSprite).
        const addActor = document.querySelector('.addsprite');
        if (addActor) {
            const exhausted = allCharactersAtLimit(r, (MediaLib.sprites || []).map(function (s) {
                return s.md5;
            }));
            addActor.classList.toggle('assignmentLimitReached', exhausted);
        }
    }

    static _showStartBanner () {
        if (dismissedThisSession || bannerEl) {
            return;
        }
        bannerEl = newHTML('div', 'assignmentStartBanner', document.body);
        const text = newHTML('span', 'assignmentStartText', bannerEl);
        text.textContent = '🎯 Nova missão: ' + assignment.projectName + ' — Iniciar?';
        const startBtn = newHTML('button', 'assignmentStartBtn', bannerEl);
        startBtn.type = 'button';
        startBtn.textContent = 'Iniciar';
        startBtn.onclick = AssignmentBadge._startMission;
        const closeBtn = newHTML('button', 'assignmentStartClose', bannerEl);
        closeBtn.type = 'button';
        closeBtn.textContent = '✕';
        closeBtn.setAttribute('aria-label', 'Dispensar');
        closeBtn.onclick = AssignmentBadge._dismissBanner;
    }

    static _dismissBanner () {
        // Só esconde pra esta sessão de aba - não persiste nada durável
        // (pedido explícito da spec pra este primeiro passe).
        dismissedThisSession = true;
        AssignmentBadge._hideBanner();
    }

    static _hideBanner () {
        if (bannerEl && bannerEl.parentNode) {
            bannerEl.parentNode.removeChild(bannerEl);
        }
        bannerEl = null;
    }

    static _startMission () {
        if (!assignment) {
            return;
        }
        AssignmentBadge._hideBanner();
        Project.createNewProject({
            name: assignment.projectName,
            assignmentId: assignment.id,
        }, function (md5) {
            assignment.existingProjectId = md5;
            AssignmentBadge._showBadge();
        });
    }

    /**
     * O teclado numérico (<div class="picokeyboard">, criado uma vez em
     * ScratchJr.js#appinit e alternado 'picokeyboard on'/'off' no mesmo
     * instante síncrono do foco/blur de um campo de bloco - ver
     * ScratchJr.js#numEditKey/numEditKeyUp) mora fixo no canto inferior-
     * direito (top ~71.6vh, right ~1vh - editor.css), o MESMO canto do
     * selo/botão de dica (bottom:16px, right:16px - assignment.css). Como o
     * selo tem z-index maior, ele sempre fica por cima, cobrindo o teclado
     * (achado real: "dicas e dados ficam sobre o teclado virtual").
     *
     * Em vez de mover o selo pra sempre pra outro canto (testados: inferior-
     * esquerdo já é a seta `.prevpage` do palco, inferior-direito já tem a
     * seta `.nextpage` por baixo - qualquer canto fixo troca uma sobreposição
     * permanente por outra), observa o atributo `class` do próprio teclado e
     * afasta o selo/botão SÓ enquanto ele está aberto (classe .keyboardOpen,
     * ver assignment.css) - a sobreposição só existe durante os segundos em
     * que o aluno está digitando um número, então o selo volta ao canto de
     * sempre assim que o campo perde o foco. MutationObserver (não o poll de
     * PollScheduler) pra reagir no mesmíssimo instante do toggle, sem esperar
     * a cadência de 800ms/2s do recálculo de progresso.
     */
    static _watchKeypad () {
        if (keypadObserver) {
            return; // já observando - _showBadge só chama isto uma vez, mas por via das dúvidas
        }
        keypadEl = document.querySelector('.picokeyboard');
        if (!keypadEl) {
            return; // layout legado inesperado - best-effort, o selo só não se afasta do teclado
        }
        const sync = function () {
            const open = keypadEl.classList.contains('on');
            if (badgeEl) {
                badgeEl.classList.toggle('keyboardOpen', open);
            }
            if (hintButtonEl) {
                hintButtonEl.classList.toggle('keyboardOpen', open);
            }
        };
        keypadObserver = new MutationObserver(sync);
        keypadObserver.observe(keypadEl, {attributes: true, attributeFilter: ['class']});
        sync(); // estado inicial, caso o teclado já esteja aberto ao montar o selo
    }

    static _showBadge () {
        if (badgeEl) {
            return;
        }
        badgeEl = newHTML('div', 'assignmentBadge', document.body);
        badgeEl.setAttribute('role', 'button');
        badgeEl.tabIndex = 0;
        badgeEl.textContent = '🎯 …';
        badgeEl.onclick = AssignmentBadge._toggleExpanded;

        // Missão já concluída (agora, ou numa sessão anterior - ver init()):
        // mostra o selo fixo, libera galeria/paleta/limites de uma vez e
        // PARA por aqui - nunca cria o botão de dica, nunca inicia o
        // PollScheduler. É exatamente o "parar de capturar dados" depois de
        // concluída (pedido explícito do usuário) - a única coisa que ainda
        // acontece depois disso é o aluno poder abrir o popover (lastProgress,
        // semeado em init() a partir da foto congelada).
        if (everCompleted) {
            badgeEl.classList.add('completed');
            badgeEl.textContent = '✅ Concluído';
            AssignmentBadge._syncSceneLimitUi();
            AssignmentBadge._syncPaletteDefaults();
            AssignmentBadge._watchKeypad();
            return;
        }

        // Botão flutuante de dica - só existe se a missão tiver dicas (ver
        // docblock ponto 7). Escondido de novo em _applyProgress quando a
        // missão completa (mesma hora que _evaluateHints para de rodar).
        if (assignment && Array.isArray(assignment.hints) && assignment.hints.length) {
            AssignmentBadge._createHintButton();
        }
        AssignmentBadge._watchKeypad();

        AssignmentBadge._recomputeLocal();
        // Cadência de recálculo (poll normal/acelerado, recheck instantâneo
        // pós-interação, recheck em visibilitychange, refresh periódico de
        // requisitos) - ver PollScheduler.js pro racional completo. Ligado
        // uma única vez (mesma guarda `if (badgeEl) return` no topo desta
        // função); PollScheduler.stop() em _lockCompletion() desliga pra
        // sempre quando a missão conclui.
        PollScheduler.start({
            onTick: AssignmentBadge._recomputeLocal,
            onRequirementsRefresh: AssignmentBadge._refreshRequirements,
            hasPendingHints: function () {
                return !!(assignment && Array.isArray(assignment.hints) &&
                    assignment.hints.some(function (h) {
                        return h && !dismissedHintIds.has(h.id);
                    }));
            },
        });
    }

    /**
     * Lê o projeto direto do estado em memória do palco - mesmo snapshot
     * que Project.save() serializaria se salvasse agora (Project.getProject()
     * é a função usada nos dois lugares). Não bate no servidor - extraído de
     * _recomputeLocal pra ser reaproveitado também pelo painel de dicas
     * (_openHintsPanel), sem duplicar a leitura.
     */
    static _readProjectJson () {
        if (!assignment || !ScratchJr.stage || !ScratchJr.stage.pages || !ScratchJr.stage.pages.length) {
            return null; // palco ainda não montado - próximo tick tenta de novo
        }
        try {
            // Com a máscara: bloco com valor padrão ainda não confirmado pelo
            // aluno não conta como valor feito (ver Project.maskUnconfirmed).
            Project.setMaskUnconfirmed(true);
            return Project.getProject(ScratchJr.stage.pages[0].id);
        } catch (err) {
            return null; // best-effort - nunca deixa um erro de leitura quebrar o selo
        } finally {
            Project.setMaskUnconfirmed(false);
        }
    }

    static _recomputeLocal () {
        // Sticky - ver docblock de everCompleted no topo do arquivo. Nunca
        // reavalia nada depois de concluída, mesmo que o aluno mude o
        // projeto - é o que também garante que nenhum poll chegue a
        // reagendar-se de novo depois de _lockCompletion() ter parado os
        // timers (ver _applyProgress).
        if (everCompleted) {
            return;
        }
        // Sombra de posicionamento (StagePlacementGhost.js): reconciliação
        // idempotente e barata - cobre a primeira renderização depois do
        // init() assíncrono e serve de rede de segurança pra qualquer
        // mudança do palco que não passe pelos ganchos de Stage/Thumbs.
        refreshStagePlacementGhosts();
        // Aluno com um campo de bloco em edição (teclado de texto do say ou
        // teclado numérico) - não avalia nada AINDA. Pedido explícito: os
        // parabéns (e os alertas) só depois que ele termina e o campo perde o
        // foco. Sem isso, digitando "12" num bloco cujo alvo é 1, o "1"
        // intermediário já completava a missão por um instante.
        if (ScratchJr.activeFocus) {
            return;
        }
        const projectJson = AssignmentBadge._readProjectJson();
        if (!projectJson) {
            return;
        }
        AssignmentBadge._syncSceneLimitUi();
        const actual = computeProjectManifest(projectJson);
        const comparison = compareManifests(assignment.requirements, actual);
        AssignmentBadge._applyProgress({
            hasAssignment: true,
            projectName: assignment.projectName,
            ...comparison,
        });
        AssignmentBadge._evaluateHints(comparison.completed, projectJson);
    }

    /**
     * Só recarrega o lado REQUISITADO (assignment.requirements), consultando
     * GET /assignments/for-student-project/<projeto atual> de novo - cobre o
     * caso (raro) de o professor reautorar/editar o exemplo enquanto o
     * aluno já está com a missão aberta. Pelo PROJETO (não mais GET
     * /active) pra continuar funcionando com uma missão antiga aberta pelo
     * menu "Missões" (lobby/MissionsMenu.js), do mesmo jeito que init() -
     * ver docblock lá. Reaplica o cálculo local na sequência com o
     * requisito novo.
     */
    static async _refreshRequirements () {
        if (!assignment || !ScratchJr.currentProject) {
            return;
        }
        let res;
        try {
            res = await apiFetch('/assignments/for-student-project/' + encodeURIComponent(ScratchJr.currentProject));
        } catch (err) {
            return; // best-effort - próximo tick tenta de novo
        }
        if (!res.ok) {
            return;
        }
        const data = await res.json().catch(function () {
            return {};
        });
        if (!data || !data.assignment || String(data.assignment.id) !== String(assignment.id)) {
            return; // missão mudou/sumiu no meio da sessão - não é o escopo deste refresh
        }
        assignment.requirements = data.assignment.requirements;
        // Sem esta linha a sombra de posicionamento (StagePlacementGhost.js)
        // nunca veria o professor mover um personagem e reautorar a missão
        // no meio da sessão do aluno - o _recomputeLocal abaixo a redesenha.
        assignment.stagePlacements = data.assignment.stagePlacements;
        AssignmentBadge._recomputeLocal();
    }

    static _applyProgress (data) {
        lastProgress = data;
        const groups = [data.scenes, data.characters, data.blocks];
        const met = groups.filter(function (g) {
            return g && g.met;
        }).length;
        const isComplete = !!data.completed;

        if (badgeEl) {
            // Verde + "Concluído" na primeira vez que completed=true - e,
            // graças ao trava-e-para-de-reavaliar logo abaixo (everCompleted),
            // essa é a ÚLTIMA vez que este bloco roda: nunca mais volta pro
            // selo normal depois, mesmo que o aluno apague um bloco/cena/
            // personagem que fazia parte do que fora exigido (decisão
            // explícita do usuário - "já foi concluído, fica concluído").
            badgeEl.classList.toggle('completed', isComplete);
            badgeEl.textContent = isComplete ? '✅ Concluído' : ('🎯 ' + met + '/' + groups.length);
        }
        if (hintButtonEl) {
            // Escondido enquanto completo - mesma regra de _evaluateHints
            // (dica de coach nunca aparece depois de concluído, então o
            // botão que dá acesso a ela também não faz sentido aqui).
            hintButtonEl.classList.toggle('hidden', isComplete);
        }
        if (popoverEl) {
            AssignmentBadge._renderPopover(data);
        }

        if (!everCompleted && isComplete) {
            // Primeira vez que fica completa nesta sessão (ou o servidor
            // ainda não sabia - ver init()) - trava pra sempre AGORA, antes
            // do modal/timers abaixo, e já reflete o destravamento na UI
            // (limite de cena/personagem) neste mesmo tick, sem esperar o
            // próximo recálculo (que não vai mais acontecer).
            everCompleted = true;
            AssignmentBadge._syncSceneLimitUi();
            AssignmentBadge._lockCompletion();
            // stagePlacementsState já devolve null (everCompleted) - isto só
            // remove AGORA as sombras ainda na tela (o tick que as
            // redesenharia não roda mais depois de concluída).
            refreshStagePlacementGhosts();
        }
        if (wasComplete === false && isComplete) {
            // Parabéns tem prioridade sobre uma dica de coach eventualmente
            // aberta neste exato tick (ver _showCoachModal - só um modal por
            // vez) - fecha ela pra abrir a celebração no lugar. wasComplete
            // vira true logo abaixo de qualquer forma, então essa dica não
            // seria reavaliada de novo mesmo se a deixássemos aberta (missão
            // completa nunca mostra dica - ver _evaluateHints). Fecha
            // também o painel navegável (_openHintsPanel), se estiver
            // aberto - senão os dois overlays (mesma classe DOM/CSS)
            // ficariam empilhados um por cima do outro.
            AssignmentBadge._closeCoachModal();
            AssignmentBadge._closeHintsPanel();
            AssignmentBadge._showCoachModal({
                icon: '🎉',
                title: 'Parabéns!',
                text: 'Você concluiu a missão: ' + ((data.projectName || (assignment && assignment.projectName)) || 'Missão'),
            });
        }
        wasComplete = isComplete;
        AssignmentBadge._syncPaletteDefaults();
    }

    /**
     * Desliga a cadência inteira (PollScheduler.stop() - poll normal, refresh
     * de requisitos do professor, recálculo instantâneo, tudo) e avisa o
     * servidor que a missão foi concluída (ver POST /assignments/:id/complete) -
     * fire-and-forget, nunca bloqueia nem desfaz o estado sticky local se
     * falhar (a conquista já vale nesta sessão de qualquer forma; só não
     * persiste entre sessões até a próxima vez que completar de novo, o que
     * aqui é impossível já que sticky nunca volta a false - então, na
     * prática, uma falha de rede aqui só significa "essa aba específica não
     * vai anunciar ao servidor", mas outra aba/sessão futura tentaria de
     * novo se algum dia everCompleted começasse false outra vez, o que não
     * acontece. Aceitável: best-effort mesmo).
     */
    static _lockCompletion () {
        PollScheduler.stop();
        if (!assignment || !assignment.id) {
            return;
        }
        setCompletionPending(true);
        AssignmentBadge._reportCompletion(assignment.id, 0);
    }

    /**
     * [2026-12] O servidor RECALCULA a conclusao a partir do projeto SALVO no
     * banco (POST /:id/complete), mas o cliente detecta no estado AO VIVO da
     * tela - o autosave so roda a cada 10s, entao o POST de uma tentativa unica
     * lia um JSON desatualizado, o servidor respondia {completed:false} e nada
     * era gravado (everCompleted e sticky, o polling ja parou - nunca
     * retentava): o painel do professor nunca mostrava quem terminou. Agora
     * forca um save ANTES de cada tentativa e retenta (poucas vezes, com
     * espera) enquanto o servidor ainda disser completed:false.
     */
    static _reportCompletion (assignmentId, attempt) {
        const MAX_RETRIES = 4;
        const RETRY_DELAY_MS = 6000;
        let sent = false;

        function send () {
            if (sent) {
                return;
            }
            sent = true;
            apiFetch('/assignments/' + assignmentId + '/complete', {method: 'POST'})
                .then(function (res) {
                    return res.ok ? res.json() : null;
                })
                .then(function (body) {
                    if (body && body.completedAt && assignment && String(assignment.id) === String(assignmentId)) {
                        assignment.completedAt = body.completedAt;
                    }
                    // Servidor confirmou e gravou a conclusao: avisa o painel do
                    // professor em tempo real (LiveWatch.js escuta e manda o
                    // broadcast 'mission_completed' na presenca da turma). Evento
                    // de DOM em vez de import direto pra nao criar ciclo de import.
                    if (body && body.completed && body.persisted !== false) {
                        try {
                            document.dispatchEvent(new CustomEvent('qubitjr:mission-completed',
                                {detail: {assignmentId: assignmentId}}));
                        } catch (_) { /* best-effort */ }
                        setCompletionPending(false);
                        return;
                    }
                    retry();
                })
                .catch(function (err) {
                    console.warn('[AssignmentBadge] POST .../complete falhou (não-fatal):', err && err.message);
                    retry();
                });
        }

        function retry () {
            if (attempt < MAX_RETRIES) {
                setTimeout(function () {
                    AssignmentBadge._reportCompletion(assignmentId, attempt + 1);
                }, RETRY_DELAY_MS);
            } else {
                setCompletionPending(false); // esgotou as tentativas - nao prende o aluno pra sempre
            }
        }

        // Garante que o servidor leia o estado atual: salva primeiro e so
        // entao avisa. Timeout de seguranca se o save nao responder.
        const timer = setTimeout(send, 5000);
        try {
            ScratchJr.saveProject(null, function () {
                clearTimeout(timer);
                send();
            }, true);
        } catch (err) {
            clearTimeout(timer);
            send();
        }
    }

    /**
     * Avalia assignment.hints (nesta ordem - ver docblock do topo do
     * arquivo) e acha a dica proativa pronta (HintEngine.js#
     * nextProactiveHint: a primeira pendente, se não dispensada - intro/
     * manual já dispensadas são puladas, ver o porquê lá: sem isso, fechar
     * a intro calava todas as dicas proativas da missão). Duas coisas acontecem com esse
     * resultado, independentemente uma da outra:
     *  1. O ponto/indicador do botão flutuante é atualizado (ver
     *     _updateHintButton) - reflete "há dica pronta" mesmo que ela não
     *     seja mostrada AGORA por causa da espera de ociosidade abaixo. É
     *     assim que o botão dá acesso imediato a algo que o poll automático
     *     ainda vai esperar o aluno ficar parado (IDLE_BEFORE_HINT_MS) pra
     *     mostrar sozinho.
     *  2. Se o aluno está ocioso há IDLE_BEFORE_HINT_MS (ver PollScheduler.
     *     idleFor()), E nenhum modal está aberto agora (congrats ou outra
     *     dica), a dica é mostrada de fato via _showCoachModal.
     * Não faz nada (dica nenhuma, ponto nenhum) se a missão já está
     * completa - o modal de parabéns cobre esse caso e dica de coach nunca
     * aparece depois de concluído. Reaproveita o mesmo detailedManifest.js
     * pro projectJson já lido por _recomputeLocal, sem ida extra ao
     * servidor.
     */
    static _evaluateHints (isComplete, projectJson) {
        if (isComplete) {
            AssignmentBadge._updateHintButton(false);
            return;
        }
        const hints = (assignment && Array.isArray(assignment.hints)) ? assignment.hints : [];
        if (!hints.length) {
            return;
        }
        // TODA a decisão (qual dica/alerta, trava "só a mais antiga pendente",
        // prioridade alerta > dica, esperas de ociosidade, guardas de modal/
        // painel aberto) mora em HintEngine.js#decideHintAction - pura e
        // testada (decideHintAction.test.js). Aqui só se executam os efeitos
        // descritos pelo retorno: ponto do botão, eventos, modal, pisca.
        const decision = decideHintAction({
            hints: hints,
            detailed: computeDetailedManifest(projectJson),
            dismissed: dismissedHintIds,
            alerted: wrongValueAlerted,
            idleMs: PollScheduler.idleFor(),
            modalOpen: isCenterModalOpen(),
            // hintsPanelEl aberto: o aluno já está olhando as dicas por conta
            // própria (ver _openHintsPanel) - não interrompe por cima.
            panelOpen: !!hintsPanelEl,
        });
        // Ponto do botão flutuante: reflete "há dica pronta" mesmo quando ela
        // ainda não pode ser MOSTRADA agora (ociosidade/modal já aberto) -
        // ver docblock do ponto 1 no topo do arquivo. Bug real encontrado
        // na refatoração Fase 0: esta chamada nunca existia com `true`, só
        // com `false` (no ramo isComplete acima) - o pontinho nunca ligava.
        if (decision.buttonDot !== null) {
            AssignmentBadge._updateHintButton(decision.buttonDot);
        }
        const action = decision.action;
        if (!action) {
            return;
        }
        if (action.kind === 'alert') {
            const alertHint = action.hint;
            const alertInfo = action.info;
            // Em "fora de ordem" o texto dito (e o evento gravado) é o da dica
            // PENDENTE que o aluno pulou, não o da que ele já montou.
            const spokenHint = action.spokenHint;
            recordHintEvent(spokenHint.id, 'shown');
            // Evento = 'wrong_' + kind: value/order/confirm/fill (legado e
            // alinhamento), trigger (só legado) e extra (só alinhamento -
            // 'wrong_extra', novo na Fase 3).
            recordHintEvent(spokenHint.id, 'wrong_' + alertInfo.kind);
            AssignmentBadge._showCoachModal({
                icon: '🤔',
                // Textos (legado e alinhamento) moram em HintEngine.js#alertText.
                text: alertText(alertInfo, spokenHint),
                extraClass: 'assignmentCoachCard',
                characterMd5: spokenHint.when && spokenHint.when.characterMd5,
                onClose: function () {
                    wrongValueAlerted.add(alertInfo.sig);
                    // Esta dica já foi dita (agora) - não repete a versão
                    // proativa com o mesmo texto logo em seguida.
                    dismissedHintIds.add(spokenHint.id);
                    recordHintEvent(spokenHint.id, 'dismissed');
                    // O modal cobria o palco - agora que fechou, mostra QUAL
                    // bloco está errado.
                    AssignmentBadge._highlightMistake(alertHint, alertInfo);
                },
            });
            return;
        }
        const readyHint = action.hint; // action.kind === 'hint'
        recordHintEvent(readyHint.id, 'shown');
        AssignmentBadge._showCoachModal({
            icon: '💡',
            text: readyHint.text,
            extraClass: 'assignmentCoachCard',
            characterMd5: readyHint.when && readyHint.when.characterMd5,
            onClose: function () {
                dismissedHintIds.add(readyHint.id);
                recordHintEvent(readyHint.id, 'dismissed');
                // Não precisa marcar atividade aqui - o próprio clique no
                // botão de fechar já passa pelo listener global de
                // PollScheduler (fase de captura, ver docblock daquele
                // arquivo), reiniciando a espera de ociosidade sozinho.
            },
        });
    }

    /**
     * BLOCO de gatilho (onflag/onclick/...) do script onde `block` está -
     * sobe pela cadeia prev até o primeiro bloco; se ele for o miolo de um
     * `repeat` (ninguém aponta pra ele por prev), sobe pro repeat que o
     * contém. Devolve o próprio Block (não só o tipo) porque o onmessage
     * precisa também do NOME da mensagem (getArgValue - falha F8, ver
     * _triggerMatches). null se o script não começa com um bloco de início
     * (bloco solto).
     */
    static _triggerOfBlock (block, allBlocks) {
        let first = block.findFirst();
        for (let guard = 0; guard < 20; guard++) {
            if (/^on(flag|click|touch|message)$/.test(first.blocktype)) {
                return first;
            }
            const first0 = first;
            const owner = allBlocks.find(function (b) {
                return b.inside === first0;
            });
            if (!owner) {
                return null;
            }
            first = owner.findFirst();
        }
        return null;
    }

    /**
     * O bloco de gatilho `triggerBlock` (ver _triggerOfBlock) é o que a dica
     * pede? Sem when.trigger, qualquer script COM gatilho serve (bloco solto
     * nunca - falha F10/decisão D1: blocos soltos não contam pra nada). Com
     * when.triggerArg (onmessage, falha F8), a mensagem também precisa bater -
     * mesma regra de HintEngine.js#blockMatch.
     */
    static _triggerMatches (triggerBlock, when) {
        if (!triggerBlock) {
            return false;
        }
        if (!when.trigger) {
            return true;
        }
        if (triggerBlock.blocktype !== when.trigger) {
            return false;
        }
        if (when.trigger === 'onmessage' && typeof when.triggerArg === 'string') {
            return triggerBlock.getArgValue() === when.triggerArg;
        }
        return true;
    }

    /**
     * O sprite selecionado AGORA no editor é a cópia do personagem que o
     * alerta aponta? Confere, no estado ATUAL do palco (nada guardado do
     * momento em que o alerta foi decidido - regra R8: o aluno pode ter
     * trocado de cena/personagem, apagado ou criado cópias com o modal
     * aberto):
     *  - a página atual é a ocorrência certa do fundo (when.sceneOccurrence,
     *    contada na ordem de stage.pages - a mesma ordem que
     *    Project.js grava e que o manifesto percorre);
     *  - o sprite selecionado tem o md5 da dica e, quando há uma cópia
     *    específica (info.characterOccurrence, vinda de mistakeInfo/orderInfo -
     *    ver HintEngine.js), é a N-ésima cópia desse md5 na página (ordem de
     *    Page#getSprites = ordem de page.sprites, a mesma do manifesto). Sem
     *    info.characterOccurrence (personagem sem cópias / dica legada sem
     *    cópias no aluno) qualquer cópia selecionada serve, como antes.
     */
    static _isSelectedTarget (when, info) {
        const spr = ScratchJr.getSprite();
        if (!spr || spr.md5 !== when.characterMd5) {
            return false;
        }
        const stage = ScratchJr.stage;
        const page = stage.currentPage;
        if (when.sceneMd5) {
            const sameBackground = stage.pages.filter(function (p) {
                return p.md5 === when.sceneMd5;
            });
            if (sameBackground.indexOf(page) !== (when.sceneOccurrence || 1) - 1) {
                return false;
            }
        }
        if (info.characterOccurrence) {
            const copies = page.getSprites().filter(function (id) {
                return gn(id).owner.md5 === when.characterMd5;
            });
            if (copies.indexOf(page.currentSpriteName) !== info.characterOccurrence - 1) {
                return false;
            }
        }
        return true;
    }

    /**
     * Faz PISCAR no editor o(s) bloco(s) que o alerta "Quase!" aponta como
     * errado: os do tipo da dica com valor diferente do exigido (kind
     * 'value') ou sob outro gatilho (kind 'trigger'). Só quando o personagem
     * da dica - a CÓPIA certa, na cena certa (ver _isSelectedTarget) - é o
     * que está selecionado agora (a área de scripts mostrada é a dele) -
     * senão não há o que piscar ali, e o texto do alerta já disse o que
     * fazer. Os blocos vivos são lidos AGORA (getBlocks() do editor no
     * momento do highlight, chamado no onClose do modal), nunca guardados do
     * momento do alerta - R8. Best-effort: qualquer surpresa no DOM legado
     * vira no-op, nunca um erro pro aluno. Sai sozinho depois de
     * MISTAKE_BLINK_MS.
     */
    static _highlightMistake (hint, info) {
        AssignmentBadge._clearMistakeBlink();
        if (info && info.source === 'expected') {
            AssignmentBadge._highlightAligned(hint, info);
            return;
        }
        try {
            const when = hint.when;
            const scriptsEl = ScratchJr.getActiveScript();
            if (!AssignmentBadge._isSelectedTarget(when, info) || !scriptsEl || !scriptsEl.owner) {
                return;
            }
            const blocks = scriptsEl.owner.getBlocks();
            const wantedTypes = Array.isArray(when.blockTypes) ? when.blockTypes : [];
            const wantedArgs = when.blockArgs || {};
            blockBlinkEls = blocks.filter(function (b) {
                if (!wantedTypes.includes(b.blocktype)) {
                    return false;
                }
                const triggerBlock = AssignmentBadge._triggerOfBlock(b, blocks);
                const inRightTrigger = AssignmentBadge._triggerMatches(triggerBlock, when);
                if (info.kind === 'confirm' || info.kind === 'fill') {
                    return inRightTrigger && !!(b.arg && b.arg.unconfirmed);
                }
                if (info.kind === 'order') {
                    // Os blocos que ele já montou da dica posterior (no gatilho dela).
                    return inRightTrigger;
                }
                if (info.kind === 'trigger') {
                    // Inclui blocos soltos do tipo: também estão "no lugar
                    // errado" (nunca executam) - é o que o aluno precisa mover.
                    return !inRightTrigger;
                }
                if (!inRightTrigger) {
                    return false;
                }
                const want = wantedArgs[b.blocktype];
                return want !== undefined && Number(b.getArgValue()) !== want;
            }).map(function (b) {
                return b.div;
            });
            blockBlinkEls.forEach(function (el) {
                el.classList.add('assignmentBlockBlink');
            });
            if (blockBlinkEls.length) {
                blockBlinkTimer = window.setTimeout(AssignmentBadge._clearMistakeBlink, MISTAKE_BLINK_MS);
            }
        } catch (err) {
            console.warn('[AssignmentBadge] _highlightMistake falhou (não-fatal):', err && err.message);
        }
    }

    /**
     * _highlightMistake de um alerta do ALINHAMENTO (info.source 'expected',
     * Fase 3): pisca exatamente UM bloco - o da posição que o alinhamento
     * aponta. R8: nada do momento da decisão é reaproveitado além do kind -
     * o projeto é relido AGORA (_readProjectJson, com a máscara de não
     * confirmados, igual ao poll), o alinhamento é refeito
     * (HintEngine.js#freshAlignmentTarget) e, se a mesma dica ainda está no
     * mesmo kind de alerta, a posição FRESCA ({scriptIndex, path}) é mapeada
     * pro Block vivo por HintEngine.js#resolveLiveBlock sobre
     * getEncodableBlocks() da área de scripts do sprite selecionado - a mesma
     * lista que Sprite.js#getData acabou de serializar (ver o docblock de
     * resolveLiveBlock pra correspondência índice a índice). Estado
     * mudou/sumiu, ou o sprite selecionado não é a cópia avaliada (cena/
     * personagem/ocorrência, _isSelectedTarget): não pisca nada.
     */
    static _highlightAligned (hint, info) {
        try {
            const projectJson = AssignmentBadge._readProjectJson();
            if (!projectJson) {
                return;
            }
            const hints = (assignment && Array.isArray(assignment.hints)) ? assignment.hints : [hint];
            const target = freshAlignmentTarget(hints, hint, info, computeDetailedManifest(projectJson));
            const scriptsEl = ScratchJr.getActiveScript();
            if (!target || !scriptsEl || !scriptsEl.owner ||
                !AssignmentBadge._isSelectedTarget(hint.when, {characterOccurrence: target.characterOccurrence})) {
                return;
            }
            const block = resolveLiveBlock(scriptsEl.owner.getEncodableBlocks(), target.position);
            if (!block || !block.div) {
                return;
            }
            blockBlinkEls = [block.div];
            block.div.classList.add('assignmentBlockBlink');
            blockBlinkTimer = window.setTimeout(AssignmentBadge._clearMistakeBlink, MISTAKE_BLINK_MS);
        } catch (err) {
            console.warn('[AssignmentBadge] _highlightAligned falhou (não-fatal):', err && err.message);
        }
    }

    static _clearMistakeBlink () {
        if (blockBlinkTimer) {
            window.clearTimeout(blockBlinkTimer);
            blockBlinkTimer = null;
        }
        blockBlinkEls.forEach(function (el) {
            el.classList.remove('assignmentBlockBlink');
        });
        blockBlinkEls = [];
    }

    // _blockMatch, _orderInfo, _mistakeInfo, _findSceneAndCharacter,
    // _actorLabelFor e _hintConditionHolds foram extraídas pra HintEngine.js
    // (refatoração Fase 0) - eram as únicas funções 100% puras deste arquivo
    // (sem DOM/ScratchJr), usadas tanto por _evaluateHints (poll automático)
    // quanto por _openHintsPanel/_renderHintsPanel (painel manual). Ver
    // HintEngine.js e HintEngine.test.js. Import no topo deste arquivo.

    /**
     * Botão flutuante de dica - via manual pro aluno/professor testando não
     * ficar refém do poll automático (ver constantes HINTS_PENDING_REFRESH_MS/
     * IDLE_BEFORE_HINT_MS no topo do arquivo). Fica ao lado do selo de
     * progresso, mesma linguagem visual (ver assignment.css). Criado uma
     * única vez em _showBadge(), só se a missão tiver pelo menos uma dica.
     */
    static _createHintButton () {
        hintButtonEl = newHTML('div', 'assignmentHintButton', document.body);
        hintButtonEl.setAttribute('role', 'button');
        hintButtonEl.tabIndex = 0;
        hintButtonEl.title = 'Ver todas as dicas';
        hintButtonEl.textContent = '💡';
        const dot = newHTML('span', 'assignmentHintButtonDot hidden', hintButtonEl);
        dot.setAttribute('aria-hidden', 'true');
        hintButtonEl.onclick = AssignmentBadge._openHintsPanel;
    }

    /**
     * Liga/desliga o pontinho de "dica pronta" no botão - chamado a cada
     * avaliação (_evaluateHints), então reflete o estado real mesmo quando
     * a dica em si ainda não foi mostrada por causa do cooldown.
     */
    static _updateHintButton (hasReadyHint) {
        if (!hintButtonEl) {
            return;
        }
        const dot = hintButtonEl.querySelector('.assignmentHintButtonDot');
        if (dot) {
            dot.classList.toggle('hidden', !hasReadyHint);
        }
    }

    /**
     * Clique no botão flutuante: abre um painel navegável (Anterior/
     * Próxima) com TODAS as dicas da missão, na ordem de assignment.hints -
     * não depende de nenhuma condição estar "pronta" nem de cooldown (ver
     * _showCoachModal/_evaluateHints pro modal automático, que continua
     * existindo em paralelo - achado em teste real: a espera do automático
     * "hora funciona hora não" por natureza, já que é baseado em timing;
     * o painel é a via 100% determinística, sempre disponível). Recomputa
     * o projeto antes de montar o painel pra cada dica mostrar seu status
     * (✅ já resolvida / 💡 ainda vale) com base no estado ATUAL, não no
     * momento em que a dica foi gerada. Não abre por cima do modal
     * automático já aberto - fecha primeiro (clicar fora/Continuar) antes
     * de abrir o painel.
     */
    static _openHintsPanel () {
        if (!assignment || isCenterModalOpen() || hintsPanelEl) {
            return;
        }
        const hints = Array.isArray(assignment.hints) ? assignment.hints : [];
        if (!hints.length) {
            return; // nunca deveria acontecer - o botão só existe com hints.length > 0
        }
        AssignmentBadge._recomputeLocal(); // status de cada dica no painel reflete o projeto agora
        const projectJson = AssignmentBadge._readProjectJson();
        const detailed = projectJson ? computeDetailedManifest(projectJson) : {scenes: []};
        // Alinhamento (dicas com when.expected) calculado UMA vez pro painel
        // inteiro - reaproveitado no status de cada dica a cada Anterior/Próxima.
        const expectedResults = expectedResultsFor(hints, detailed);

        // Sempre começa na primeira dica, em ordem, cuja condição ainda
        // esteja batendo no projeto do aluno agora (primeira tarefa ainda
        // não concluída) - decisão explícita do usuário: clicar na dica deve
        // levar direto pro que falta fazer. Não depende de dismissedHintIds
        // (que controla só o modal automático - uma dica dispensada pode
        // voltar a valer se o aluno desfizer progresso).
        //
        // "mission_intro" NUNCA conta como tarefa pra esse cálculo - achado em
        // teste real (2ª rodada): ela é a apresentação da missão inteira, sem
        // cena/personagem nenhum pra checar, então hintConditionHolds (HintEngine.js) sempre
        // devolve true pra ela (ver aquele switch case) - sem essa exclusão,
        // o painel sempre abria de volta na intro (ela é sempre hints[0]),
        // nunca avançava pra tarefa de verdade mesmo com progresso real já
        // feito. Filtrada só AQUI (navegação); ela continua contando
        // normalmente pro modal automático (_evaluateHints) e pro botão
        // Anterior/Próxima dentro do painel já aberto.
        let startIndex = hints.findIndex(function (h) {
            return h && h.when && h.when.type !== 'mission_intro' && hintConditionHolds(h, detailed, expectedResults);
        });
        if (startIndex < 0) {
            startIndex = 0;
        }

        AssignmentBadge._renderHintsPanel(hints, detailed, startIndex, expectedResults);
    }

    /**
     * Monta o painel uma única vez e reaproveita os mesmos elementos nos
     * cliques de Anterior/Próxima (só troca texto/contador/status) - sem
     * recriar DOM a cada navegação. Fecha só pelo botão "Fechar" (nunca
     * clicando fora), e esse botão só funciona depois de CLOSE_DELAY_MS -
     * ver docblock daquela constante no topo do arquivo.
     */
    static _renderHintsPanel (hints, detailed, startIndex, expectedResults) {
        let index = startIndex;

        hintsPanelEl = newHTML('div', 'assignmentCompleteOverlay', document.body);
        // Sem onclick no fundo - só o botão "Fechar" dentro do cartão fecha
        // (ver CLOSE_DELAY_MS no topo do arquivo).
        const card = newHTML('div', 'assignmentCompleteCard assignmentCoachCard assignmentHintsPanelCard', hintsPanelEl);
        const emoji = newHTML('div', 'assignmentCompleteEmoji', card);
        emoji.textContent = '💡';
        // Miniatura do personagem da dica (mesmo padrão de _showCoachModal,
        // ver characterThumbSrc) - sem isto o painel navegável mostrava só o
        // texto, diferente do modal automático de dica/alerta, que sempre
        // mostra a miniatura. Recriada a cada render() porque o personagem
        // muda com Anterior/Próxima.
        let thumbEl = null;
        const status = newHTML('div', 'assignmentHintsPanelStatus', card);
        const actorEl = newHTML('div', 'assignmentHintsPanelActor', card);
        const textEl = newHTML('div', 'assignmentCompleteText', card);
        const counter = newHTML('div', 'assignmentHintsPanelCounter', card);

        const nav = newHTML('div', 'assignmentHintsPanelNav', card);
        const prevBtn = newHTML('button', 'assignmentHintsPanelNavBtn', nav);
        prevBtn.type = 'button';
        prevBtn.textContent = '◀ Anterior';
        const nextBtn = newHTML('button', 'assignmentHintsPanelNavBtn', nav);
        nextBtn.type = 'button';
        nextBtn.textContent = 'Próxima ▶';

        const closeBtn = newHTML('button', 'assignmentCompleteClose', card);
        closeBtn.type = 'button';
        closeBtn.textContent = 'Fechar';

        function render () {
            const hint = hints[index];
            if (thumbEl && thumbEl.parentNode) {
                thumbEl.parentNode.removeChild(thumbEl);
                thumbEl = null;
            }
            const thumbSrc = characterThumbSrc(hint && hint.when && hint.when.characterMd5);
            if (thumbSrc) {
                thumbEl = newHTML('img', 'assignmentCompleteThumb', card);
                thumbEl.src = thumbSrc;
                thumbEl.alt = '';
                thumbEl.onerror = function () {
                    if (thumbEl.parentNode) {
                        thumbEl.parentNode.removeChild(thumbEl);
                    }
                    thumbEl = null;
                };
                card.insertBefore(thumbEl, status);
            }
            textEl.textContent = (hint && hint.text) || '';
            const actorLabel = hint ? actorLabelFor(hint, detailed) : null;
            actorEl.textContent = actorLabel || '';
            actorEl.classList.toggle('hidden', !actorLabel);
            counter.textContent = (index + 1) + ' de ' + hints.length;
            const stillNeeded = hint && hintConditionHolds(hint, detailed, expectedResults);
            status.textContent = stillNeeded ? '💡 ainda vale' : '✅ já resolvida';
            status.classList.toggle('done', !stillNeeded);
            prevBtn.disabled = index <= 0;
            nextBtn.disabled = index >= hints.length - 1;
        }

        prevBtn.onclick = function () {
            if (index > 0) {
                index -= 1;
                render();
            }
        };
        nextBtn.onclick = function () {
            if (index < hints.length - 1) {
                index += 1;
                render();
            }
        };
        closeBtn.onclick = AssignmentBadge._closeHintsPanel;
        // Navegar (Anterior/Próxima) fica liberado na hora - só o "Fechar"
        // tem o delay, já que é a única ação que descarta o painel de vez.
        closeBtn.disabled = true;
        window.setTimeout(function () {
            closeBtn.disabled = false;
        }, CLOSE_DELAY_MS);

        render();
    }

    static _closeHintsPanel () {
        if (hintsPanelEl && hintsPanelEl.parentNode) {
            hintsPanelEl.parentNode.removeChild(hintsPanelEl);
        }
        hintsPanelEl = null;
    }

    /**
     * Modal central reutilizável - mostra tanto o "Parabéns" (transição ao
     * vivo pra completo, ver wasComplete acima) quanto uma dica de coach
     * (assignment.hints, ver _evaluateHints), com a mesma estrutura DOM e
     * as mesmas classes CSS de sempre (assignmentComplete* - nome
     * histórico do parabéns, mantido de propósito pra não precisar tocar
     * no CSS já existente). `extraClass`, quando passado, soma uma classe
     * a mais no cartão (usado pela dica pra ganhar um acento visual
     * diferente - ver a seção nova em assignment.css). `title` omitido/
     * null pula o elemento de título inteiro (a dica é só ícone + texto,
     * sem cabeçalho). Só o botão "Continuar" fecha (clicar fora do cartão
     * não faz mais nada - ver CLOSE_DELAY_MS no topo do arquivo), e mesmo
     * esse botão só funciona depois de CLOSE_DELAY_MS (fica desabilitado
     * até lá) - clicar dispara `onClose`, se houver: _evaluateHints usa
     * isso pra marcar a dica como dispensada nesta sessão (ver
     * dismissedHintIds).
     */
    static _showCoachModal ({icon, title, text, extraClass, characterMd5, onClose}) {
        // Miniatura de QUAL personagem a dica/alerta se refere (pnglibrary,
        // ver characterThumbSrc acima) - sem ela a criança só tem o texto
        // pra adivinhar de quem está falando. Ausente pra dicas sem
        // personagem (scene_missing/message_not_received/mission_intro/
        // manual - when.characterMd5 nunca existe nessas) ou se o asset
        // não existir (onerror remove, não deixa ícone quebrado - ver
        // CenterModal.js).
        showCenterModal({
            icon: icon, title: title, text: text, extraClass: extraClass,
            thumbSrc: characterThumbSrc(characterMd5),
            closeDelayMs: CLOSE_DELAY_MS, onClose: onClose,
        });
    }

    static _closeCoachModal () {
        closeCenterModal();
    }

    static _toggleExpanded () {
        if (popoverEl) {
            AssignmentBadge._closePopover();
        } else {
            AssignmentBadge._openPopover();
        }
    }

    static _openPopover () {
        popoverEl = newHTML('div', 'assignmentPopover', document.body);
        if (lastProgress) {
            AssignmentBadge._renderPopover(lastProgress);
        } else {
            popoverEl.textContent = 'Carregando...';
        }
        // Registra o listener de "clicar fora fecha" só no próximo tick -
        // senão o próprio clique que ABRIU o popover (que já borbulhou até
        // aqui) seria capturado de novo e fecharia na hora.
        window.setTimeout(function () {
            document.addEventListener('mousedown', AssignmentBadge._onOutsideClick);
        }, 0);
    }

    static _closePopover () {
        document.removeEventListener('mousedown', AssignmentBadge._onOutsideClick);
        if (popoverEl && popoverEl.parentNode) {
            popoverEl.parentNode.removeChild(popoverEl);
        }
        popoverEl = null;
    }

    static _onOutsideClick (e) {
        if (!popoverEl) {
            return;
        }
        if (popoverEl.contains(e.target) || e.target === badgeEl) {
            return;
        }
        AssignmentBadge._closePopover();
    }

    static _renderPopover (data) {
        popoverEl.innerHTML = '';
        const title = newHTML('div', 'assignmentPopoverTitle', popoverEl);
        title.textContent = data.projectName || 'Missão';
        AssignmentBadge._renderRow(popoverEl, '🎬 Cenas', data.scenes);
        AssignmentBadge._renderRow(popoverEl, '🧑 Personagens', data.characters);
        AssignmentBadge._renderRow(popoverEl, '🧩 Blocos', data.blocks);
    }

    static _renderRow (parent, label, group) {
        if (!group) {
            return;
        }
        const row = newHTML('div', 'assignmentPopoverRow' + (group.met ? ' met' : ''), parent);
        const name = newHTML('span', 'assignmentPopoverLabel', row);
        name.textContent = label;
        const val = newHTML('span', 'assignmentPopoverValue', row);
        val.textContent = group.actual + '/' + group.required + (group.met ? ' ✓' : '');
    }
}

// Registra-se como fonte de verdade de GalleryRestriction.js - ver docblock
// daquele arquivo pra entender por quê isso não é um import direto no
// sentido contrário (Library.js -> este arquivo).
registerZeroBlockDefaultsProvider(function () {
    return AssignmentBadge.zeroDefaultsActive;
});
registerGalleryRestrictionProvider(function () {
    return AssignmentBadge.galleryRestriction;
});
registerMissionPendingProvider(function () {
    return AssignmentBadge.missionPending;
});
registerStagePlacementsProvider(function () {
    return AssignmentBadge.stagePlacementsState;
});
