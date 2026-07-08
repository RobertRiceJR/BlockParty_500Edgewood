const express = require('express');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { db } = require('./db');
const {
  normalizeName,
  normalizeCount,
  normalizeNote,
  normalizeText,
  normalizeSlug,
  normalizeSort,
  CATEGORIES,
  TIERS,
  PARTY_STATUSES,
  RSVP_VALUES,
} = require('./validate');
const { csvTable } = require('./csv');

const router = express.Router();

router.get('/ping', (req, res) => {
  res.json({ ok: true });
});

// ---- cards ----

function readCardBody(body, { partial } = {}) {
  const errors = [];
  const out = {};

  if (!partial || body.slug !== undefined) {
    out.slug = normalizeSlug(body.slug);
    if (!out.slug) errors.push('Slug must be lowercase letters, numbers, and hyphens.');
  }
  if (!partial || body.title !== undefined) {
    out.title = normalizeText(body.title, 80);
    if (out.title === null || out.title.length < 1) errors.push('Title must be 1-80 characters.');
  }
  if (!partial || body.detail !== undefined) {
    out.detail = normalizeText(body.detail, 140);
    if (out.detail === null) errors.push('Detail must be 140 characters or fewer.');
  }
  if (!partial || body.category !== undefined) {
    out.category = body.category;
    if (!CATEGORIES.includes(out.category)) errors.push(`Category must be one of: ${CATEGORIES.join(', ')}.`);
  }
  if (!partial || body.tier !== undefined) {
    out.tier = body.tier;
    if (!TIERS.includes(out.tier)) errors.push(`Tier must be one of: ${TIERS.join(', ')}.`);
  }
  if (!partial || body.emoji !== undefined) {
    out.emoji = normalizeText(body.emoji, 8);
    if (out.emoji === null) errors.push('Emoji must be 8 characters or fewer.');
  }
  if (!partial || body.claimed_by !== undefined) {
    const raw = normalizeText(body.claimed_by, 40);
    if (raw === null) errors.push('Claimed by must be 40 characters or fewer.');
    out.claimed_by = raw ? raw : null;
  }
  if (!partial || body.claim_note !== undefined) {
    const note = normalizeNote(body.claim_note);
    if (note === null) errors.push('Claim note must be 60 characters or fewer.');
    out.claim_note = note ? note : null;
  }
  if (!partial || body.sort !== undefined) {
    out.sort = normalizeSort(body.sort);
    if (out.sort === null) errors.push('Sort must be a whole number from 0 to 100000.');
  }

  return { out, errors };
}

router.post('/cards', (req, res) => {
  const { out, errors } = readCardBody(req.body || {});
  if (errors.length) return res.status(400).json({ error: errors[0] });

  const existing = db.prepare('SELECT id FROM cards WHERE slug = ?').get(out.slug);
  if (existing) return res.status(400).json({ error: 'A card with that slug already exists.' });

  const result = db
    .prepare(
      `INSERT INTO cards (slug, title, detail, category, tier, claimed_by, claim_note, emoji, sort)
       VALUES (@slug, @title, @detail, @category, @tier, @claimed_by, @claim_note, @emoji, @sort)`
    )
    .run(out);

  const card = db.prepare('SELECT * FROM cards WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ card });
});

router.put('/cards/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid card id.' });

  const card = db.prepare('SELECT * FROM cards WHERE id = ?').get(id);
  if (!card) return res.status(404).json({ error: 'Card not found.' });

  const { out, errors } = readCardBody(req.body || {}, { partial: true });
  if (errors.length) return res.status(400).json({ error: errors[0] });

  if (out.slug && out.slug !== card.slug) {
    const clash = db.prepare('SELECT id FROM cards WHERE slug = ? AND id != ?').get(out.slug, id);
    if (clash) return res.status(400).json({ error: 'A card with that slug already exists.' });
  }

  const merged = { ...card, ...out };
  db.prepare(
    `UPDATE cards SET slug=@slug, title=@title, detail=@detail, category=@category, tier=@tier,
     claimed_by=@claimed_by, claim_note=@claim_note, emoji=@emoji, sort=@sort WHERE id=@id`
  ).run({ ...merged, id });

  const updated = db.prepare('SELECT * FROM cards WHERE id = ?').get(id);
  res.json({ card: updated });
});

router.delete('/cards/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid card id.' });

  const result = db.prepare('DELETE FROM cards WHERE id = ?').run(id);
  if (result.changes === 0) return res.status(404).json({ error: 'Card not found.' });
  res.json({ ok: true });
});

// One-tap "Cover it" from the week-out review view: admin directly assigns a
// name, bypassing the public claim race check since only the admin acts here.
router.post('/cards/:id/cover', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid card id.' });

  const card = db.prepare('SELECT * FROM cards WHERE id = ?').get(id);
  if (!card) return res.status(404).json({ error: 'Card not found.' });

  const name = normalizeName((req.body || {}).name);
  if (!name) return res.status(400).json({ error: 'Name must be 1-40 characters.' });

  db.prepare('UPDATE cards SET claimed_by = ?, claim_note = NULL WHERE id = ?').run(name, id);
  const updated = db.prepare('SELECT * FROM cards WHERE id = ?').get(id);
  res.json({ card: updated });
});

// ---- households ----

router.put('/households/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid household id.' });

  const household = db.prepare('SELECT * FROM households WHERE id = ?').get(id);
  if (!household) return res.status(404).json({ error: 'Household not found.' });

  const body = req.body || {};
  const name = normalizeName(body.name);
  if (!name) return res.status(400).json({ error: 'Household name must be 1-40 characters.' });

  const rsvp = RSVP_VALUES.includes(body.rsvp) ? body.rsvp : null;
  if (!rsvp) return res.status(400).json({ error: 'RSVP must be yes, no, or maybe.' });

  const adults = normalizeCount(body.adults);
  const kids = normalizeCount(body.kids);
  if ([adults, kids].some((n) => n === null)) {
    return res.status(400).json({ error: 'Headcounts must be whole numbers from 0 to 20.' });
  }

  const notified = body.notified ? 1 : 0;

  db.prepare(
    `UPDATE households SET name=?, rsvp=?, adults=?, kids=?, notified=?
     WHERE id = ?`
  ).run(name, rsvp, adults, kids, notified, id);

  const updated = db.prepare('SELECT * FROM households WHERE id = ?').get(id);
  res.json({ household: updated });
});

router.delete('/households/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid household id.' });

  const result = db.prepare('DELETE FROM households WHERE id = ?').run(id);
  if (result.changes === 0) return res.status(404).json({ error: 'Household not found.' });
  res.json({ ok: true });
});

router.post('/households/:id/toggle-notified', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid household id.' });

  const household = db.prepare('SELECT * FROM households WHERE id = ?').get(id);
  if (!household) return res.status(404).json({ error: 'Household not found.' });

  const notified = household.notified ? 0 : 1;
  db.prepare('UPDATE households SET notified = ? WHERE id = ?').run(notified, id);
  const updated = db.prepare('SELECT * FROM households WHERE id = ?').get(id);
  res.json({ household: updated });
});

// ---- schedule ----

router.put('/schedule/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid schedule row id.' });

  const row = db.prepare('SELECT * FROM schedule WHERE id = ?').get(id);
  if (!row) return res.status(404).json({ error: 'Schedule row not found.' });

  const body = req.body || {};
  const time = normalizeText(body.time, 20);
  const title = normalizeText(body.title, 80);
  const note = normalizeText(body.note, 140);
  const sort = normalizeSort(body.sort);

  if (time === null) return res.status(400).json({ error: 'Time must be 20 characters or fewer.' });
  if (title === null || title.length < 1) return res.status(400).json({ error: 'Title must be 1-80 characters.' });
  if (note === null) return res.status(400).json({ error: 'Note must be 140 characters or fewer.' });
  if (sort === null) return res.status(400).json({ error: 'Sort must be a whole number from 0 to 100000.' });

  db.prepare('UPDATE schedule SET time=?, title=?, note=?, sort=? WHERE id=?').run(time, title, note, sort, id);
  const updated = db.prepare('SELECT * FROM schedule WHERE id = ?').get(id);
  res.json({ row: updated });
});

// ---- settings ----

const SETTINGS_TEXT_KEYS = ['party_date', 'rain_date', 'block_captain', 'captain_phone'];

router.put('/settings', (req, res) => {
  const body = req.body || {};
  const updates = {};

  for (const key of SETTINGS_TEXT_KEYS) {
    if (body[key] === undefined) continue;
    const value = normalizeText(body[key], 60);
    if (value === null) return res.status(400).json({ error: `${key} must be 60 characters or fewer.` });
    updates[key] = value;
  }

  if (body.party_status !== undefined) {
    if (!PARTY_STATUSES.includes(body.party_status)) {
      return res.status(400).json({ error: `party_status must be one of: ${PARTY_STATUSES.join(', ')}.` });
    }
    updates.party_status = body.party_status;
  }

  if (body.status_message !== undefined) {
    const msg = normalizeText(body.status_message, 140);
    if (msg === null) return res.status(400).json({ error: 'status_message must be 140 characters or fewer.' });
    updates.status_message = msg;
  }

  const upsert = db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  );
  const runUpdates = db.transaction(() => {
    for (const [key, value] of Object.entries(updates)) {
      upsert.run(key, value);
    }
  });
  runUpdates();

  const settings = Object.fromEntries(
    db.prepare('SELECT key, value FROM settings').all().map((r) => [r.key, r.value])
  );
  res.json({ settings });
});

// ---- export ----

router.get('/export.csv', (req, res) => {
  const households = db.prepare('SELECT * FROM households ORDER BY created_at, id').all();
  const cards = db.prepare('SELECT * FROM cards ORDER BY sort, id').all();

  let csv = 'HOUSEHOLDS\r\n';
  csv += csvTable(
    ['household', 'rsvp', 'adults', 'kids', 'notified', 'created_at'],
    households.map((h) => ({ ...h, household: h.name }))
  );
  csv += '\r\nCARDS\r\n';
  csv += csvTable(
    ['id', 'slug', 'title', 'detail', 'category', 'tier', 'claimed_by', 'claim_note', 'emoji', 'sort'],
    cards
  );

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="export.csv"');
  res.send(csv);
});

// ---- backup ----

// Full SQLite snapshot the host can download and keep. Unlike the CSV, this is
// a restorable copy (drop it in as party.db). better-sqlite3's .backup() runs
// the online-backup API, so it's consistent even with WAL writes in flight —
// we snapshot to a temp file, stream it, then clean up.
router.get('/backup', async (req, res) => {
  const stamp = new Date().toISOString().slice(0, 10);
  const tmpPath = path.join(
    os.tmpdir(),
    `party-backup-${stamp}-${process.pid}-${Date.now()}.db`
  );
  try {
    await db.backup(tmpPath);
  } catch (err) {
    console.error('backup failed:', err);
    return res.status(500).json({ error: 'Could not create backup.' });
  }

  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="party-backup-${stamp}.db"`);

  const cleanup = () => fs.unlink(tmpPath, () => {});
  const stream = fs.createReadStream(tmpPath);
  stream.on('error', () => {
    cleanup();
    if (!res.headersSent) res.status(500).json({ error: 'Could not read backup.' });
    else res.destroy();
  });
  res.on('close', cleanup);
  stream.pipe(res);
});

module.exports = router;
