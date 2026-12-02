import {describe, it, expect} from 'vitest';
import {canonicalCharacterMd5, sameCharacterMd5, canonicalizeCountMap} from '../../../../../shared/characterIdentity.mjs';
import {computeProjectManifest, compareManifests} from '../../../../../shared/assignmentScoring.mjs';
import {computeDetailedManifest, buildStagePlacements} from '../../../../../shared/detailedManifest.mjs';
import {findSceneAndCharacter} from './HintEngine.js';
import {matchStagePlacements} from './StagePlacementGhost.js';

// Projeto mínimo: 1 cena, 1 personagem com script, no visual `md5`.
function project (md5, extra = {}) {
    return {
        pages: ['p1'],
        p1: {
            md5: 'bg.svg',
            sprites: ['s1'],
            s1: {type: 'sprite', md5, name: 'Saci', scripts: [[['onflag', 'null'], ['forward', 2]]],
                homex: 100, homey: 100, homescale: 1, ...extra},
        },
    };
}

describe('identidade de personagem (visuais do mesmo personagem)', () => {
    it('canoniza todos os visuais do mesmo personagem para o mesmo md5', () => {
        expect(canonicalCharacterMd5('HY-SaciPerere2.svg')).toBe('HY-SaciPerere1.svg');
        expect(canonicalCharacterMd5('HY-SaciPerere1.svg')).toBe('HY-SaciPerere1.svg');
        expect(canonicalCharacterMd5('HY-Morcego.svg')).toBe('HY-Dracula.svg');
        expect(sameCharacterMd5('HY-SaciPerere1.svg', 'HY-SaciPerere2.svg')).toBe(true);
    });

    it('personagem sem variantes (ou desenhado) continua sendo ele mesmo', () => {
        expect(canonicalCharacterMd5('HY-Allan.svg')).toBe('HY-Allan.svg');
        expect(canonicalCharacterMd5('abc123.svg', [])).toBe('abc123.svg');
        expect(sameCharacterMd5('HY-Allan.svg', 'HY-Ruby.svg')).toBe(false);
        expect(canonicalCharacterMd5(undefined)).toBeUndefined();
    });

    it('usa a lista de visuais gravada no próprio sprite quando existe', () => {
        expect(canonicalCharacterMd5('b.svg', ['b.svg', 'a.svg'])).toBe('a.svg');
    });

    it('soma as contagens dos visuais do mesmo personagem', () => {
        expect(canonicalizeCountMap({'HY-SaciPerere1.svg': 1, 'HY-SaciPerere2.svg': 1, 'x.svg': 2}))
            .toEqual({'HY-SaciPerere1.svg': 2, 'x.svg': 2});
    });
});

describe('progresso da missão com outro visual do personagem', () => {
    const teacher = computeProjectManifest(project('HY-SaciPerere2.svg'));

    it('aluno com o OUTRO visual do mesmo personagem cumpre o requisito', () => {
        const student = computeProjectManifest(project('HY-SaciPerere1.svg'));
        expect(compareManifests(teacher, student).characters.met).toBe(true);
    });

    it('requisito antigo gravado com md5 cru também casa', () => {
        const legacyRequired = {characters: {count: 1, used: ['HY-SaciPerere2.svg']}};
        const student = computeProjectManifest(project('HY-SaciPerere1.svg'));
        expect(compareManifests(legacyRequired, student).characters.met).toBe(true);
    });

    it('personagem DIFERENTE continua sem cumprir', () => {
        const other = computeProjectManifest(project('HY-Allan.svg'));
        expect(compareManifests(teacher, other).characters.met).toBe(false);
    });

    it('manifestos do mesmo personagem em visuais diferentes são idênticos', () => {
        expect(computeProjectManifest(project('HY-SaciPerere1.svg')).characters)
            .toEqual(computeProjectManifest(project('HY-SaciPerere2.svg')).characters);
    });
});

describe('dicas e sombra com outro visual do personagem', () => {
    it('findSceneAndCharacter acha o personagem pelo outro visual (when antigo, md5 cru)', () => {
        const detailed = computeDetailedManifest(project('HY-SaciPerere1.svg'));
        const found = findSceneAndCharacter(detailed.scenes, 'bg.svg', 'HY-SaciPerere2.svg', 1, 1);
        expect(found.character).not.toBeNull();
    });

    it('a sombra casa com o sprite do aluno mesmo em outro visual', () => {
        const placements = buildStagePlacements(project('HY-SaciPerere2.svg'))[0];
        expect(placements).toHaveLength(1);
        const studentSprite = {type: 'sprite', md5: 'HY-SaciPerere1.svg'};
        const pairs = matchStagePlacements([studentSprite], placements);
        expect(pairs).toHaveLength(1);
        expect(pairs[0].sprite).toBe(studentSprite);
    });

    it('personagem diferente não casa com a sombra', () => {
        const placements = buildStagePlacements(project('HY-SaciPerere2.svg'))[0];
        expect(matchStagePlacements([{type: 'sprite', md5: 'HY-Allan.svg'}], placements)).toHaveLength(0);
    });
});
