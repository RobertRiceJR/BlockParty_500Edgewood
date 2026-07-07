import { useState } from 'react';
import { adminPut } from './adminApi';
import { PARTY_STATUSES } from '../constants';

export default function SettingsPanel({ settings, onChange }) {
  const [form, setForm] = useState({
    party_date: settings.party_date || '',
    rain_date: settings.rain_date || '',
    block_captain: settings.block_captain || '',
    captain_phone: settings.captain_phone || '',
    party_status: settings.party_status || 'on',
    status_message: settings.status_message || '',
  });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  function set(field) {
    return (e) => {
      setSaved(false);
      setForm((f) => ({ ...f, [field]: e.target.value }));
    };
  }

  async function save(e) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const { ok, data } = await adminPut('/api/admin/settings', form);
    setBusy(false);
    if (!ok) {
      setError(data?.error || 'Save failed.');
      return;
    }
    setSaved(true);
    onChange();
  }

  return (
    <form className="admin-settings" onSubmit={save}>
      <label className="field">
        <span>Party date</span>
        <input value={form.party_date} maxLength={60} onChange={set('party_date')} />
      </label>
      <label className="field">
        <span>Rain date</span>
        <input value={form.rain_date} maxLength={60} onChange={set('rain_date')} />
      </label>
      <label className="field">
        <span>Block captain</span>
        <input value={form.block_captain} maxLength={60} onChange={set('block_captain')} />
      </label>
      <label className="field">
        <span>Captain phone</span>
        <input value={form.captain_phone} maxLength={60} onChange={set('captain_phone')} />
      </label>
      <label className="field">
        <span>Party status</span>
        <select value={form.party_status} onChange={set('party_status')}>
          {PARTY_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Status message</span>
        <input value={form.status_message} maxLength={140} onChange={set('status_message')} placeholder="e.g. Moved indoors to the Rices' garage" />
      </label>
      {error && <p className="form-error">{error}</p>}
      <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</button>
      {saved && !busy && <span className="admin-saved-tick"> Saved ✓</span>}
    </form>
  );
}
