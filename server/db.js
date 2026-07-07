const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = process.env.DB_PATH || './party.db';

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

// Migrations run on every boot; CREATE TABLE IF NOT EXISTS keeps them idempotent.
db.exec(`
  CREATE TABLE IF NOT EXISTS households (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    rsvp TEXT DEFAULT 'maybe',
    adults INT DEFAULT 0,
    kids_4_5 INT DEFAULT 0,
    kids_8_12 INT DEFAULT 0,
    kids_other INT DEFAULT 0,
    notified INT DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS cards (
    id INTEGER PRIMARY KEY,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    detail TEXT DEFAULT '',
    category TEXT NOT NULL CHECK(category IN
      ('food','drinks','setup','kids','games','safety','wildcard')),
    tier TEXT NOT NULL CHECK(tier IN ('host','anchor','open')),
    claimed_by TEXT,
    claim_note TEXT,
    emoji TEXT DEFAULT '',
    sort INT DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS schedule (
    id INTEGER PRIMARY KEY,
    time TEXT,
    title TEXT,
    note TEXT,
    sort INT
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );
`);

module.exports = { db, DB_PATH };
