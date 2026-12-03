/**
 * backend/src/index.js
 * 
 * Backend Express para ScratchJr Web
 * Substitui a lógica do Electron main.js
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
require('dotenv').config();

const dbRoutes = require('./routes/db');
const mediaRoutes = require('./routes/media');
const { shareRouter, publicRouter } = require('./routes/share');
const teacherRoutes = require('./routes/teacher');
const realtimeRoutes = require('./routes/realtime');
const assignmentsRoutes = require('./routes/assignments');
const analyticsRoutes = require('./routes/analytics');
const {
  verifyAndDecode,
  issueSessionToken,
  SESSION_ISSUER,
  getUserIdFromClaims,
  getTurmaIdFromClaims,
  getPresenceStatusFromClaims,
} = require('./services/identity');
const { trackUserSeen } = require('./services/userTracking');

const app = express();
const PORT = process.env.PORT || 5000;

function parseOriginList(value) {
  if (!value) return [];
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => item.replace(/\/$/, ''));
}

function normalizeOrigin(origin) {
  if (!origin) return origin;
  return origin.replace(/\/$/, '');
}

// ============================================
// Middleware
// ============================================

app.use(helmet());

const isProduction = process.env.NODE_ENV === 'production';

const localDevOrigins = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5000',
  'http://127.0.0.1:5000',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:8080',
  'http://127.0.0.1:8080',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
];

const envOrigins = parseOriginList(
  process.env.CORS_ALLOWED_ORIGINS || process.env.FRONTEND_URL || ''
);

const allowedOrigins = new Set(
  (isProduction ? envOrigins : [...localDevOrigins, ...envOrigins]).map(normalizeOrigin)
);

// CORS - fechado em producao e explicito no desenvolvimento
const corsOptions = {
  origin: function (origin, callback) {
    const normalizedOrigin = normalizeOrigin(origin);

    // Permitir requisições sem origin (como de ferramentas ou app nativa)
    if (!normalizedOrigin || allowedOrigins.has(normalizedOrigin)) {
      callback(null, true);
    } else {
      const corsError = new Error('CORS nao permitido');
      corsError.status = 403;
      callback(corsError);
    }
  },
  credentials: true,
};

app.use(cors(corsOptions));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(morgan('combined'));

// ============================================
// Identity Middleware
// ============================================

const AUTH_MODE = process.env.AUTH_MODE || 'mock';
const JWT_USER_HEADER = (process.env.JWT_USER_HEADER || 'x-user-id').toLowerCase();

// Mock tokens — apenas em AUTH_MODE=mock
const MOCK_TOKENS = {
  'dev-user-a': 'usr_001',
  'dev-user-b': 'usr_002',
  'dev-teacher-a': 'prof_001',
};

// Contexto extra (turma_id, status) que um JWT real traria nas claims —
// simulado aqui pra dev poder testar o fluxo de presença sem a HelloYotta.
// turma-mock-001 bate com o roster mockado em services/helloyotta.js.
const MOCK_CONTEXT = {
  usr_001: { turmaId: 'turma-mock-001', presenceStatus: 'presente' },
  usr_002: { turmaId: 'turma-mock-001', presenceStatus: 'presente' },
  prof_001: { turmaId: 'turma-mock-001', presenceStatus: null },
};

async function identityMiddleware(req, res, next) {
  // Health check não exige autenticação. Local direto (npm run dev) recebe
  // '/health' sem prefixo; via Vercel (api/index.js) o caminho chega como
  // '/api/health', já que o roteamento não remove o /api.
  if (req.path === '/health' || req.path === '/api/health') return next();

  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authorization header required' });
  }

  const token = authHeader.slice(7);
  req.rawToken = token; // só pra reverificar; chamadas à HelloYotta usam req.upstreamToken (abaixo)

  // 1. JWT real tem prioridade em qualquer AUTH_MODE.
  //    Professor: verificado localmente (HMAC). Aluno: verificado remotamente
  //    junto à HelloYotta (chamada de rede — por isso o try/catch: falha de
  //    rede não pode travar/derrubar o processo). Ver services/identity.js.
  let claims;
  try {
    claims = await verifyAndDecode(token);
  } catch (err) {
    return next(err);
  }
  const jwtUserId = getUserIdFromClaims(claims);
  if (jwtUserId) {
    req.userId = jwtUserId;
    req.claims = claims;
    // Token a repassar à HelloYotta em chamadas servidor-a-servidor: numa sessão
    // do QubitJr é o token original embutido (claim `hy`); senão, o próprio.
    req.upstreamToken = (claims && claims.hy) || token;
    req.turmaId = getTurmaIdFromClaims(claims);
    req.presenceStatus = getPresenceStatusFromClaims(claims);
    // 'professor' | null - só o token de professor carrega essa claim (ver
    // identity.js). Usado em routes/db.js pra isentar o professor/ADM do
    // limite diário de criação de projetos (pensado pra alunos, não pra
    // quem autora várias missões no mesmo dia - ver DAILY_LIMIT_EXCEEDED).
    req.role = claims?.role || null;
    console.log(`[Auth] JWT userId: ${jwtUserId} (iss: ${claims?.iss || 'unknown'})`);
    await trackUserSeen(req.userId, req.role, req.turmaId);
    return next();
  }

  // 2. Fallback: mock tokens para desenvolvimento local
  if (AUTH_MODE === 'mock') {
    const userId = MOCK_TOKENS[token];
    if (!userId) {
      return res.status(401).json({ error: 'Invalid token. Expected a JWT or a mock token (dev-user-a / dev-user-b).' });
    }
    req.userId = userId;
    const mockContext = MOCK_CONTEXT[userId] || {};
    req.turmaId = mockContext.turmaId || null;
    req.presenceStatus = mockContext.presenceStatus || null;
    // dev-teacher-a (prof_001) é o único mock token de professor hoje - sem
    // isso, testar o fluxo de autoria localmente já bateria no limite diário
    // de projetos na segunda tentativa do mesmo dia.
    req.role = userId.startsWith('prof_') ? 'professor' : null;
    console.log(`[Auth] Mock userId: ${userId}`);
    await trackUserSeen(req.userId, req.role, req.turmaId);
    return next();
  }

  // 3. Fallback production: header injetado por gateway/proxy
  if (AUTH_MODE === 'production') {
    const headerUserId = req.headers[JWT_USER_HEADER];
    if (!headerUserId) {
      return res.status(401).json({
        error: `User identity missing (expected JWT claims user_id/sub/studentId or header '${JWT_USER_HEADER}')`
      });
    }
    req.userId = headerUserId;
    return next();
  }

  return res.status(500).json({ error: 'Invalid AUTH_MODE configuration' });
}

// Rotas públicas registradas ANTES do identity middleware (sem auth)
app.use('/api/public', require('./routes/publicProjectCaptures')());
app.use('/api/public', publicRouter);
app.use('/api/public/analytics', analyticsRoutes);

app.use(identityMiddleware);

// ============================================
// Health Check
// ============================================

app.get(['/health', '/api/health'], (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// ============================================
// Routes
// ============================================

// Troca o token da HelloYotta (1 h) por uma sessão do QubitJr — ver
// services/identity.js#issueSessionToken e public/authExchange.js.
app.post(['/auth/session', '/api/auth/session'], (req, res) => {
  const claims = req.claims;
  if (claims && claims.iss === SESSION_ISSUER) {
    return res.json({ token: req.rawToken, expiresAt: claims.exp * 1000 });
  }
  const session = issueSessionToken(claims, req.rawToken);
  if (!session) return res.status(503).json({ error: 'SESSION_UNAVAILABLE' });
  res.json(session);
});

app.use('/api/db', dbRoutes);
app.use('/api/media', mediaRoutes);
app.use('/api/share', shareRouter);
app.use('/api/teacher', teacherRoutes);
app.use('/api/realtime', realtimeRoutes);
app.use('/api/assignments', assignmentsRoutes);

// ============================================
// Error Handler
// ============================================

app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
    timestamp: new Date().toISOString(),
  });
});

// Start Server — só quando este arquivo é executado diretamente (npm run
// backend / npm run dev). Quando importado como módulo (api/index.js, no
// deploy serverless da Vercel), pular o listen(): a função serverless não
// precisa (nem pode) segurar uma porta TCP aberta, só exportar o app.
if (require.main === module) {
  app.listen(PORT, () => {
    const allowedForLog = Array.from(allowedOrigins);
    console.log(`
╔════════════════════════════════════════════╗
║  🎨 ScratchJr Web Backend                  ║
╠════════════════════════════════════════════╣
║  ✅ Server running on port ${PORT}${' '.repeat(22 - PORT.toString().length)}║
║  📍 API Base: http://localhost:${PORT}/api${' '.repeat(18 - PORT.toString().length)}║
║  🌐 CORS mode: ${isProduction ? 'production' : 'development'}${' '.repeat(Math.max(0, 20 - (isProduction ? 10 : 11)))}║
║  🔒 Allowed origins: ${allowedForLog.length}${' '.repeat(Math.max(0, 14 - String(allowedForLog.length).length))}║
╚════════════════════════════════════════════╝
    `);
  });
}

module.exports = app;
