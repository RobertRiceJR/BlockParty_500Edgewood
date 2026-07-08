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
    kids INT DEFAULT 0,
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

// One-shot migration for DBs created before the age-band collapse: fold the
// three old kid columns into a single `kids` total. CREATE TABLE IF NOT EXISTS
// won't alter an existing table, so an already-deployed volume keeps the old
// shape and RSVP inserts (which now write `kids`) would fail without this.
// Guarded by column presence, so it's a no-op on fresh/already-migrated DBs.
const householdCols = db.prepare('PRAGMA table_info(households)').all().map((c) => c.name);
if (!householdCols.includes('kids') && householdCols.includes('kids_4_5')) {
  db.exec(`
    ALTER TABLE households ADD COLUMN kids INT DEFAULT 0;
    UPDATE households
       SET kids = COALESCE(kids_4_5, 0) + COALESCE(kids_8_12, 0) + COALESCE(kids_other, 0);
  `);
}

module.exports = { db, DB_PATH };
