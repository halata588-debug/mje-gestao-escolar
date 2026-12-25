CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS users (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(), name TEXT NOT NULL,
 email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
 role TEXT NOT NULL CHECK (role IN ('admin','direccao','secretaria','professor','tesouraria','consulta')),
 active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS school_data (
 id BIGSERIAL PRIMARY KEY, module TEXT NOT NULL, record_key TEXT NOT NULL,
 payload JSONB NOT NULL DEFAULT '{}'::jsonb, updated_by UUID REFERENCES users(id),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(), UNIQUE(module,record_key)
);
CREATE TABLE IF NOT EXISTS audit_log (
 id BIGSERIAL PRIMARY KEY, user_id UUID REFERENCES users(id), action TEXT NOT NULL,
 module TEXT, record_key TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS school_data_module_idx ON school_data(module);
CREATE INDEX IF NOT EXISTS audit_log_created_idx ON audit_log(created_at DESC);