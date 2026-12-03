'use strict';

/**
 * activityAssetLibrary.js
 *
 * Lista de personagens/cenários que a geração de atividade por tema (ver
 * activityGeneration.js) pode usar. Fonte: as chaves BACKGROUND_ e CHARACTER_
 * de src/app/localizations/pt.json - mesmo arquivo que hintsGeneration.js já
 * lê pra rotular fundos pro aluno (ver loadBackgroundDisplayNames lá) e a
 * mesma fonte que o editor real usa pra popular a Library.js. Deliberadamente
 * NÃO varremos src/app/svglibrary/pnglibrary/media.json diretamente - ver
 * memória do projeto sobre as armadilhas de duplicação/pareamento desses
 * arquivos; toda entrada com um rótulo em pt.json já é, por construção, um
 * asset real e selecionável no editor.
 *
 * Isolado de hintsGeneration.js de propósito (nenhuma duplicação de código
 * compartilhada, só o mesmo padrão de leitura) - aquele arquivo só precisa de
 * fundos; este precisa de fundos E personagens, com a lista completa (não só
 * os md5 usados por um projeto específico).
 */

const fs = require('fs');
const path = require('path');

// backend/src/services/ -> raiz do repo -> src/app/localizations/pt.json.
const PT_LOCALIZATION_PATH = path.join(__dirname, '../../../src/app/localizations/pt.json');
// Só pra ler o "scale" de cada personagem (ver getCharacterScale) - a LISTA de
// personagens continua vindo de pt.json, ver docblock acima.
// Lê de src/app/public/ (não src/app/) porque é essa a cópia que o Vite
// (copyPublicDir) de fato embarca em dist/ e serve ao navegador - a cópia da
// raiz existia só por histórico e já causou divergência silenciosa entre o
// que o jogador via e o que o backend lia (ver memória do projeto).
const MEDIA_JSON_PATH = path.join(__dirname, '../../../src/app/public/media.json');

// Mesmo default de Library.js (`!data.scale ? 0.5 : data.scale`) pra
// personagem sem "scale" no media.json ou se o arquivo não puder ser lido.
const DEFAULT_CHARACTER_SCALE = 0.5;

let _scaleByMd5 = null;

let _library = null;

/**
 * md5 dos personagens marcados `"legacy": true` em media.json - os originais
 * do ScratchJr que a galeria livre já esconde (Library.js#currentSprites).
 * Vários têm um gêmeo HY- (chibi) com o MESMO rótulo em pt.json (ex.:
 * Whale.svg e HY-Baleia.svg, ambos "Baleia"), e a IA podia escolher o antigo:
 * o aluno via a baleia chibi na dica/galeria e a baleia original no palco e
 * na área de programação. Falha de leitura = nenhum legado excluído (mesmo
 * comportamento de antes).
 */
function loadLegacyMd5s() {
    const legacy = new Set();
    try {
        const media = JSON.parse(fs.readFileSync(MEDIA_JSON_PATH, 'utf8'));
        for (const spr of Array.isArray(media.sprites) ? media.sprites : []) {
            if (spr.md5 && spr.legacy === true) legacy.add(spr.md5);
        }
    } catch (err) {
        console.warn('[activityAssetLibrary] Falha ao ler legados de', MEDIA_JSON_PATH, '- nenhum personagem será excluído:', err.message);
    }
    return legacy;
}

function loadLibrary() {
    if (_library) return _library;

    const backgrounds = [];
    const characters = [];
    const legacyMd5s = loadLegacyMd5s();

    try {
        const raw = fs.readFileSync(PT_LOCALIZATION_PATH, 'utf8');
        const strings = JSON.parse(raw);
        for (const key of Object.keys(strings)) {
            if (key.startsWith('BACKGROUND_')) {
                backgrounds.push({ md5: key.slice('BACKGROUND_'.length), displayName: strings[key] });
            } else if (key.startsWith('CHARACTER_')) {
                if (legacyMd5s.has(key.slice('CHARACTER_'.length))) continue;
                characters.push({ md5: key.slice('CHARACTER_'.length), displayName: strings[key] });
            }
        }
    } catch (err) {
        console.warn('[activityAssetLibrary] Falha ao carregar', PT_LOCALIZATION_PATH, '- biblioteca de assets ficará vazia:', err.message);
    }

    _library = {
        backgrounds,
        characters,
        backgroundMd5s: new Set(backgrounds.map((b) => b.md5)),
        characterMd5s: new Set(characters.map((c) => c.md5)),
    };
    return _library;
}

/**
 * Escala inicial de um personagem, lida do campo "scale" do media.json - a
 * mesma que o editor usa ao adicioná-lo pela galeria (Library.js), pra
 * personagens gerados por IA nascerem no mesmo tamanho dos escolhidos à mão.
 */
function getCharacterScale(md5) {
    if (!_scaleByMd5) {
        _scaleByMd5 = new Map();
        try {
            const media = JSON.parse(fs.readFileSync(MEDIA_JSON_PATH, 'utf8'));
            for (const spr of Array.isArray(media.sprites) ? media.sprites : []) {
                const scale = Number(spr.scale);
                if (spr.md5 && scale > 0) _scaleByMd5.set(spr.md5, scale);
            }
        } catch (err) {
            console.warn('[activityAssetLibrary] Falha ao carregar', MEDIA_JSON_PATH, '- escalas usarão o default', DEFAULT_CHARACTER_SCALE + ':', err.message);
        }
    }
    return _scaleByMd5.get(md5) || DEFAULT_CHARACTER_SCALE;
}

module.exports = { loadLibrary, getCharacterScale };
