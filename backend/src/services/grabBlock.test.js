'use strict';

/**
 * grabBlock.test.js - bloco pegar/soltar ('grab', argumento 'pegar' |
 * 'soltar', ver src/app/src/editor/engine/Grab.js) nos pipelines de missão:
 * contagem por valor (assignmentScoring), sequência/transcript das dicas
 * (detailedManifest + hintsGeneration) e a regra do prompt ("Encaixe pegar.").
 * LLM mockada (mesmo mock de `openai` de hintsExpected.test.js).
 */

const mockCreate = jest.fn();
jest.mock('openai', () => jest.fn().mockImplementation(() => ({
    chat: { completions: { create: mockCreate } },
})));

const { computeProjectManifest, compareManifests } = require('./assignmentScoring');
const { computeDetailedManifest } = require('./detailedManifest');
const { generateHints, buildTranscript } = require('./hintsGeneration');
const fx = require('../../../shared/testing/projectFixtures.mjs');

const SCENE = 'Woods.svg';
const BOY = 'HY-Cris.svg';

function project(scripts) {
    return fx.project([{ md5: SCENE, sprites: [{ md5: BOY, name: 'Cris', scripts }] }]);
}

describe('bloco grab (pegar/soltar) nas missões', () => {
    const teacher = project([[fx.onflag(), fx.b('forward', 2), fx.b('grab', 'pegar'), fx.b('forward', 3), fx.b('grab', 'soltar')]]);

    it('manifesto conta o grab por tipo e por valor (pegar/soltar)', () => {
        const m = computeProjectManifest(teacher);
        expect(m.blocks.byType.grab).toBe(2);
        expect(m.blocks.byTypeValue.grab).toEqual({ pegar: 1, soltar: 1 });
    });

    it('dois "pegar" não cumprem uma missão que pede pegar E soltar', () => {
        const req = computeProjectManifest(teacher);
        const wrong = computeProjectManifest(project([[fx.onflag(), fx.b('forward', 2), fx.b('grab', 'pegar'), fx.b('forward', 3), fx.b('grab', 'pegar')]]));
        expect(compareManifests(req, wrong).blocks.byType.grab.met).toBe(false);
        const right = computeProjectManifest(project([[fx.onflag(), fx.b('forward', 2), fx.b('grab', 'pegar'), fx.b('forward', 3), fx.b('grab', 'soltar')]]));
        expect(compareManifests(req, right).blocks.byType.grab.met).toBe(true);
    });

    it('grab sem valor ("null") conta como tipo mas não como valor', () => {
        const m = computeProjectManifest(project([[fx.onflag(), fx.b('grab', 'null')]]));
        expect(m.blocks.byType.grab).toBe(1);
        expect(m.blocks.byTypeValue.grab).toBeUndefined();
    });

    it('sequência e transcript mostram grab[pegar] / grab[soltar]', () => {
        const manifest = computeDetailedManifest(teacher);
        const character = manifest.scenes[0].characters[0];
        expect(character.blockSequence).toEqual(['onflag', 'forward[2]', 'grab[pegar]', 'forward[3]', 'grab[soltar]']);
        const transcript = buildTranscript(manifest, teacher);
        expect(transcript).toContain('S1 (onflag): #1 forward[2] #2 grab[pegar] #3 forward[3] #4 grab[soltar]');
    });

    it('o prompt ensina a dica curtinha "Encaixe pegar." / "Encaixe soltar."', async () => {
        process.env.DEEPSEEK_API_KEY = 'fake-test-key';
        mockCreate.mockReset();
        mockCreate.mockResolvedValue({ choices: [{ message: { content: JSON.stringify({ hints: [] }) } }] });
        await generateHints(teacher);
        const call = mockCreate.mock.calls[0][0];
        expect(call.messages[0].content).toContain('"Encaixe pegar." ou "Encaixe soltar."');
        expect(call.messages[1].content).toContain('grab[pegar]');
    });

    it('ator escolhido no menu conta como pegar (o id muda entre projetos)', () => {
        const m = computeProjectManifest(project([[fx.onflag(), fx.b('grab', 'Sacola plástica 1'), fx.b('grab', 'soltar')]]));
        expect(m.blocks.byTypeValue.grab).toEqual({ pegar: 1, soltar: 1 });
        const req = computeProjectManifest(project([[fx.onflag(), fx.b('grab', 'Sacola plástica 2'), fx.b('grab', 'soltar')]]));
        expect(compareManifests(req, m).blocks.byType.grab.met).toBe(true);
    });

    it('SOLTAR próprio (drop) e colisão com (ontouchwho) entram no manifesto', () => {
        const m = computeProjectManifest(project([[fx.b('ontouchwho', 'Sacola plástica 1'), fx.b('grab', 'Sacola plástica 1'), fx.b('drop', 'null')]]));
        expect(m.blocks.byType.drop).toBe(1);
        expect(m.blocks.byType.ontouchwho).toBe(1);
        expect(m.blocks.byTypeValue.grab).toEqual({ pegar: 1 });
    });
});
