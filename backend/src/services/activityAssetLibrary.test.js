const { loadLibrary } = require('./activityAssetLibrary');
const media = require('../../../src/app/public/media.json');

describe('activityAssetLibrary - personagens legados', () => {
    const lib = loadLibrary();

    it('não oferece à IA os personagens marcados legacy (ex.: Whale.svg)', () => {
        const legacy = media.sprites.filter((s) => s.legacy === true).map((s) => s.md5);
        expect(legacy).toContain('Whale.svg');
        for (const md5 of legacy) expect(lib.characterMd5s.has(md5)).toBe(false);
    });

    it('mantém o gêmeo chibi e os personagens HY-', () => {
        expect(lib.characterMd5s.has('HY-Baleia.svg')).toBe(true);
        expect(lib.characterMd5s.has('HY-Sol.svg')).toBe(true);
    });
});
