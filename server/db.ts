import type { DatabaseSync as DatabaseSyncT } from 'node:sqlite';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

// node:sqlite'ı require ile yüklüyoruz: Vite/Vitest "node:" önekini tanımadığı için import'u bozuyor.
const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite') as typeof import('node:sqlite');

const SCHEMA = `
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS houses (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  invite_code TEXT NOT NULL UNIQUE,
  created_by  TEXT NOT NULL REFERENCES users(id),
  created_at  TEXT NOT NULL
);

-- Ev arkadaşları. user_id boşsa henüz hesabı bağlanmamış (davet koduyla sahiplenilebilir).
-- left_at doluysa evden ayrılmış; geçmiş harcamalarda adı görünsün diye silinmez.
CREATE TABLE IF NOT EXISTS members (
  id       TEXT PRIMARY KEY,
  house_id TEXT NOT NULL REFERENCES houses(id) ON DELETE CASCADE,
  user_id  TEXT REFERENCES users(id),
  name     TEXT NOT NULL,
  color    TEXT NOT NULL,
  left_at  TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS members_house_user ON members(house_id, user_id) WHERE user_id IS NOT NULL AND left_at IS NULL;

CREATE TABLE IF NOT EXISTS expenses (
  id         TEXT PRIMARY KEY,
  house_id   TEXT NOT NULL REFERENCES houses(id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  amount     INTEGER NOT NULL CHECK (amount > 0),
  category   TEXT NOT NULL,
  paid_by    TEXT NOT NULL REFERENCES members(id),
  date       TEXT NOT NULL,
  note       TEXT,
  bill_id    TEXT,
  bill_month TEXT
);

CREATE TABLE IF NOT EXISTS expense_splits (
  expense_id TEXT NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
  member_id  TEXT NOT NULL REFERENCES members(id),
  share      INTEGER NOT NULL CHECK (share >= 0),
  PRIMARY KEY (expense_id, member_id)
);

CREATE TABLE IF NOT EXISTS payments (
  id          TEXT PRIMARY KEY,
  house_id    TEXT NOT NULL REFERENCES houses(id) ON DELETE CASCADE,
  from_member TEXT NOT NULL REFERENCES members(id),
  to_member   TEXT NOT NULL REFERENCES members(id),
  amount      INTEGER NOT NULL CHECK (amount > 0),
  date        TEXT NOT NULL,
  note        TEXT
);

CREATE TABLE IF NOT EXISTS bills (
  id       TEXT PRIMARY KEY,
  house_id TEXT NOT NULL REFERENCES houses(id) ON DELETE CASCADE,
  title    TEXT NOT NULL,
  category TEXT NOT NULL,
  amount   INTEGER NOT NULL CHECK (amount > 0),
  due_day  INTEGER NOT NULL CHECK (due_day BETWEEN 1 AND 28),
  payer_id TEXT NOT NULL REFERENCES members(id),
  weights  TEXT NOT NULL,          -- JSON: { memberId: ağırlık }
  active   INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS chores (
  id            TEXT PRIMARY KEY,
  house_id      TEXT NOT NULL REFERENCES houses(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  frequency     TEXT NOT NULL,
  rotation      TEXT NOT NULL,     -- JSON: [memberId, ...]
  current_index INTEGER NOT NULL DEFAULT 0,
  last_done     TEXT,
  history       TEXT NOT NULL      -- JSON: [{ memberId, date }]
);

CREATE TABLE IF NOT EXISTS shopping_items (
  id         TEXT PRIMARY KEY,
  house_id   TEXT NOT NULL REFERENCES houses(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  qty        TEXT,
  added_by   TEXT NOT NULL REFERENCES members(id),
  done       INTEGER NOT NULL DEFAULT 0,
  done_by    TEXT REFERENCES members(id),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notes (
  id         TEXT PRIMARY KEY,
  house_id   TEXT NOT NULL REFERENCES houses(id) ON DELETE CASCADE,
  author_id  TEXT NOT NULL REFERENCES members(id),
  text       TEXT NOT NULL,
  created_at TEXT NOT NULL,
  pinned     INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS expenses_house ON expenses(house_id, date);
CREATE INDEX IF NOT EXISTS payments_house ON payments(house_id);
`;

export type DB = DatabaseSyncT;

export function openDb(file = process.env.DB_FILE ?? path.resolve('data', 'roommate.db')): DB {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(SCHEMA);
  return db;
}

/** Birden çok sorguyu tek işlemde çalıştırır; hata olursa hepsi geri alınır. */
export function tx<T>(db: DB, fn: () => T): T {
  db.exec('BEGIN');
  try {
    const out = fn();
    db.exec('COMMIT');
    return out;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}
