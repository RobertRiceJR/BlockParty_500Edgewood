import { useCallback, useEffect, useState } from 'react';
import { getAdminPass, setAdminPass, adminGet } from './adminApi';
import { PopsicleLogo } from '../Decor';
import ReviewPanel from './ReviewPanel';
import CardsPanel from './CardsPanel';
import HouseholdsPanel from './HouseholdsPanel';
import SchedulePanel from './SchedulePanel';
import SettingsPanel from './SettingsPanel';

const TABS = [
  { key: 'review', label: 'Week-out review' },
  { key: 'cards', label: 'Cards' },
  { key: 'households', label: 'Households' },
  { key: 'schedule', label: 'Schedule' },
  { key: 'settings', label: 'Settings' },
];

export default function AdminApp() {
  const [authed, setAuthed] = useState(null); // null = checking
  const [passInput, setPassInput] = useState('');
  const [authError, setAuthError] = useState(null);
  const [checking, setChecking] = useState(false);
  const [tab, setTab] = useState('review');
  const [board, setBoard] = useState(null);
  const [boardError, setBoardError] = useState(null);

  useEffect(() => {
    if (!getAdminPass()) {
      setAuthed(false);
      return;
    }
    adminGet('/api/admin/ping').then(({ ok }) => setAuthed(ok));
  }, []);

  const fetchBoard = useCallback(() => {
    return fetch('/api/board')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        setBoard(data);
        setBoardError(null);
      })
      .catch((err) => setBoardError(err.message));
  }, []);

  useEffect(() => {
    if (authed) fetchBoard();
  }, [authed, fetchBoard]);

  async function submitPasscode(e) {
    e.preventDefault();
    setAuthError(null);
    setChecking(true);
    setAdminPass(passInput);
    const { ok } = await adminGet('/api/admin/ping');
    setChecking(false);
    if (ok) {
      setAuthed(true);
    } else {
      setAuthError('Incorrect passcode.');
      setAuthed(false);
    }
  }

  if (authed === null) {
    return (
      <main className="page">
        <p>Checking…</p>
      </main>
    );
  }

  if (!authed) {
    return (
      <main className="page admin-page">
        <header className="board-header">
          <PopsicleLogo size={34} />
          <div className="board-header-text">
            <h1>Admin 🔐</h1>
          </div>
        </header>
        <form onSubmit={submitPasscode} className="admin-passcode-form">
          <input
            type="password"
            value={passInput}
            onChange={(e) => setPassInput(e.target.value)}
            placeholder="Passcode"
            autoFocus
          />
          <button type="submit" className="btn btn-primary" disabled={checking}>
            {checking ? 'Checking…' : 'Enter'}
          </button>
        </form>
        {authError && <p className="form-error">{authError}</p>}
      </main>
    );
  }

  if (boardError && !board) {
    return (
      <main className="page">
        <p className="load-error">Couldn&apos;t load the board: {boardError}</p>
      </main>
    );
  }

  if (!board) {
    return (
      <main className="page">
        <p>Loading…</p>
      </main>
    );
  }

  return (
    <main className="page admin-page">
      <header className="board-header">
        <PopsicleLogo size={34} />
        <div className="board-header-text">
          <h1>Admin console 🛠️</h1>
        </div>
      </header>
      <nav className="admin-tabs">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            className={`btn admin-tab${tab === t.key ? ' admin-tab--active' : ''}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <div className="admin-tab-actions">
        <a className="btn btn-edit" href="/api/admin/export.csv" onClick={(e) => exportCsv(e)}>
          Export CSV
        </a>
        <a className="btn btn-edit" href="/api/admin/backup" onClick={(e) => downloadBackup(e)}>
          Download backup
        </a>
      </div>

      {tab === 'review' && <ReviewPanel cards={board.cards} onChange={fetchBoard} />}
      {tab === 'cards' && <CardsPanel cards={board.cards} onChange={fetchBoard} />}
      {tab === 'households' && <HouseholdsPanel households={board.households} onChange={fetchBoard} />}
      {tab === 'schedule' && <SchedulePanel schedule={board.schedule} onChange={fetchBoard} />}
      {tab === 'settings' && <SettingsPanel settings={board.settings} onChange={fetchBoard} />}
    </main>
  );
}

// The export endpoint requires the x-admin-pass header, so a plain <a href>
// navigation (no custom headers) would 401. Fetch it with the header instead
// and hand the browser a blob URL to download.
async function exportCsv(e) {
  e.preventDefault();
  const res = await fetch('/api/admin/export.csv', {
    headers: { 'x-admin-pass': getAdminPass() },
  });
  if (!res.ok) {
    window.alert('Export failed — try re-entering the passcode.');
    return;
  }
  const blob = await res.blob();
  triggerDownload(blob, 'export.csv');
}

// Same header-fetch dance for the full SQLite snapshot (a restorable .db file).
async function downloadBackup(e) {
  e.preventDefault();
  const res = await fetch('/api/admin/backup', {
    headers: { 'x-admin-pass': getAdminPass() },
  });
  if (!res.ok) {
    window.alert('Backup failed — try re-entering the passcode.');
    return;
  }
  const stamp = new Date().toISOString().slice(0, 10);
  const blob = await res.blob();
  triggerDownload(blob, `party-backup-${stamp}.db`);
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
