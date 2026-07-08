#!/usr/bin/env node
// Smoke test — boots the server against a throwaway seeded DB, exercises the
// load-bearing paths, and exits non-zero on any failure. Safe to run anytime:
// it never touches party.db or any real data. Run after a deploy or before a
// commit:  npm run smoke
//
// Covers: board fetch, RSVP round-trip, concurrent-claim race (atomicity),
// admin auth gate, and CSV formula-injection escaping. No dependencies beyond
// Node built-ins.
const { spawn } = require('child_process');
const os = require('os');
const path = require('path');
const fs = require('fs');

const ROOT = path.join(__dirname, '..');
const PORT = process.env.SMOKE_PORT || 3987;
const BASE = `http://localhost:${PORT}`;
const ADMIN_PASS = 'smoke-pass';
const DB_PATH = path.join(os.tmpdir(), `party-smoke-${process.pid}-${Date.now()}.db`);

const env = { ...process.env, DB_PATH, ADMIN_PASS, PORT: String(PORT) };
let server;
let failures = 0;

function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
  if (!ok) failures++;
}

function run(cmd, args) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { env, cwd: ROOT, stdio: 'inherit', shell: false });
    p.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} exited ${code}`))));
    p.on('error', reject);
  });
}

async function waitForHealth(timeoutMs = 10000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${BASE}/api/health`);
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('server did not become healthy in time');
}

async function post(pathname, body, headers = {}) {
  const res = await fetch(BASE + pathname, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

async function main() {
  // fresh seeded DB
  await run('node', ['server/seed.js']);

  server = spawn('node', ['server/index.js'], { env, cwd: ROOT, stdio: 'ignore', shell: false });
  server.on('error', (e) => {
    console.error('failed to start server:', e);
    process.exit(1);
  });
  await waitForHealth();

  // 1. board fetch
  const board = await (await fetch(`${BASE}/api/board`)).json();
  check('board fetch returns cards', Array.isArray(board.cards) && board.cards.length > 0,
    `${board.cards?.length} cards`);
  check('all cards ship unclaimed', board.cards.every((c) => !c.claimed_by),
    `${board.cards.filter((c) => c.claimed_by).length} pre-claimed`);

  // 2. RSVP round-trip
  const rsvp = await post('/api/rsvp', { name: 'Smoke House', rsvp: 'yes', adults: 2, kids: 3 });
  const board2 = await (await fetch(`${BASE}/api/board`)).json();
  const row = board2.households.find((h) => h.name === 'Smoke House');
  check('RSVP round-trip persists', rsvp.status === 200 && !!row && row.kids === 3,
    row ? `kids=${row.kids}` : 'no row');

  // 3. concurrent-claim race — exactly one winner
  const target = board.cards.find((c) => c.slug === 'grill-mains'); // a formerly-host card
  const racers = await Promise.all(
    Array.from({ length: 8 }, (_, i) =>
      post(`/api/cards/${target.id}/claim`, { name: `Racer ${i + 1}` })
    )
  );
  const wins = racers.filter((r) => r.status === 200).length;
  const losses = racers.filter((r) => r.status === 409).length;
  check('concurrent claim: exactly one winner', wins === 1 && losses === 7, `${wins}x200 / ${losses}x409`);

  // 4. admin auth gate
  const noPass = await fetch(`${BASE}/api/admin/ping`);
  const okPass = await fetch(`${BASE}/api/admin/ping`, { headers: { 'x-admin-pass': ADMIN_PASS } });
  check('admin 401 without passcode', noPass.status === 401, `got ${noPass.status}`);
  check('admin 200 with passcode', okPass.status === 200, `got ${okPass.status}`);

  // 5. CSV formula-injection escaping
  await post('/api/rsvp', { name: '=1+2 evil', rsvp: 'maybe', adults: 1, kids: 0 });
  const wild = board.cards.find((c) => c.category === 'wildcard');
  await post(`/api/cards/${wild.id}/claim`, { name: 'Formula Fan', note: '=HYPERLINK("http://x","y")' });
  const csvRes = await fetch(`${BASE}/api/admin/export.csv`, { headers: { 'x-admin-pass': ADMIN_PASS } });
  const csv = await csvRes.text();
  const badCell = /(^|,)"?=(?!')/m.test(csv) || /(^|,)=[^']/m.test(csv);
  const escaped = csv.includes("'=1+2 evil") && csv.includes(`'=HYPERLINK`);
  check('CSV escapes formula-shaped cells', escaped && !badCell,
    escaped ? 'both cells prefixed with apostrophe' : 'unescaped formula cell found');

  console.log(`\n${failures === 0 ? 'SMOKE PASS' : `SMOKE FAIL (${failures})`}`);
}

function cleanup() {
  if (server && !server.killed) {
    try { server.kill(); } catch {}
  }
  for (const suffix of ['', '-wal', '-shm']) {
    fs.rm(DB_PATH + suffix, { force: true }, () => {});
  }
}

main()
  .then(() => {
    cleanup();
    process.exit(failures === 0 ? 0 : 1);
  })
  .catch((err) => {
    console.error('smoke run error:', err.message);
    cleanup();
    process.exit(1);
  });
