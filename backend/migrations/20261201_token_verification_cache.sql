BEGIN;

-- Cache COMPARTILHADO entre instâncias serverless do resultado de
-- POST /api/auth/verify-token da HelloYotta (ver services/identity.js).
-- O cache em memória é por instância; na Vercel os ~8 requests paralelos da
-- abertura do editor caem em instâncias diferentes e cada uma verificava de
-- novo. Chave = sha256 do token (o token cru nunca é gravado). Só verificações
-- ACEITAS são compartilhadas; rejeições ficam só no cache local.
CREATE TABLE IF NOT EXISTS token_verification_cache (
  token_hash  TEXT PRIMARY KEY,
  claims      JSONB NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_token_verification_cache_expires
  ON token_verification_cache (expires_at);

ALTER TABLE token_verification_cache ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON token_verification_cache FROM anon, authenticated;
GRANT ALL ON token_verification_cache TO service_role;

COMMIT;
