#!/usr/bin/env node
/**
 * backend/scripts/pruneProjectCaptures.js - apaga as capturas (imagens das
 * fases) ANTIGAS dos projetos, mantendo so a completa mais recente de cada um.
 *
 * Por que existe: cada atualizacao gera um conjunto novo de imagens
 * (project_captures + arquivos em projetos/{id}/capturas/{captureId}/ no bucket
 * project-captures). A rota POST /assignments/:id/captures/:captureId/complete
 * ja apaga as antigas sozinha a cada captura concluida (ver
 * services/projectCaptures.js#pruneOldCaptures); este script e a rede de
 * seguranca pro que ja estava acumulado antes disso, ou pra quando a limpeza
 * automatica falhou (ela e best-effort).
 *
 * Regras (as mesmas da rota - a logica e a mesma funcao):
 *  - mantem a captura completa mais recente de cada projeto, e qualquer
 *    captura criada depois dela;
 *  - captura 'pending' so e apagada se tiver mais de 1h (pode ser uma geracao
 *    em andamento);
 *  - remove os arquivos do Storage ANTES das linhas do banco.
 *
 * PADRAO = DRY-RUN (so SELECT, nada e apagado). Pra apagar de verdade:
 *   CONFIRM_PRUNE=yes node backend/scripts/pruneProjectCaptures.js --write
 *
 * Usa a SERVICE ROLE KEY do backend/.env (ou --env <caminho>) => roda SO LOCAL,
 * NUNCA no CI/Vercel. Nao imprime nada alem de ids de projeto/captura e contagens.
 *
 * Uso: node backend/scripts/pruneProjectCaptures.js [--project <id>] [--write]
 *                                                   [--json] [--env <caminho>]
 */
'use strict';

const path = require('path');
const { pruneOldCaptures } = require('../src/services/projectCaptures');

const PAGE_SIZE = 1000;

function parseArgs(argv) {
    const opts = { project: null, write: false, json: false, env: null };
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === '--project') opts.project = Number(argv[++i]);
        else if (a === '--write') opts.write = true;
        else if (a === '--json') opts.json = true;
        else if (a === '--env') opts.env = argv[++i];
        else throw new Error('Argumento desconhecido: ' + a);
    }
    if (opts.project !== null && (!Number.isSafeInteger(opts.project) || opts.project <= 0)) {
        throw new Error('--project precisa ser um id inteiro positivo');
    }
    return opts;
}

async function listProjectIds(db, only) {
    if (only) return [only];
    const ids = new Set();
    for (let from = 0; ; from += PAGE_SIZE) {
        const { data, error } = await db.from('project_captures').select('project_id')
            .order('project_id').range(from, from + PAGE_SIZE - 1);
        if (error) throw error;
        (data || []).forEach((row) => ids.add(row.project_id));
        if (!data || data.length < PAGE_SIZE) break;
    }
    return Array.from(ids);
}

async function run(db, opts) {
    const report = { dryRun: !opts.write, projects: 0, captures: 0, files: 0, failures: [] };
    for (const projectId of await listProjectIds(db, opts.project)) {
        try {
            const r = await pruneOldCaptures(db, { projectId, dryRun: !opts.write });
            report.projects++;
            report.captures += r.captures;
            report.files += r.files;
            if (r.captures && !opts.json) {
                console.log(`projeto ${projectId}: ${opts.write ? 'apagadas' : 'a apagar'} ${r.captures} captura(s), ${r.files} arquivo(s); mantida ${r.kept}`);
            }
        } catch (err) {
            report.failures.push({ projectId, error: err.message });
        }
    }
    return report;
}

async function main() {
    const opts = parseArgs(process.argv.slice(2));
    if (opts.write && process.env.CONFIRM_PRUNE !== 'yes') {
        throw new Error('--write exige CONFIRM_PRUNE=yes (apaga arquivos e linhas de verdade).');
    }
    const envPath = opts.env ? path.resolve(opts.env) : path.join(__dirname, '..', '.env');
    require('dotenv').config({ path: envPath });
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new Error('SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY ausentes em ' + envPath);
    const db = require('@supabase/supabase-js').createClient(url, key);

    const report = await run(db, opts);
    if (opts.json) {
        console.log(JSON.stringify(report, null, 2));
    } else {
        console.log(`\n${report.dryRun ? '[DRY-RUN] ' : ''}${report.projects} projeto(s) verificados: ` +
            `${report.captures} captura(s) antigas, ${report.files} arquivo(s)` +
            (report.dryRun ? ' (nada foi apagado; use --write com CONFIRM_PRUNE=yes)' : ' apagados'));
        report.failures.forEach((f) => console.error(`FALHA no projeto ${f.projectId}: ${f.error}`));
    }
    if (report.failures.length) process.exitCode = 1;
}

if (require.main === module) {
    main().catch((err) => {
        console.error('Erro:', err.message);
        process.exit(1);
    });
}

module.exports = { parseArgs, run };
