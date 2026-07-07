require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs');
const { db, DB_PATH } = require('./db');
const { normalizeName, normalizeCount, normalizeNote, RSVP_VALUES } = require('./validate');
const { requireAdmin } = require('./adminAuth');
const adminRoutes = require('./adminRoutes');

console.log(`[block-party] SQLite DB in use: ${path.resolve(DB_PATH)}`);

const app = express();
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ ok: true, db: path.resolve(DB_PATH) });
});

app.get('/api/board', (req, res) => {
  const households = db
    .prepare('SELECT * FROM households ORDER BY created_at, id')
    .all();
  const cards = db.prepare('SELECT * FROM cards ORDER BY sort, id').all();
  const schedule = db.prepare('SELECT * FROM schedule ORDER BY sort, id').all();
  const settings = Object.fromEntries(
    db.prepare('SELECT key, value FROM settings').all().map((r) => [r.key, r.value])
  );
  res.json({ households, cards, schedule, settings });
});

// Upserts by normalized (trim, collapse whitespace, case-insensitive) household
// name so re-submitting the RSVP form updates the existing row instead of
// creating a duplicate household.
app.post('/api/rsvp', (req, res) => {
  const body = req.body || {};

  const name = normalizeName(body.name);
  if (!name) {
    return res.status(400).json({ error: 'Household name must be 1-40 characters.' });
  }

  const rsvp = RSVP_VALUES.includes(body.rsvp) ? body.rsvp : null;
  if (!rsvp) {
    return res.status(400).json({ error: 'RSVP must be yes, no, or maybe.' });
  }

  const adults = normalizeCount(body.adults);
  const kids_4_5 = normalizeCount(body.kids_4_5);
  const kids_8_12 = normalizeCount(body.kids_8_12);
  const kids_other = normalizeCount(body.kids_other);
  if ([adults, kids_4_5, kids_8_12, kids_other].some((n) => n === null)) {
    return res.status(400).json({ error: 'Headcounts must be whole numbers from 0 to 20.' });
  }

  const existing = db
    .prepare('SELECT id FROM households WHERE LOWER(name) = LOWER(?)')
    .get(name);

  let householdId;
  if (existing) {
    db.prepare(
      `UPDATE households
       SET name = ?, rsvp = ?, adults = ?, kids_4_5 = ?, kids_8_12 = ?, kids_other = ?
       WHERE id = ?`
    ).run(name, rsvp, adults, kids_4_5, kids_8_12, kids_other, existing.id);
    householdId = existing.id;
  } else {
    const result = db
      .prepare(
        `INSERT INTO households (name, rsvp, adults, kids_4_5, kids_8_12, kids_other)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(name, rsvp, adults, kids_4_5, kids_8_12, kids_other);
    householdId = result.lastInsertRowid;
  }

  const household = db.prepare('SELECT * FROM households WHERE id = ?').get(householdId);
  res.json({ household });
});

// Atomic claim: the UPDATE only touches the row if it is still unclaimed, so
// concurrent claimers on the same card race in SQLite and exactly one UPDATE
// reports changes = 1. Everyone else gets 0 rows changed -> 409.
app.post('/api/cards/:id/claim', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Invalid card id.' });
  }

  const card = db.prepare('SELECT * FROM cards WHERE id = ?').get(id);
  if (!card) {
    return res.status(404).json({ error: 'Card not found.' });
  }
  if (card.tier !== 'open') {
    return res.status(400).json({ error: 'This card is not open for claiming.' });
  }

  const body = req.body || {};
  const name = normalizeName(body.name);
  if (!name) {
    return res.status(400).json({ error: 'Name must be 1-40 characters.' });
  }

  let note = '';
  if (card.category === 'wildcard') {
    note = normalizeNote(body.note);
    if (note === null || note.length < 1) {
      return res
        .status(400)
        .json({ error: "Wildcard cards need a quick note about what you're bringing." });
    }
  } else if (card.category === 'food') {
    note = normalizeNote(body.note);
    if (note === null) {
      return res.status(400).json({ error: 'Note must be 60 characters or fewer.' });
    }
  }

  const result = db
    .prepare('UPDATE cards SET claimed_by = ?, claim_note = ? WHERE id = ? AND claimed_by IS NULL')
    .run(name, note || null, id);

  if (result.changes === 0) {
    return res.status(409).json({ error: 'Just got claimed!' });
  }

  const updated = db.prepare('SELECT * FROM cards WHERE id = ?').get(id);
  res.json({ card: updated });
});

app.use('/api/admin', requireAdmin, adminRoutes);

// Serve the built client. In dev the Vite server handles the page instead.
const distDir = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(distDir));
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'Not found' });
  }
  const indexHtml = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexHtml)) {
    return res
      .status(503)
      .send('Client not built yet — run "npm run build" (dev uses the Vite server).');
  }
  res.sendFile(indexHtml);
});

// Malformed JSON bodies otherwise hit Express's default handler, which
// answers with an HTML stack trace (leaking server paths). Answer JSON.
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed' || err instanceof SyntaxError) {
    return res.status(400).json({ error: "Couldn't read that request — mind trying again?" });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on our end.' });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`[block-party] listening on http://localhost:${PORT}`);
});
