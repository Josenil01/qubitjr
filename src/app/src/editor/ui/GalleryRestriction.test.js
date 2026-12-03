import {describe, it, expect} from 'vitest';
import {isCharacterAtLimit, allCharactersAtLimit, getGalleryRestriction, registerGalleryRestrictionProvider}
    from './GalleryRestriction.js';

// Regressão: o commit 7b9cee6 usou canonicalCharacterMd5 aqui sem importá-la
// (ReferenceError em allCharactersAtLimit). O build não pega isso, só rodar.

// HY-SaciPerere1/2 são visuais do mesmo personagem (ver characterIdentity.test.js).
function restriction (extra = {}) {
    return {
        characterMd5s: new Set(['HY-SaciPerere1.svg', 'HY-Allan.svg']),
        characterMaxCounts: {'HY-SaciPerere1.svg': 1, 'HY-Allan.svg': 2},
        characterCounts: {},
        characterLimitScope: 'project',
        ...extra,
    };
}

describe('isCharacterAtLimit', () => {
    it('sem restrição ou sem limites nunca trava', () => {
        expect(isCharacterAtLimit(null, 'HY-Allan.svg')).toBe(false);
        expect(isCharacterAtLimit({}, 'HY-Allan.svg')).toBe(false);
    });

    it('trava quando a contagem alcança o limite', () => {
        expect(isCharacterAtLimit(restriction({characterCounts: {'HY-Allan.svg': 1}}), 'HY-Allan.svg')).toBe(false);
        expect(isCharacterAtLimit(restriction({characterCounts: {'HY-Allan.svg': 2}}), 'HY-Allan.svg')).toBe(true);
    });

    it('compara por identidade: outro visual do mesmo personagem conta', () => {
        const r = restriction({characterCounts: {'HY-SaciPerere1.svg': 1}});
        expect(isCharacterAtLimit(r, 'HY-SaciPerere2.svg')).toBe(true);
    });

    it('personagem fora da tabela: livre no projeto, limite 0 no escopo de cena', () => {
        expect(isCharacterAtLimit(restriction(), 'HY-Outro.svg')).toBe(false);
        expect(isCharacterAtLimit(restriction({characterLimitScope: 'scene'}), 'HY-Outro.svg')).toBe(true);
    });
});

describe('allCharactersAtLimit', () => {
    const catalog = ['HY-SaciPerere1.svg', 'HY-SaciPerere2.svg', 'HY-Allan.svg', 'HY-Ruby.svg'];

    it('false sem restrição ou sem limites', () => {
        expect(allCharactersAtLimit(null, catalog)).toBe(false);
        expect(allCharactersAtLimit({characterMd5s: new Set()}, catalog)).toBe(false);
    });

    it('false enquanto sobrar algum personagem da missão', () => {
        const r = restriction({characterCounts: {'HY-SaciPerere1.svg': 1}});
        expect(allCharactersAtLimit(r, catalog)).toBe(false);
    });

    it('true quando todos os da missão (e só eles) estão no limite', () => {
        const r = restriction({characterCounts: {'HY-SaciPerere1.svg': 1, 'HY-Allan.svg': 2}});
        expect(allCharactersAtLimit(r, catalog)).toBe(true);
    });

    it('false se nenhum md5 da missão existe no catálogo (nunca travar sem opção)', () => {
        expect(allCharactersAtLimit(restriction(), ['HY-Ruby.svg'])).toBe(false);
    });
});

describe('getGalleryRestriction', () => {
    it('devolve o que o provider registrado devolve', () => {
        const r = restriction();
        registerGalleryRestrictionProvider(() => r);
        expect(getGalleryRestriction()).toBe(r);
        registerGalleryRestrictionProvider(null);
        expect(getGalleryRestriction()).toBeNull();
    });
});
