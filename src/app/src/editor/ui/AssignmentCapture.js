import ScratchJr from '../ScratchJr.js';
import Project from './Project.js';
import {CAPTURE_RENDERER_VERSION, captureActor, captureScripts, waitForScene} from './CaptureRenderer.js';

export async function saveAssignmentCaptures(assignmentId, hints, request, progress, options = {}) {
    var stage = ScratchJr.stage;
    if (!stage || !stage.pages.length) throw new Error('Projeto sem cenas.');
    if (options.saveProject !== false) {
        ScratchJr.stopStrips();
        await new Promise((resolve, reject) => {
            var timer = setTimeout(() => reject(new Error('Tempo esgotado ao salvar o projeto.')), 60000);
            ScratchJr.saveProject(null, () => { clearTimeout(timer); resolve(); }, true);
        });
    } else if (ScratchJr.runtime && !ScratchJr.runtime.inactive()) {
        throw new Error('Pare a animação antes de gerar as imagens.');
    }
    var snapshot = Project.getProject(stage.pages[0].id);
    var snapshotText = JSON.stringify(snapshot);
    // Modo "admin edita missão existente": o editor usa o sentinela
    // 'assignment-edit:<id>' como currentProject (ver entry/editor.js); o id
    // real do projeto, que o servidor exige em POST /captures, vem do
    // /captures/status e é repassado em options.projectId.
    var editorProject = ScratchJr.currentProject;
    var projectId = options.projectId || editorProject;
    if (/^assignment-edit:/.test(String(projectId))) {
        var statusResponse = await request('/assignments/' + encodeURIComponent(assignmentId) + '/captures/status');
        if (!statusResponse.ok) throw new Error('Não foi possível consultar o projeto da missão.');
        projectId = String((await statusResponse.json()).projectId);
    }
    var base = '/assignments/' + encodeURIComponent(assignmentId) + '/captures';
    async function api(path, options) {
        var response = await request(path, options);
        var result = await response.json();
        if (!response.ok) {
            var failure = new Error(result.error || 'Falha ao salvar as imagens.');
            failure.status = response.status;
            throw failure;
        }
        return result;
    }
    var result = await api(base, {method: 'POST', body: JSON.stringify({projectId, snapshot, hints, rendererVersion: CAPTURE_RENDERER_VERSION, onlyIfMissing: options.onlyIfMissing === true})});
    var capture = result.capture;
    if (result.skipped) return capture.id;
    var index = 0;
    for (var item of capture.expected) {
        var nowText = JSON.stringify(Project.getProject(stage.pages[0].id));
        if (String(ScratchJr.currentProject) !== String(editorProject) || nowText !== snapshotText) {
            var at = 0;
            while (at < nowText.length && nowText[at] === snapshotText[at]) at++;
            console.warn('[AssignmentCapture] projeto mudou em ' + item.key + ' pos ' + at + ': ' +
                snapshotText.slice(Math.max(0, at - 60), at + 80) + ' => ' + nowText.slice(Math.max(0, at - 60), at + 80) +
                ' | currentProject ' + editorProject + ' -> ' + ScratchJr.currentProject);
            throw new Error('O projeto mudou durante a captura. Tente novamente.');
        }
        progress('Gerando imagem ' + (index + 1) + ' de ' + capture.expected.length + '...');
        var page = stage.pages.find(entry => entry.id === item.scene_id);
        if (!page) throw new Error('Cena não encontrada.');
        var data;
        if (item.kind === 'scene') {
            await waitForScene(page);
            data = await new Promise((resolve, reject) => {
                var timer = setTimeout(() => reject(new Error('Tempo esgotado ao capturar a cena.')), 30000);
                Project.getThumbnailPNG(page, 960, 720, image => { clearTimeout(timer); resolve(image); }, true);
            });
        } else {
            var element = document.getElementById(item.actor_id);
            if (!element || !element.owner) throw new Error('Ator não encontrado.');
            data = item.kind === 'actor' ? await captureActor(element.owner) :
                await captureScripts(document.getElementById(item.actor_id + '_scripts'));
        }
        await api(base + '/' + capture.id + '/images/' + item.key,
            {method: 'PUT', body: JSON.stringify({data})});
        index++;
    }
    if (String(ScratchJr.currentProject) !== String(editorProject) ||
        JSON.stringify(Project.getProject(stage.pages[0].id)) !== snapshotText) {
        throw new Error('O projeto mudou durante a captura. Tente novamente.');
    }
    await api(base + '/' + capture.id + '/complete', {method: 'POST', body: '{}'});
    return capture.id;
}

const automaticChecks = new Map();

export function ensureAssignmentCaptures(assignmentId, request, options = {}) {
    var projectId = ScratchJr.currentProject;
    var editMode = /^assignment-edit:/.test(String(projectId));
    if (!assignmentId || !projectId) return Promise.resolve({status: 'skipped'});
    var key = String(assignmentId) + ':' + String(projectId);
    // force: a missao acabou de ser atualizada nesta sessao - o resultado em
    // cache da verificacao anterior nao vale mais.
    if (options.force) automaticChecks.delete(key);
    if (automaticChecks.has(key)) return automaticChecks.get(key);
    var job = (async function () {
        var deadline = Date.now() + 60000;
        while (Project.loadedProjectId !== String(projectId)) {
            if (String(ScratchJr.currentProject) !== String(projectId)) return {status: 'skipped'};
            if (Date.now() > deadline) throw new Error('O projeto não terminou de carregar para gerar as imagens.');
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        var response = await request('/assignments/' + encodeURIComponent(assignmentId) + '/captures/status');
        if (!response.ok) throw new Error('Não foi possível consultar as imagens do projeto.');
        var status = await response.json();
        if (String(ScratchJr.currentProject) !== String(projectId) ||
            (!editMode && String(status.projectId) !== String(projectId))) {
            return {status: 'skipped'};
        }
        var realProjectId = editMode ? String(status.projectId) : undefined;
        if (status.hasCompletedCapture) return {status: 'existing', captureId: status.captureId};
        if (options.canStart && !options.canStart()) return {status: 'skipped'};
        try {
            if (options.onStart) options.onStart();
            var progress = options.onProgress || function () {};
            var captureId;
            try {
                captureId = await saveAssignmentCaptures(assignmentId, status.hints || [], request,
                    progress, {saveProject: false, onlyIfMissing: true, projectId: realProjectId});
            } catch (err) {
                // Missao antiga nunca salva por este editor: o JSON do banco difere
                // do que o editor normalizou ao carregar (409). Salva uma vez e tenta
                // de novo, em vez de deixar o professor/admin sem imagens.
                if (err.status !== 409 || !/difere do editor/.test(err.message)) throw err;
                captureId = await saveAssignmentCaptures(assignmentId, status.hints || [], request,
                    progress, {saveProject: true, onlyIfMissing: true, projectId: realProjectId});
            }
            return {status: 'completed', captureId};
        } finally {
            if (options.onFinish) options.onFinish();
        }
    })();
    automaticChecks.set(key, job);
    return job;
}
