import { useEffect, useState } from 'react';
import { postJson } from './api';
import { celebrate } from './celebrate';

const STORAGE_KEY = 'bp_household_name';

const RSVP_OPTIONS = [
  { value: 'yes', label: 'Yes!' },
  { value: 'maybe', label: 'Maybe' },
  { value: 'no', label: "Can't make it" },
];

const EMPTY_FORM = {
  name: '',
  rsvp: 'yes',
  adults: 1,
  kids_4_5: 0,
  kids_8_12: 0,
  kids_other: 0,
};

function clampCount(n) {
  if (Number.isNaN(n)) return 0;
  return Math.min(20, Math.max(0, n));
}

function Stepper({ label, value, onChange }) {
  return (
    <div className="stepper">
      <span className="stepper-label">{label}</span>
      <div className="stepper-controls">
        <button
          type="button"
          className="stepper-btn"
          onClick={() => onChange(clampCount(value - 1))}
          aria-label={`Decrease ${label}`}
        >
          −
        </button>
        <span className="stepper-value">{value}</span>
        <button
          type="button"
          className="stepper-btn"
          onClick={() => onChange(clampCount(value + 1))}
          aria-label={`Increase ${label}`}
        >
          +
        </button>
      </div>
    </div>
  );
}

export default function RsvpCard({ households, onSaved }) {
  const [storedName, setStoredName] = useState(() => localStorage.getItem(STORAGE_KEY) || '');
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const household = storedName
    ? households.find((h) => h.name.toLowerCase() === storedName.toLowerCase())
    : null;

  useEffect(() => {
    if (household && !editing) {
      setForm({
        name: household.name,
        rsvp: household.rsvp,
        adults: household.adults,
        kids_4_5: household.kids_4_5,
        kids_8_12: household.kids_8_12,
        kids_other: household.kids_other,
      });
    }
  }, [household, editing]);

  const showForm = !household || editing;

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const { ok, status, data } = await postJson('/api/rsvp', form);
    setSubmitting(false);
    if (!ok) {
      setError(data?.error || `Something went wrong (${status}).`);
      return;
    }
    localStorage.setItem(STORAGE_KEY, data.household.name);
    setStoredName(data.household.name);
    setEditing(false);
    onSaved(data.household);
    celebrate();
  }

  if (!showForm) {
    return (
      <section className="rsvp-card rsvp-card--done">
        <h2>You&apos;re in! 🎉</h2>
        <p className="rsvp-summary">
          <strong>{household.name}</strong> —{' '}
          {household.rsvp === 'yes'
            ? "we'll be there"
            : household.rsvp === 'maybe'
              ? 'maybe coming'
              : "can't make it"}
        </p>
        <p className="rsvp-counts">
          {household.adults} adult{household.adults === 1 ? '' : 's'}
          {household.kids_4_5 ? `, ${household.kids_4_5} kid(s) 4-5` : ''}
          {household.kids_8_12 ? `, ${household.kids_8_12} kid(s) 8-12` : ''}
          {household.kids_other ? `, ${household.kids_other} other kid(s)` : ''}
        </p>
        <button type="button" className="btn btn-edit" onClick={() => setEditing(true)}>
          Edit RSVP
        </button>
      </section>
    );
  }

  return (
    <section className="rsvp-card">
      <h2>{households.length === 0 ? 'Be the first RSVP on the block! 🍧' : 'Are you coming? 🍉'}</h2>
      <form onSubmit={submit}>
        <label className="field">
          <span>Household name</span>
          <input
            type="text"
            value={form.name}
            maxLength={40}
            required
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="e.g. The Rices"
          />
        </label>

        <div className="rsvp-options" role="radiogroup" aria-label="RSVP status">
          {RSVP_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className={`rsvp-option${form.rsvp === opt.value ? ' rsvp-option--active' : ''}`}
              onClick={() => setForm((f) => ({ ...f, rsvp: opt.value }))}
              aria-pressed={form.rsvp === opt.value}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <Stepper label="Adults" value={form.adults} onChange={(v) => setForm((f) => ({ ...f, adults: v }))} />
        <Stepper
          label="Kids 4-5"
          value={form.kids_4_5}
          onChange={(v) => setForm((f) => ({ ...f, kids_4_5: v }))}
        />
        <Stepper
          label="Kids 8-12"
          value={form.kids_8_12}
          onChange={(v) => setForm((f) => ({ ...f, kids_8_12: v }))}
        />
        <Stepper
          label="Other kids"
          value={form.kids_other}
          onChange={(v) => setForm((f) => ({ ...f, kids_other: v }))}
        />

        {error && <p className="form-error">{error}</p>}

        <div className="rsvp-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving…' : "I'm in!"}
          </button>
          {household && (
            <button type="button" className="btn btn-cancel" onClick={() => setEditing(false)}>
              Cancel
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
