import { useState } from 'react';
import { adminPut } from './adminApi';

function ScheduleRow({ row, onChange }) {
  const [form, setForm] = useState({
    time: row.time || '',
    title: row.title || '',
    note: row.note || '',
    sort: row.sort,
  });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  function set(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function save() {
    setError(null);
    setBusy(true);
    const { ok, data } = await adminPut(`/api/admin/schedule/${row.id}`, form);
    setBusy(false);
    if (!ok) {
      setError(data?.error || 'Save failed.');
      return;
    }
    onChange();
  }

  return (
    <li className="admin-row">
      <div className="admin-row-grid">
        <input value={form.time} maxLength={20} onChange={set('time')} placeholder="Time" />
        <input value={form.title} maxLength={80} onChange={set('title')} placeholder="Title" />
        <input value={form.sort} type="number" onChange={set('sort')} placeholder="sort" className="admin-input-sort" />
      </div>
      <input value={form.note} maxLength={140} onChange={set('note')} placeholder="Note" className="admin-input-wide" />
      {error && <p className="form-error">{error}</p>}
      <div className="admin-row-actions">
        <button type="button" className="btn btn-primary" disabled={busy} onClick={save}>Save</button>
      </div>
    </li>
  );
}

export default function SchedulePanel({ schedule, onChange }) {
  const sorted = [...schedule].sort((a, b) => a.sort - b.sort || a.id - b.id);
  return (
    <ul className="admin-list">
      {sorted.map((row) => (
        <ScheduleRow key={row.id} row={row} onChange={onChange} />
      ))}
    </ul>
  );
}
