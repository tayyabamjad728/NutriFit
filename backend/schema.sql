-- NutriFit database schema (PostgreSQL 13+). Safe to run more than once.

CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_idx ON users (lower(email));

CREATE TABLE IF NOT EXISTS profiles (
  user_id       UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  name          TEXT NOT NULL DEFAULT '',
  email         TEXT NOT NULL DEFAULT '',
  age           INTEGER NOT NULL DEFAULT 25,
  gender        TEXT NOT NULL DEFAULT 'Prefer not to say',
  height        NUMERIC NOT NULL DEFAULT 170,
  weight        NUMERIC NOT NULL DEFAULT 70,
  target_weight NUMERIC NOT NULL DEFAULT 70,
  goal          TEXT NOT NULL DEFAULT 'Stay fit & healthy',
  activity      TEXT NOT NULL DEFAULT 'Moderately active',
  diet          TEXT NOT NULL DEFAULT 'Balanced',
  concerns      TEXT NOT NULL DEFAULT '',
  avatar        TEXT NOT NULL DEFAULT '',
  onboarded     BOOLEAN NOT NULL DEFAULT false, -- true once the user has filled in the welcome form after sign-up
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- for databases created before this column existed
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS onboarded BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS settings (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  data    JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- ids below are TEXT because the frontend generates UUIDs itself (crypto.randomUUID()).
CREATE TABLE IF NOT EXISTS meals (
  id         TEXT PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category   TEXT NOT NULL DEFAULT 'Snacks',
  name       TEXT NOT NULL,
  calories   NUMERIC NOT NULL DEFAULT 0,
  protein    NUMERIC NOT NULL DEFAULT 0,
  carbs      NUMERIC NOT NULL DEFAULT 0,
  fat        NUMERIC NOT NULL DEFAULT 0,
  quantity   TEXT NOT NULL DEFAULT '',
  date       DATE NOT NULL,
  extra      JSONB NOT NULL DEFAULT '{}'::jsonb,  -- servingSize, servings, details, source... (used by the edit screen)
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS meals_user_date_idx ON meals (user_id, date);

CREATE TABLE IF NOT EXISTS readings (
  id         TEXT PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date       DATE NOT NULL,
  weight     NUMERIC,
  heart      NUMERIC,
  systolic   NUMERIC,
  diastolic  NUMERIC,
  glucose    NUMERIC,
  notes      TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS readings_user_date_idx ON readings (user_id, date);

CREATE TABLE IF NOT EXISTS sleep_logs (
  id         TEXT PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date       DATE NOT NULL,
  bedtime    TEXT NOT NULL DEFAULT '',
  wakeup     TEXT NOT NULL DEFAULT '',
  duration   NUMERIC NOT NULL DEFAULT 0,
  quality    TEXT NOT NULL DEFAULT 'Good',
  notes      TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sleep_user_date_idx ON sleep_logs (user_id, date);

-- One row per user per day: hydration, steps, activity minutes and the 4 daily goal checkboxes.
CREATE TABLE IF NOT EXISTS daily_logs (
  user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date             DATE NOT NULL,
  water_l          NUMERIC NOT NULL DEFAULT 0,
  steps            INTEGER NOT NULL DEFAULT 0,
  activity_minutes INTEGER NOT NULL DEFAULT 0,
  goals            JSONB NOT NULL DEFAULT '[false,false,false,false]'::jsonb,
  PRIMARY KEY (user_id, date)
);

CREATE TABLE IF NOT EXISTS workouts (
  id           TEXT PRIMARY KEY,
  name         TEXT NOT NULL,
  category     TEXT NOT NULL,
  difficulty   TEXT NOT NULL,
  duration     INTEGER NOT NULL,
  calories     INTEGER NOT NULL,
  equipment    TEXT NOT NULL,
  sets         INTEGER NOT NULL,
  repetitions  TEXT NOT NULL,
  rest_time    INTEGER NOT NULL,
  description  TEXT NOT NULL,
  instructions TEXT NOT NULL,
  safety_tip   TEXT NOT NULL DEFAULT '',
  image        TEXT,
  exercises    JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS workout_completions (
  id               TEXT PRIMARY KEY,
  user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  workout_id       TEXT NOT NULL,
  name             TEXT NOT NULL,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  calories         INTEGER NOT NULL DEFAULT 0,
  date             DATE NOT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS completions_user_date_idx ON workout_completions (user_id, date);

CREATE TABLE IF NOT EXISTS password_resets (
  token_hash TEXT PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  used       BOOLEAN NOT NULL DEFAULT false
);

-- ===== v2 additions (all safe to re-run; nothing is dropped) =====

-- Sign-ups wait here until the emailed 6-digit code is confirmed. The real account is only created after that.
CREATE TABLE IF NOT EXISTS pending_signups (
  email         TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  otp_hash      TEXT NOT NULL,
  expires_at    TIMESTAMPTZ NOT NULL,
  attempts      INTEGER NOT NULL DEFAULT 0,
  last_sent_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ;
-- accounts created before email verification existed are treated as already verified
UPDATE users SET email_verified_at = created_at WHERE email_verified_at IS NULL;

-- Per-step workout progress so it survives a page refresh. One row per user per workout per day.
CREATE TABLE IF NOT EXISTS workout_progress (
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  workout_id      TEXT NOT NULL,
  date            DATE NOT NULL,
  completed_steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  elapsed_seconds INTEGER NOT NULL DEFAULT 0,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, workout_id, date)
);

-- Saved AI diet plans (one active plan per user per date).
CREATE TABLE IF NOT EXISTS diet_plans (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date       DATE NOT NULL,
  inputs     JSONB NOT NULL,
  plan       JSONB NOT NULL,
  model      TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS diet_plans_user_date_idx ON diet_plans (user_id, date, created_at DESC);

-- Dietary restrictions/allergies kept on the profile so the planner can use them every time.
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS allergies TEXT NOT NULL DEFAULT '';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS exclusions TEXT NOT NULL DEFAULT '';
ALTER TABLE password_resets ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();
CREATE INDEX IF NOT EXISTS password_resets_user_idx ON password_resets (user_id, created_at DESC);
