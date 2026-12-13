/**
 * shared/assignmentScoring.mjs
 *
 * Fonte ÚNICA (refatoração Fase 1 - ver docblock de detailedManifest.mjs
 * nesta mesma pasta pro racional completo de por que a duplicação manual
 * backend/frontend deixou de ser necessária). backend/src/services/
 * assignmentScoring.js agora é só um shim de uma linha que reexporta este
 * arquivo via `require()` síncrono de ESM (Node >= 22.12); o Vite importa
 * este arquivo direto, nativamente.
 *
 * Extracts a "requirements manifest" from a ScratchJr project's saved JSON
 * (scenes/characters/block-types used, plus lightweight computational-thinking
 * scores), and compares a student's manifest against a teacher's required one.
 *
 * The manifest shape is intentionally simple JSON so it can be stored as-is
 * (e.g. alongside a "missão"/assignment row) and re-diffed later without
 * re-parsing the original project files.
 *
 * Why "qualifying sprite/scene" filters exist:
 * ScratchJr projects routinely contain decorative sprites (background props,
 * unused character variants dragged onto the stage and never wired up) that
 * carry no code. Counting every sprite/page as "used" would over-credit a
 * project for assets present but not exercised. This mirrors the standard
 * static-analysis practice (as in Dr. Scratch / Moreno-León & Robles, "Dr.
 * Scratch: Automatic Analysis of Scratch Projects") of only crediting an
 * asset once it participates in actual behavior (has a non-empty script),
 * not merely because it exists in the project file.
 *
 * CT (computational thinking) scores below are adapted from the Dr. Scratch
 * rubric, but restricted to what ScratchJr's real block set supports: there
 * are no conditionals, variables, lists, custom blocks, or clones in
 * ScratchJr, so several Dr. Scratch dimensions/tiers (logic, data operators,
 * abstraction via custom blocks, etc.) simply don't apply here and are
 * either dropped or reinterpreted against the closest ScratchJr equivalent
 * (see each score's inline comment below for the exact rule used).
 *
 * Este módulo é 100% puro (sem I/O, sem Supabase, sem DOM/window) - roda
 * igual em Node (backend) e no navegador (frontend via Vite).
 */

/** Blocks that start a script (always tuple index 0 of a top-level script). */
import {canonicalCharacterMd5, canonicalizeCountMap} from './characterIdentity.mjs';

const TRIGGER_TYPES = new Set(['onflag', 'onmessage', 'onclick', 'ontouch', 'ontouchwho']);

/**
 * Editor UI artifacts, never real student-placed blocks. Must be excluded
 * entirely from every count (not counted, not present in byType).
 */
const CARET_TYPES = new Set(['caretstart', 'caretend', 'caretrepeat', 'caretcmd']);

/** Blocks whose presence signals "data representation" (see ctScores below). */
const DATA_REPRESENTATION_TYPES = new Set(['grow', 'shrink', 'setspeed', 'say']);

/** Blocks whose presence signals "synchronization" tier 2 (see ctScores below). */
const SYNC_TIER2_TYPES = new Set(['message', 'stopmine']);

/**
 * Achado em teste real (decisão explícita do usuário) - contar só QUANTOS
 * blocos de um tipo existem (byType) deixava uma missão "concluída" mesmo
 * com o valor errado (ex.: exigia "forward" com 16 passos, aluno colocava
 * "forward" com 1 passo - byType.forward já batia 1>=1, completed=true).
 * "say" é o ÚNICO bloco cujo argumento pode divergir do que o professor
 * usou (mesma regra já aplicada em detailedManifest.mjs#blockArgs - ver
 * aquele arquivo pro racional completo); todo bloco NUMERIC_ARG_TYPES exige
 * o valor exato, contado por valor (byTypeValue), não só por tipo.
 */
const NUMERIC_ARG_TYPES = new Set([
    'forward', 'back', 'up', 'down', 'left', 'right', 'hop',
    'wait', 'repeat', 'grow', 'shrink', 'setspeed',
]);

/**
 * Blocos cujo argumento é uma ESCOLHA de menu (string), não um número, mas
 * que mudam o que o bloco faz - hoje só o pegar/soltar ('grab', argumento
 * 'pegar' | 'soltar' | id do ator a pegar - contado como 'pegar', ver src/app/src/editor/engine/Grab.js). Contados por
 * valor em byTypeValue igual aos NUMERIC_ARG_TYPES: sem isso uma missão que
 * pede um pegar E um soltar ficava cumprida com dois "pegar".
 */
const CHOICE_ARG_TYPES = new Set(['grab']);

function emptyManifest () {
    return {
        // `present` (added alongside `used`, never replacing it - see docblock
        // above `presentCharacterMd5Set`/`presentSceneMd5Set` below) is every
        // scene/character md5 actually PLACED in the project, script or no
        // script - `used` stays scoped to "counts for CT scoring", `present`
        // is scoped to "exists here, professor put it there on purpose".
        scenes: {count: 0, used: [], present: []},
        characters: {count: 0, used: [], present: []},
        // byTypeValue: { [blockType]: { [valorExato]: quantas vezes } } - só
        // pra tipos em NUMERIC_ARG_TYPES; ver docblock daquele Set.
        blocks: {count: 0, byType: {}, byTypeValue: {}},
        ctScores: {
            parallelism: 0,
            flowControl: 0,
            synchronization: 0,
            userInteractivity: 0,
            abstraction: 0,
            dataRepresentation: 0,
        },
    };
}

/**
 * Texto PADRÃO do bloco `say` em cada idioma (BlockSpecs.js: chave
 * SAY_BLOCK_DEFAULT_ARGUMENT nas localizações) - o que o bloco mostra
 * quando o aluno acabou de arrastá-lo e AINDA NÃO escreveu nada. Um `say`
 * com esse texto não conta como "feito" (nem pra completar a missão, nem
 * pra resolver a dica): achado em teste real - o aluno arrastava o bloco
 * "olá" sem editar e recebia os parabéns. Comparação sem caixa/espaços.
 * Mesmo Set que detailedManifest.mjs usa.
 */
const DEFAULT_SAY_TEXTS = new Set(['hola', 'hallo', 'hi', 'bonjour', 'ciao', 'はい', 'hoi', 'olá', 'hej', 'สวัสดี', '嗨']);

function isDefaultSayText (arg) {
    return typeof arg === 'string' && DEFAULT_SAY_TEXTS.has(arg.trim().toLowerCase());
}

/**
 * Recursively walks one script (array of block tuples), tallying real block
 * instances into `agg` and flagging the CT-relevant features it contains.
 * Recurses into a `repeat` block's nested strip (tuple index 4), which is
 * the only block in this codebase's encoding that carries a nested array.
 * `forever` has no nested strip (it's a terminal marker block), so there is
 * nothing to recurse into for it - it is still tallied as a normal block.
 */
function walkScript (script, agg) {
    if (!Array.isArray(script)) return;

    for (const block of script) {
        if (!Array.isArray(block) || block.length === 0) continue;

        const blockType = block[0];
        if (CARET_TYPES.has(blockType)) continue; // editor artifact, ignore entirely
        // say com o texto padrão (aluno ainda não editou) = bloco ainda não feito.
        if (blockType === 'say' && isDefaultSayText(block[1])) continue;

        agg.blocks.count += 1;
        agg.blocks.byType[blockType] = (agg.blocks.byType[blockType] || 0) + 1;

        // Mesmo cuidado de detailedManifest.mjs#walkScriptForDetail - hasRealArg
        // como pré-condição (não só checar NaN), porque `Number(null) === 0`
        // em JS contaria um bloco sem argumento de verdade como valor 0.
        if (NUMERIC_ARG_TYPES.has(blockType)) {
            const arg = block[1];
            const hasRealArg = arg !== null && arg !== undefined && arg !== 'null' && arg !== '';
            const numArg = hasRealArg ? Number(arg) : NaN;
            if (!Number.isNaN(numArg)) {
                const byValue = agg.blocks.byTypeValue[blockType] || {};
                byValue[numArg] = (byValue[numArg] || 0) + 1;
                agg.blocks.byTypeValue[blockType] = byValue;
            }
        } else if (CHOICE_ARG_TYPES.has(blockType)) {
            const arg = block[1];
            if (typeof arg === 'string' && arg !== '' && arg !== 'null') {
                // grab: o menu agora guarda o id do ator a pegar ('Sacola
                // plástica 1') - o id muda entre o projeto do professor e o do
                // aluno, então todo valor que não é 'soltar' conta como 'pegar'.
                const key = (blockType === 'grab' && arg !== 'soltar') ? 'pegar' : arg;
                const byValue = agg.blocks.byTypeValue[blockType] || {};
                byValue[key] = (byValue[key] || 0) + 1;
                agg.blocks.byTypeValue[blockType] = byValue;
            }
        }

        if (blockType === 'repeat' || blockType === 'forever') agg.hasLoop = true;
        if (SYNC_TIER2_TYPES.has(blockType)) agg.hasSyncTier2 = true;
        if (blockType === 'wait') agg.hasWait = true;
        if (DATA_REPRESENTATION_TYPES.has(blockType)) agg.hasDataRepresentation = true;

        const nested = block[4];
        if (Array.isArray(nested)) {
            walkScript(nested, agg);
        }
    }
}

/**
 * Script "solto" = script não vazio cujo PRIMEIRO bloco não é um gatilho
 * (onflag/onclick/ontouch/onmessage). Decisão D1 do usuário: blocos soltos
 * nunca executam (nada dispara o script), então o sistema inteiro os IGNORA -
 * pontuação, requisitos e conclusão. Motivos: (1) um aluno não deve ganhar
 * crédito por blocos que nunca rodam (arrastar blocos soltos pra "cumprir"
 * a missão); (2) o professor não deve ter blocos soltos esquecidos no projeto
 * de referência virando requisito; (3) consistência com o sistema de dicas
 * (detailedManifest/HintEngine), que também ignora esses scripts. Por
 * consequência um sprite que só tem blocos soltos NÃO tem script real (não
 * qualifica personagem nem cena), e totalScriptCount/hasLoop/etc. também não
 * os enxergam. O sprite/cena continuam em `present` (existem fisicamente).
 */
function isLooseScript (script) {
    // O "primeiro bloco" ignora marcadores de caret do editor (ex.: caretstart
    // vem ANTES do onflag em projetos reais - ver teste de caret).
    const first = script.find((blk) => !(Array.isArray(blk) && CARET_TYPES.has(blk[0])));
    return !(Array.isArray(first) && TRIGGER_TYPES.has(first[0]));
}

/**
 * Takes the PARSED project JSON object (already JSON.parse()'d by the
 * caller) and returns the requirements manifest described in the module
 * header. Never throws - malformed/missing input yields a zeroed-out
 * manifest of the same shape.
 *
 * Scripts soltos (sem gatilho no início) são ignorados em todos os agregados
 * - ver isLooseScript. `options.includeLooseScripts: true` restaura o
 * comportamento LEGADO (conta soltos) e existe SÓ para o relatório de impacto
 * backend/scripts/requirementsImpact.js comparar antigo x novo; nenhum código
 * de produção deve passá-lo.
 */
export function computeProjectManifest (projectJson, options) {
    const includeLooseScripts = !!(options && options.includeLooseScripts);
    const manifest = emptyManifest();

    if (!projectJson || typeof projectJson !== 'object' || !Array.isArray(projectJson.pages)) {
        return manifest;
    }

    const characterMd5Set = new Set();
    // Achado em teste real - "vovô adicionado à missão não aparecia pro
    // aluno escolher": GalleryRestriction.js/AssignmentBadge.js consultavam
    // characters.used (e scenes.used) pra restringir a galeria do aluno ao
    // que o professor usou - mas esses dois campos SÓ contam um
    // personagem/cena "qualifying" (ver docblock do topo do arquivo: precisa
    // de pelo menos um script não-vazio, decisão deliberada pra CT scoring
    // não supercreditar assets decorativos). Um personagem que o professor
    // arrastou pra cena mas ainda não deu script (ex.: vai scriptar depois,
    // ou é só cenário mesmo) nunca entrava em characters.used - e como a
    // galeria do aluno é filtrada por ESSE mesmo campo, o personagem sumia
    // da lista de opções por completo, não só da contagem de progresso.
    // presentCharacterMd5Set/presentSceneMd5Set (abaixo) tallying TODO
    // personagem/cena que existe fisicamente no projeto do professor,
    // scriptado ou não - vira manifest.characters.present/scenes.present,
    // um campo NOVO e SEPARADO de used/count (scoring intocado) que a
    // galeria passa a preferir (ver AssignmentBadge.galleryRestriction).
    const presentCharacterMd5Set = new Set();
    const presentSceneMd5Set = new Set();
    // presentCharacterCounts/pageCount: QUANTAS vezes cada personagem (md5) e
    // quantas cenas o professor usou - alimentam o limite de quantidade da
    // missão (characters.presentCounts / scenes.pageCount, ver
    // AssignmentBadge.galleryRestriction): 1 jarra no exemplo = o aluno só
    // pode ter 1, 2 = pode ter 2. Conta TODA página e TODO sprite, scriptado ou não.
    const presentCharacterCounts = {};
    // Mesma contagem, mas POR CENA, na ordem das páginas (índice = posição da
    // cena no projeto): presentCountsByScene[i][md5]. Permite limitar "quantas
    // vezes o personagem X nesta cena" e não só no projeto inteiro.
    const presentCountsByScene = [];
    let pageCount = 0;

    // Cross-project tallies feeding the ctScores rules below.
    let onmessageTriggerCount = 0;
    let onclickOrTouchTriggerCount = 0;
    let onflagTriggerCount = 0;
    let hasInteractiveTrigger = false; // any top-level script starts onclick/ontouch
    let hasOnflagTrigger = false; // any top-level script starts onflag
    let hasNonTriggerContent = false; // any script has real content beyond just its trigger
    let hasLoop = false; // any script contains repeat/forever, anywhere
    let hasSyncTier2 = false; // any script contains message/stopmine, anywhere
    let hasWait = false; // any script contains wait, anywhere
    let hasDataRepresentation = false; // any script contains grow/shrink/setspeed/say, anywhere
    let totalScriptCount = 0; // non-empty scripts across the whole project

    for (const pageId of projectJson.pages) {
        const page = projectJson[pageId];
        if (!page || typeof page !== 'object') continue;
        pageCount += 1;
        const sceneCounts = {};
        presentCountsByScene.push(sceneCounts);

        const spriteIds = Array.isArray(page.sprites) ? page.sprites : [];
        let pageQualifies = false;

        for (const spriteId of spriteIds) {
            const sprite = page[spriteId];
            if (!sprite || typeof sprite !== 'object') continue;

            const scripts = Array.isArray(sprite.scripts) ? sprite.scripts : [];
            const isCharacter = sprite.type === 'sprite';

            // Present regardless of script - ver docblock de presentCharacterMd5Set acima.
            // Identidade do personagem (shared/characterIdentity.mjs): os visuais do
            // mesmo personagem contam como um só, qualquer que seja o md5 salvo.
            const characterKey = isCharacter && sprite.md5 ? canonicalCharacterMd5(sprite.md5, sprite.costumes) : null;
            if (characterKey) {
                presentCharacterMd5Set.add(characterKey);
                presentCharacterCounts[characterKey] = (presentCharacterCounts[characterKey] || 0) + 1;
                sceneCounts[characterKey] = (sceneCounts[characterKey] || 0) + 1;
            }

            let spriteHasRealScript = false;

            for (const script of scripts) {
                if (!Array.isArray(script) || script.length === 0) continue; // empty script: no code
                if (!includeLooseScripts && isLooseScript(script)) continue; // D1: nunca executa

                spriteHasRealScript = true;
                totalScriptCount += 1;

                // (script[0] pode ser um caret; o gatilho real é o 1º não-caret.)
                const triggerTuple = script.find((blk) => !(Array.isArray(blk) && CARET_TYPES.has(blk[0])));
                const triggerType = Array.isArray(triggerTuple) ? triggerTuple[0] : undefined;

                if (triggerType === 'onmessage') onmessageTriggerCount += 1;
                else if (triggerType === 'onclick' || triggerType === 'ontouch' || triggerType === 'ontouchwho') onclickOrTouchTriggerCount += 1;
                else if (triggerType === 'onflag') onflagTriggerCount += 1;

                if (triggerType === 'onclick' || triggerType === 'ontouch' || triggerType === 'ontouchwho') hasInteractiveTrigger = true;
                if (triggerType === 'onflag') hasOnflagTrigger = true;
                if (script.length > 1) hasNonTriggerContent = true;

                const agg = {
                    blocks: manifest.blocks,
                    hasLoop: false,
                    hasSyncTier2: false,
                    hasWait: false,
                    hasDataRepresentation: false,
                };
                walkScript(script, agg);
                if (agg.hasLoop) hasLoop = true;
                if (agg.hasSyncTier2) hasSyncTier2 = true;
                if (agg.hasWait) hasWait = true;
                if (agg.hasDataRepresentation) hasDataRepresentation = true;
            }

            if (isCharacter && spriteHasRealScript) {
                manifest.characters.count += 1;
                if (characterKey) characterMd5Set.add(characterKey);
                pageQualifies = true;
            }
        }

        // Present regardless of pageQualifies - ver docblock de presentSceneMd5Set acima.
        if (page.md5) presentSceneMd5Set.add(page.md5);

        if (pageQualifies) {
            manifest.scenes.count += 1;
            if (page.md5) manifest.scenes.used.push(page.md5);
        }
    }

    manifest.characters.used = Array.from(characterMd5Set);
    manifest.characters.present = Array.from(presentCharacterMd5Set);
    manifest.scenes.present = Array.from(presentSceneMd5Set);
    manifest.characters.presentCounts = presentCharacterCounts;
    manifest.characters.presentCountsByScene = presentCountsByScene;
    manifest.scenes.pageCount = pageCount;

    // parallelism (0-3): most-parallel trigger style wins, by count of scripts using it.
    if (onmessageTriggerCount >= 2) manifest.ctScores.parallelism = 3;
    else if (onclickOrTouchTriggerCount >= 2) manifest.ctScores.parallelism = 2;
    else if (onflagTriggerCount >= 2) manifest.ctScores.parallelism = 1;
    else manifest.ctScores.parallelism = 0;

    // flowControl (0-2): a loop beats mere sequencing beats nothing but a trigger.
    if (hasLoop) manifest.ctScores.flowControl = 2;
    else if (hasNonTriggerContent) manifest.ctScores.flowControl = 1;
    else manifest.ctScores.flowControl = 0;

    // synchronization (0-2): message-passing/stop beats a plain wait beats nothing.
    if (hasSyncTier2) manifest.ctScores.synchronization = 2;
    else if (hasWait) manifest.ctScores.synchronization = 1;
    else manifest.ctScores.synchronization = 0;

    // userInteractivity (0-2): touch/click trigger beats flag-only beats nothing.
    if (hasInteractiveTrigger) manifest.ctScores.userInteractivity = 2;
    else if (hasOnflagTrigger) manifest.ctScores.userInteractivity = 1;
    else manifest.ctScores.userInteractivity = 0;

    // abstraction (0-1): more than one working character AND more than one script
    // total is the closest ScratchJr proxy for "decomposed into reusable parts"
    // (ScratchJr has no custom blocks to decompose into).
    manifest.ctScores.abstraction = manifest.characters.count > 1 && totalScriptCount > 1 ? 1 : 0;

    // dataRepresentation (0-1): any block that mutates/displays sprite state.
    manifest.ctScores.dataRepresentation = hasDataRepresentation ? 1 : 0;

    return manifest;
}

/**
 * Compares a required manifest (from the teacher's example project) against
 * an actual manifest (from a student's project), both in the
 * computeProjectManifest() shape, and returns a per-dimension met/unmet
 * breakdown.
 */
export function compareManifests (required, actual) {
    const req = required && typeof required === 'object' ? required : emptyManifest();
    const act = actual && typeof actual === 'object' ? actual : emptyManifest();

    const reqScenes = req.scenes || {count: 0, used: []};
    const actScenes = act.scenes || {count: 0, used: []};
    const scenesMet =
        actScenes.count >= reqScenes.count &&
        (reqScenes.used || []).every((md5) => (actScenes.used || []).includes(md5));

    const reqCharacters = req.characters || {count: 0, used: []};
    const actCharacters = act.characters || {count: 0, used: []};
    // Compara pela IDENTIDADE do personagem (qualquer visual dele vale): os
    // requisitos de missões antigas guardam o md5 cru de um visual, e o aluno
    // pode estar com outro (ver shared/characterIdentity.mjs).
    const actCharacterKeys = new Set((actCharacters.used || []).map((md5) => canonicalCharacterMd5(md5)));
    const charactersMet =
        actCharacters.count >= reqCharacters.count &&
        (reqCharacters.used || []).every((md5) => actCharacterKeys.has(canonicalCharacterMd5(md5)));

    const reqBlocks = req.blocks || {count: 0, byType: {}};
    const actBlocks = act.blocks || {count: 0, byType: {}};
    const reqByType = reqBlocks.byType || {};
    const actByType = actBlocks.byType || {};
    const reqByTypeValue = reqBlocks.byTypeValue || {};
    const actByTypeValue = actBlocks.byTypeValue || {};

    const byType = {};
    let blocksMet = true;
    for (const type of Object.keys(reqByType)) {
        const requiredCount = reqByType[type];
        const actualCount = actByType[type] || 0;
        let met = actualCount >= requiredCount;

        // Achado em teste real - contar só a QUANTIDADE de um tipo deixava
        // "forward: 1 exigido, 1 encontrado" bater mesmo com o valor errado
        // (ex.: exigia 16 passos, aluno usou 1). requirements antigos (de
        // antes desta mudança) não têm byTypeValue pra este tipo - reqByValue
        // fica undefined e a checagem extra é pulada, preservando o
        // comportamento anterior até o professor reautorar a missão.
        const reqByValue = reqByTypeValue[type];
        if (reqByValue) {
            const actByValue = actByTypeValue[type] || {};
            for (const value of Object.keys(reqByValue)) {
                if ((actByValue[value] || 0) < reqByValue[value]) {
                    met = false;
                    break;
                }
            }
        }

        byType[type] = {required: requiredCount, actual: actualCount, met};
        if (!met) blocksMet = false;
    }

    const ctScores = {};
    const reqCt = req.ctScores || {};
    const actCt = act.ctScores || {};
    const dimensions = [
        'parallelism',
        'flowControl',
        'synchronization',
        'userInteractivity',
        'abstraction',
        'dataRepresentation',
    ];
    for (const dimension of dimensions) {
        const requiredValue = reqCt[dimension] || 0;
        const actualValue = actCt[dimension] || 0;
        ctScores[dimension] = {
            required: requiredValue,
            actual: actualValue,
            met: actualValue >= requiredValue,
        };
    }

    return {
        scenes: {required: reqScenes.count, actual: actScenes.count, met: scenesMet},
        characters: {required: reqCharacters.count, actual: actCharacters.count, met: charactersMet},
        blocks: {
            required: reqBlocks.count || 0,
            actual: actBlocks.count || 0,
            met: blocksMet,
            byType,
        },
        ctScores,
        // Atalho pra quem consome a resposta (HelloYotta via assignment-score,
        // AssignmentBadge.js pro modal de conclusão) não precisar reimplementar
        // "os 3 grupos bateram" - ctScores fica de fora de propósito (são notas
        // de qualidade, não requisitos de conclusão da missão em si).
        completed: scenesMet && charactersMet && blocksMet,
    };
}
