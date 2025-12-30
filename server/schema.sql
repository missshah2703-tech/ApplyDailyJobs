-- Core users table
CREATE TABLE IF NOT EXISTS users (
  id          SERIAL PRIMARY KEY,
  email       VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT,
  first_name  VARCHAR(255),
  last_name   VARCHAR(255),
  role        VARCHAR(50) NOT NULL DEFAULT 'user',
  status      VARCHAR(50) NOT NULL DEFAULT 'pending',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- User profile / preferences
CREATE TABLE IF NOT EXISTS profiles (
  id                SERIAL PRIMARY KEY,
  user_id           INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  whatsapp_no       VARCHAR(50),
  current_location  VARCHAR(255),
  preferred_location VARCHAR(255),
  designation       VARCHAR(255),
  expected_salary   VARCHAR(255),
  job_type          VARCHAR(50),
  resume_url        TEXT,
  package_type      VARCHAR(50) NOT NULL DEFAULT 'none',
  automation_paused BOOLEAN NOT NULL DEFAULT FALSE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Paid plan catalog
CREATE TABLE IF NOT EXISTS packages (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(255) NOT NULL,
  description   TEXT,
  jobs_per_day  INTEGER NOT NULL,
  duration_days INTEGER NOT NULL,
  mode          VARCHAR(50) NOT NULL,
  price_cents   INTEGER NOT NULL,
  currency      VARCHAR(10) NOT NULL DEFAULT 'AED',
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Active / historical subscriptions
CREATE TABLE IF NOT EXISTS subscriptions (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  package_id  INTEGER NOT NULL REFERENCES packages(id),
  start_date  DATE NOT NULL,
  end_date    DATE NOT NULL,
  status      VARCHAR(50) NOT NULL DEFAULT 'active',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Payment audit log (best-effort)
CREATE TABLE IF NOT EXISTS payments (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER REFERENCES users(id) ON DELETE SET NULL,
  provider      VARCHAR(50),
  amount_cents  INTEGER NOT NULL,
  currency      VARCHAR(10) NOT NULL DEFAULT 'AED',
  status        VARCHAR(50) NOT NULL,
  transaction_id VARCHAR(255),
  raw_payload   JSONB,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Gmail OAuth tokens (encrypted)
CREATE TABLE IF NOT EXISTS gmail_tokens (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  access_token TEXT,
  refresh_token TEXT,
  scope        TEXT,
  token_type   TEXT,
  expiry_date  BIGINT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT gmail_tokens_user_unique UNIQUE (user_id)
);

-- Job search results cache (used for admin stats / debugging)
CREATE TABLE IF NOT EXISTS jobs (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER REFERENCES users(id) ON DELETE SET NULL,
  source       VARCHAR(50) NOT NULL,
  external_id  VARCHAR(255),
  title        VARCHAR(255) NOT NULL,
  company_name VARCHAR(255),
  location     VARCHAR(255),
  job_url      TEXT,
  raw_payload  JSONB,
  status       VARCHAR(50) NOT NULL DEFAULT 'new',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Applications log (WhatsApp + Gmail)
CREATE TABLE IF NOT EXISTS applications (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mode         VARCHAR(50) NOT NULL,
  channel      VARCHAR(50) NOT NULL,
  job_title    VARCHAR(255) NOT NULL,
  company_name VARCHAR(255),
  location     VARCHAR(255),
  job_url      TEXT,
  hr_email     VARCHAR(255),
  status       VARCHAR(50) NOT NULL,
  cover_letter TEXT,
  sent_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Contacts submitted via public contact form
CREATE TABLE IF NOT EXISTS contacts (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
  name        VARCHAR(255) NOT NULL,
  email       VARCHAR(255) NOT NULL,
  message     TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Admin events/logs (useful for audit/debugging of admin actions)
CREATE TABLE IF NOT EXISTS admin_events (
  id          SERIAL PRIMARY KEY,
  admin_id    INTEGER REFERENCES users(id) ON DELETE SET NULL,
  event_type  VARCHAR(100) NOT NULL,
  details     JSONB,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Soft-deleted users "trash" table for admin
-- Stores a snapshot of basic user/profile info when an admin deletes a user.
CREATE TABLE IF NOT EXISTS user_trash (
  id                  SERIAL PRIMARY KEY,
  user_id             INTEGER,
  email               VARCHAR(255),
  first_name          VARCHAR(255),
  last_name           VARCHAR(255),
  role                VARCHAR(50),
  status              VARCHAR(50),
  profile_snapshot    JSONB,
  deleted_by_admin_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  deleted_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- One-time email verification / magic-link tokens
CREATE TABLE IF NOT EXISTS email_verification_tokens (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token      TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  used_at    TIMESTAMPTZ
);
