import { Pool } from "pg";

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export const MIGRACION_SQL = `
-- Tablas better-auth (Postgres). Columnas en camelCase, como espera el adaptador.
CREATE TABLE IF NOT EXISTS "user" (
  id TEXT PRIMARY KEY,
  createdAt TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updatedAt TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  email TEXT NOT NULL UNIQUE,
  emailVerified BOOLEAN NOT NULL DEFAULT FALSE,
  name TEXT,
  image TEXT
);

CREATE TABLE IF NOT EXISTS session (
  id TEXT PRIMARY KEY,
  createdAt TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updatedAt TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  userId TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  expiresAt TIMESTAMPTZ NOT NULL,
  token TEXT NOT NULL UNIQUE,
  ipAddress TEXT,
  userAgent TEXT
);

CREATE TABLE IF NOT EXISTS account (
  id TEXT PRIMARY KEY,
  createdAt TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updatedAt TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  providerId TEXT NOT NULL,
  accountId TEXT NOT NULL,
  userId TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  accessToken TEXT,
  refreshToken TEXT,
  idToken TEXT,
  accessTokenExpiresAt TIMESTAMPTZ,
  refreshTokenExpiresAt TIMESTAMPTZ,
  scope TEXT,
  password TEXT
);

CREATE TABLE IF NOT EXISTS verification (
  id TEXT PRIMARY KEY,
  createdAt TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updatedAt TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  value TEXT NOT NULL,
  expiresAt TIMESTAMPTZ NOT NULL,
  identifier TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_session_userId ON session(userId);
CREATE INDEX IF NOT EXISTS idx_session_token ON session(token);
CREATE INDEX IF NOT EXISTS idx_session_expiresAt ON session(expiresAt);
CREATE INDEX IF NOT EXISTS idx_account_userId ON account(userId);
CREATE INDEX IF NOT EXISTS idx_account_provider_account ON account(providerId, accountId);
CREATE INDEX IF NOT EXISTS idx_verification_value ON verification(value);
CREATE INDEX IF NOT EXISTS idx_verification_identifier ON verification(identifier);
CREATE INDEX IF NOT EXISTS idx_verification_expiresAt ON verification(expiresAt);

-- Tablas propias de la app
CREATE TABLE IF NOT EXISTS claves (
  id TEXT PRIMARY KEY,
  texto TEXT NOT NULL,
  fecha TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS correos (
  id TEXT PRIMARY KEY,
  asunto TEXT NOT NULL,
  de TEXT NOT NULL,
  fecha TIMESTAMPTZ,
  nivel TEXT NOT NULL DEFAULT 'revisar',
  categoria TEXT NOT NULL DEFAULT '',
  resumen TEXT DEFAULT '',
  accion TEXT DEFAULT '',
  fecha_limite TEXT DEFAULT '',
  estado TEXT NOT NULL DEFAULT 'pendiente',
  sincronizado BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS sync (
  id TEXT PRIMARY KEY,
  ultimo_history_id TEXT
);

CREATE TABLE IF NOT EXISTS suscripciones_push (
  id TEXT PRIMARY KEY,
  endpoint TEXT NOT NULL,
  claves_p256h TEXT NOT NULL,
  clave_auth TEXT NOT NULL,
  usuario TEXT NOT NULL,
  fecha TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  activado BOOLEAN NOT NULL DEFAULT TRUE,
  silencio_inicio TEXT,
  silencio_fin TEXT
);

CREATE TABLE IF NOT EXISTS tokens_oauth (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  proveedor TEXT NOT NULL,
  token_cifrado TEXT NOT NULL,
  fecha TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`;

export async function runMigration() {
  const client = await pool.connect();
  try {
    await client.query(MIGRACION_SQL);
  } finally {
    client.release();
  }
}
