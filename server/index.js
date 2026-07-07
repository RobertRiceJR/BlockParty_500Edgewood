const express = require('express');
const path = require('path');
const fs = require('fs');
const { db, DB_PATH } = require('./db');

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

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`[block-party] listening on http://localhost:${PORT}`);
});
