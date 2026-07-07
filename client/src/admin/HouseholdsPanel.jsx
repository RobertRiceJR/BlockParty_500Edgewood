import { useState } from 'react';
import { adminPut, adminDelete, adminPost } from './adminApi';
import { RSVP_OPTIONS } from '../constants';

function HouseholdRow({ household, onChange }) {
  const [form, setForm] = useState({
    name: household.name,
    rsvp: household.rsvp,
    adults: household.adults,
    kids_4_5: household.kids_4_5,
    kids_8_12: household.kids_8_12,
    kids_other: household.kids_other,
    notified: Boolean(household.notified),
  });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  function set(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function save() {
    setError(null);
    setBusy(true);
    const { ok, data } = await adminPut(`/api/admin/households/${household.id}`, form);
    setBusy(false);
    if (!ok) {
      setError(data?.error || 'Save failed.');
      return;
    }
    onChange();
  }

  async function toggleNotified() {
    setBusy(true);
    const { ok, data } = await adminPost(`/api/admin/households/${household.id}/toggle-notified`);
    setBusy(false);
    if (!ok) {
      setError(data?.error || 'Toggle failed.');
      return;
    }
    setForm((f) => ({ ...f, notified: Boolean(data.household.notified) }));
    onChange();
  }

  async function del() {
    if (!window.confirm(`Delete household "${household.name}"? This cannot be undone.`)) return;
    setBusy(true);
    const { ok, data } = await adminDelete(`/api/admin/households/${household.id}`);
    setBusy(false);
    if (!ok) {
      setError(data?.error || 'Delete failed.');
      return;
    }
    onChange();
  }

  return (
    <li className="admin-row">
      <div className="admin-row-grid">
        <input value={form.name} maxLength={40} onChange={set('name')} placeholder="Household name" />
        <select value={form.rsvp} onChange={set('rsvp')}>
          {RSVP_OPTIONS.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
        <input value={form.adults} type="number" min={0} max={20} onChange={set('adults')} placeholder="adults" />
        <input value={form.kids_4_5} type="number" min={0} max={20} onChange={set('kids_4_5')} placeholder="kids 4-5" />
        <input value={form.kids_8_12} type="number" min={0} max={20} onChange={set('kids_8_12')} placeholder="kids 8-12" />
        <input value={form.kids_other} type="number" min={0} max={20} onChange={set('kids_other')} placeholder="other kids" />
      </div>
      {error && <p className="form-error">{error}</p>}
      <div className="admin-row-actions">
        <button type="button" className="btn btn-primary" disabled={busy} onClick={save}>Save</button>
        <button
          type="button"
          className={`btn${form.notified ? ' btn-edit' : ' btn-cancel'}`}
          disabled={busy}
          onClick={toggleNotified}
        >
          {form.notified ? 'Notified ✓' : 'Not notified'}
        </button>
        <button type="button" className="btn btn-cancel" disabled={busy} onClick={del}>Delete</button>
      </div>
    </li>
  );
}

export default function HouseholdsPanel({ households, onChange }) {
  const sorted = [...households].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <ul className="admin-list">
      {sorted.map((h) => (
        <HouseholdRow key={h.id} household={h} onChange={onChange} />
      ))}
      {sorted.length === 0 && <p>No households yet.</p>}
    </ul>
  );
}
