const { createHash } = require('crypto');

const CAPTURE_BUCKET = 'project-captures';
const CAPTURE_RENDERER_VERSION = 2;
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

function canonical(value) {
    if (Array.isArray(value)) return value.map(canonical);
    if (!value || typeof value !== 'object') return value;
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, canonical(value[key])]));
}

function fingerprint(value) {
    return createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');
}

function projectSnapshot(value) {
    let snapshot;
    try { snapshot = typeof value === 'string' ? JSON.parse(value) : JSON.parse(JSON.stringify(value)); }
    catch (_err) { throw Object.assign(new Error('Snapshot inválido.'), { status: 400 }); }
    if (!snapshot || !Array.isArray(snapshot.pages) || !snapshot.pages.length) {
        throw Object.assign(new Error('Projeto sem cenas para capturar.'), { status: 400 });
    }
    delete snapshot.currentPage;
    return snapshot;
}

function captureManifest(snapshot, rendererVersion = CAPTURE_RENDERER_VERSION) {
    const items = [];
    snapshot.pages.forEach((sceneId, sceneIndex) => {
        const scene = snapshot[sceneId];
        if (!scene || !Array.isArray(scene.sprites)) throw new Error('Cena inválida no projeto.');
        items.push({ key: `${sceneIndex}-scene`, kind: 'scene', scene_id: sceneId,
            scene_index: sceneIndex, actor_id: null, actor_name: null, actor_index: null });
        scene.sprites.forEach((actorId, actorIndex) => {
            const actor = scene[actorId];
            if (!actor || actor.type !== 'sprite') return;
            for (const kind of ['actor', 'scripts']) {
                items.push({ key: `${sceneIndex}-${actorIndex}-${kind}`, kind, scene_id: sceneId,
                    scene_index: sceneIndex, actor_id: actorId, actor_name: actor.name || actorId,
                    actor_index: actorIndex });
            }
        });
    });
    if (items.length > 300) throw Object.assign(new Error('Projeto excede o limite de 300 imagens.'), { status: 400 });
    return items.map((item) => ({ ...item, rendererVersion }));
}

// `projectVersion` (fingerprint do projeto ATUAL no banco) e opcional so pra
// compatibilidade: quando vem, a captura tambem precisa ter sido feita em cima
// dessa versao do projeto. Sem isso, atualizar a missao deixava a captura antiga
// como "atual" pra sempre e as imagens nunca eram regeneradas.
function isCurrentCapture(capture, projectVersion) {
    if (projectVersion !== undefined && (!capture || capture.project_version !== projectVersion)) return false;
    return !!(capture && Array.isArray(capture.expected) && capture.expected.length &&
        capture.expected.every((item) => item.rendererVersion === CAPTURE_RENDERER_VERSION));
}

// Fingerprint do projeto como esta no banco agora; null se o json nao for um
// projeto capturavel (null nunca bate com project_version = "sem captura atual").
function currentProjectVersion(projectJson) {
    try { return fingerprint(projectSnapshot(projectJson)); }
    catch (_err) { return null; }
}

const STORAGE_REMOVE_CHUNK = 100;
const PENDING_GRACE_MS = 60 * 60 * 1000;

/**
 * Apaga as capturas ANTIGAS de um projeto (arquivos no Storage + linhas em
 * project_captures; project_capture_images some em cascata) e mantem so a
 * completa mais recente - as imagens antigas ficariam desatualizadas e
 * ocupando espaco. Chamada ao concluir cada captura nova (rota /complete) e
 * pelo script backend/scripts/pruneProjectCaptures.js (backlog).
 *
 * Regras de seguranca:
 *  - nunca apaga a completa mais recente, nem nada criado DEPOIS dela;
 *  - captura 'pending' so e apagada se tiver mais de 1h (senao poderia ser
 *    uma geracao em andamento em outra aba);
 *  - arquivos sao removidos ANTES das linhas: se o Storage falhar, nada e
 *    apagado do banco e da pra tentar de novo (as linhas guardam os caminhos).
 * Com dryRun so conta. Lanca em erro (o chamador decide se e fatal).
 *
 * @returns {Promise<{kept: string|null, captures: number, files: number}>}
 */
async function pruneOldCaptures(db, { projectId, dryRun = false, pendingGraceMs = PENDING_GRACE_MS, now = Date.now() }) {
    const { data: rows, error } = await db.from('project_captures')
        .select('id, status, created_at').eq('project_id', projectId);
    if (error) throw error;
    const all = (rows || []).slice().sort((a, b) =>
        (a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : (a.id < b.id ? 1 : -1)));
    const newest = all.find((row) => row.status === 'completed') || null;
    const doomed = all.filter((row) => {
        if (newest && row.id === newest.id) return false;
        if (newest && row.created_at > newest.created_at) return false; // mais nova que a mantida
        if (row.status === 'pending') return Date.parse(row.created_at) < now - pendingGraceMs;
        return true;
    });
    const kept = newest ? newest.id : null;
    if (!doomed.length) return { kept, captures: 0, files: 0 };

    const ids = doomed.map((row) => row.id);
    const { data: images, error: imageError } = await db.from('project_capture_images')
        .select('storage_path').in('capture_id', ids);
    if (imageError) throw imageError;
    const paths = (images || []).map((image) => image.storage_path).filter(Boolean);
    if (dryRun) return { kept, captures: ids.length, files: paths.length };

    for (let i = 0; i < paths.length; i += STORAGE_REMOVE_CHUNK) {
        const { error: removeError } = await db.storage.from(CAPTURE_BUCKET).remove(paths.slice(i, i + STORAGE_REMOVE_CHUNK));
        if (removeError) throw removeError;
    }
    const { error: deleteError } = await db.from('project_captures').delete().in('id', ids);
    if (deleteError) throw deleteError;
    return { kept, captures: ids.length, files: paths.length };
}

function decodePNG(image) {
    if (!image || typeof image.data !== 'string' || image.data.length > MAX_IMAGE_BYTES * 4 / 3 + 100) {
        throw Object.assign(new Error('Imagem ausente ou maior que 3 MB.'), { status: 400 });
    }
    const match = /^data:image\/png;base64,([A-Za-z0-9+/]+={0,2})$/.exec(image.data);
    const bytes = match && Buffer.from(match[1], 'base64');
    if (!bytes || bytes.length < 33 || bytes.length > MAX_IMAGE_BYTES ||
        bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' ||
        bytes.subarray(12, 16).toString() !== 'IHDR') {
        throw Object.assign(new Error('PNG inválido.'), { status: 400 });
    }
    const width = bytes.readUInt32BE(16);
    const height = bytes.readUInt32BE(20);
    if (!width || !height || width > 16384 || height > 16384 || width * height > 32000000) {
        throw Object.assign(new Error('Dimensões de imagem inválidas.'), { status: 400 });
    }
    return { bytes, width, height };
}

function imagePath(capture, item) {
    const base = `projetos/${capture.project_id}/capturas/${capture.id}/cenas/${item.scene_index + 1}`;
    return item.kind === 'scene' ? `${base}/cena.png` :
        `${base}/atores/${item.actor_index + 1}/${item.kind === 'actor' ? 'personagem' : 'programacao'}.png`;
}

module.exports = { CAPTURE_RENDERER_VERSION, isCurrentCapture, currentProjectVersion, pruneOldCaptures, CAPTURE_BUCKET, fingerprint, projectSnapshot, captureManifest, decodePNG, imagePath };
