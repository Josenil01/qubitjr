const { pruneOldCaptures, isCurrentCapture, currentProjectVersion, fingerprint, projectSnapshot, CAPTURE_RENDERER_VERSION } =
    require('./projectCaptures');

const NOW = Date.parse('2026-12-01T12:00:00Z');
const iso = (minutesAgo) => new Date(NOW - minutesAgo * 60000).toISOString();

function makeDb(state, { removeError = null } = {}) {
    const calls = { removed: [], deletedIds: [] };
    const db = {
        calls,
        from(table) {
            let inIds = null;
            let eqs = [];
            let mode = 'select';
            const q = {
                select: () => q,
                eq: (k, v) => { eqs.push([k, v]); return q; },
                in: (k, ids) => { inIds = [k, ids]; return q; },
                delete: () => { mode = 'delete'; return q; },
                then: (resolve, reject) => Promise.resolve().then(() => {
                    let rows = state[table];
                    if (inIds) rows = rows.filter((r) => inIds[1].includes(r[inIds[0]]));
                    rows = rows.filter((r) => eqs.every(([k, v]) => r[k] === v));
                    if (mode === 'delete') {
                        rows.forEach((r) => calls.deletedIds.push(r.id));
                        state[table] = state[table].filter((r) => !rows.includes(r));
                        return { error: null };
                    }
                    return { data: rows, error: null };
                }).then(resolve, reject),
            };
            return q;
        },
        storage: { from: () => ({ remove: async (paths) => {
            if (removeError) return { error: removeError };
            calls.removed.push(...paths);
            return { error: null };
        } }) },
    };
    return db;
}

function baseState() {
    return {
        project_captures: [
            { id: 'old1', project_id: 5, status: 'completed', created_at: iso(300) },
            { id: 'old2', project_id: 5, status: 'completed', created_at: iso(200) },
            { id: 'new', project_id: 5, status: 'completed', created_at: iso(10) },
            { id: 'stalePending', project_id: 5, status: 'pending', created_at: iso(120) },
            { id: 'freshPending', project_id: 5, status: 'pending', created_at: iso(5) },
            { id: 'otherProject', project_id: 9, status: 'completed', created_at: iso(400) },
        ],
        project_capture_images: [
            { capture_id: 'old1', storage_path: 'p/old1/a.png' },
            { capture_id: 'old2', storage_path: 'p/old2/a.png' },
            { capture_id: 'old2', storage_path: 'p/old2/b.png' },
            { capture_id: 'new', storage_path: 'p/new/a.png' },
            { capture_id: 'otherProject', storage_path: 'p/other/a.png' },
        ],
    };
}

describe('pruneOldCaptures', () => {
    it('apaga arquivos e linhas das antigas, mantendo a completa mais recente', async () => {
        const state = baseState();
        const db = makeDb(state);
        const result = await pruneOldCaptures(db, { projectId: 5, now: NOW });
        expect(result).toEqual({ kept: 'new', captures: 3, files: 3 });
        expect(db.calls.removed.sort()).toEqual(['p/old1/a.png', 'p/old2/a.png', 'p/old2/b.png']);
        expect(state.project_captures.map((r) => r.id).sort()).toEqual(['freshPending', 'new', 'otherProject']);
    });

    it('nao mexe em captura pendente recente nem em outro projeto', async () => {
        const state = baseState();
        const db = makeDb(state);
        await pruneOldCaptures(db, { projectId: 5, now: NOW });
        expect(db.calls.deletedIds).not.toContain('freshPending');
        expect(db.calls.deletedIds).not.toContain('otherProject');
        expect(db.calls.removed).not.toContain('p/new/a.png');
        expect(db.calls.removed).not.toContain('p/other/a.png');
    });

    it('dryRun so conta, nao apaga nada', async () => {
        const state = baseState();
        const db = makeDb(state);
        const result = await pruneOldCaptures(db, { projectId: 5, dryRun: true, now: NOW });
        expect(result.captures).toBe(3);
        expect(db.calls.removed).toEqual([]);
        expect(state.project_captures).toHaveLength(6);
    });

    it('se o Storage falhar, nao apaga as linhas (da pra tentar de novo)', async () => {
        const state = baseState();
        const db = makeDb(state, { removeError: new Error('storage fora') });
        await expect(pruneOldCaptures(db, { projectId: 5, now: NOW })).rejects.toThrow('storage fora');
        expect(state.project_captures).toHaveLength(6);
    });

    it('nao apaga nada criado depois da completa mantida', async () => {
        const state = baseState();
        state.project_captures.push({ id: 'newerPendingOld', project_id: 5, status: 'pending', created_at: iso(1) });
        const db = makeDb(state);
        await pruneOldCaptures(db, { projectId: 5, now: NOW });
        expect(db.calls.deletedIds).not.toContain('newerPendingOld');
    });

    it('projeto sem captura completa: so apaga pendente vencida', async () => {
        const state = {
            project_captures: [
                { id: 'p1', project_id: 7, status: 'pending', created_at: iso(500) },
                { id: 'p2', project_id: 7, status: 'pending', created_at: iso(2) },
            ],
            project_capture_images: [],
        };
        const db = makeDb(state);
        const result = await pruneOldCaptures(db, { projectId: 7, now: NOW });
        expect(result).toEqual({ kept: null, captures: 1, files: 0 });
        expect(state.project_captures.map((r) => r.id)).toEqual(['p2']);
    });
});

describe('isCurrentCapture com versao do projeto', () => {
    const snapshot = { pages: ['p'], p: { sprites: [] } };
    const version = fingerprint(projectSnapshot(snapshot));
    const capture = (project_version) => ({
        project_version, expected: [{ key: '0-scene', rendererVersion: CAPTURE_RENDERER_VERSION }],
    });

    it('so e atual se o projeto nao mudou desde a captura', () => {
        expect(isCurrentCapture(capture(version), currentProjectVersion(snapshot))).toBe(true);
        const changed = { pages: ['p'], p: { sprites: ['a'], a: { type: 'sprite' } } };
        expect(isCurrentCapture(capture(version), currentProjectVersion(changed))).toBe(false);
    });

    it('json invalido nunca conta como captura atual', () => {
        expect(currentProjectVersion('nao e json')).toBeNull();
        expect(isCurrentCapture(capture(version), null)).toBe(false);
    });

    it('sem versao informada mantem o comportamento antigo', () => {
        expect(isCurrentCapture(capture('qualquer'))).toBe(true);
    });
});
