import { useState } from 'react';
import { adminPost, adminPut, adminDelete } from './adminApi';
import { CATEGORY_ORDER, TIERS } from '../constants';

function slugify(text) {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const EMPTY_NEW_CARD = {
  slug: '',
  title: '',
  detail: '',
  category: 'food',
  tier: 'open',
  emoji: '',
  claimed_by: '',
  claim_note: '',
  sort: 0,
};

function CardRow({ card, onChange }) {
  const [form, setForm] = useState({
    slug: card.slug,
    title: card.title,
    detail: card.detail || '',
    category: card.category,
    tier: card.tier,
    emoji: card.emoji || '',
    claimed_by: card.claimed_by || '',
    claim_note: card.claim_note || '',
    sort: card.sort,
  });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  function set(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function save() {
    setError(null);
    setBusy(true);
    const { ok, data } = await adminPut(`/api/admin/cards/${card.id}`, form);
    setBusy(false);
    if (!ok) {
      setError(data?.error || 'Save failed.');
      return;
    }
    onChange();
  }

  async function del() {
    if (!window.confirm(`Delete card "${card.title}"? This cannot be undone.`)) return;
    setBusy(true);
    const { ok, data } = await adminDelete(`/api/admin/cards/${card.id}`);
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
        <input value={form.emoji} maxLength={8} onChange={set('emoji')} placeholder="emoji" className="admin-input-emoji" />
        <input value={form.title} maxLength={80} onChange={set('title')} placeholder="Title" />
        <input value={form.slug} maxLength={60} onChange={set('slug')} placeholder="slug" />
        <select value={form.category} onChange={set('category')}>
          {CATEGORY_ORDER.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select value={form.tier} onChange={set('tier')}>
          {TIERS.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <input value={form.sort} type="number" onChange={set('sort')} placeholder="sort" className="admin-input-sort" />
      </div>
      <input value={form.detail} maxLength={140} onChange={set('detail')} placeholder="Detail line" className="admin-input-wide" />
      <div className="admin-row-grid">
        <input value={form.claimed_by} maxLength={40} onChange={set('claimed_by')} placeholder="Claimed by" />
        <input value={form.claim_note} maxLength={60} onChange={set('claim_note')} placeholder="Claim note" />
      </div>
      {error && <p className="form-error">{error}</p>}
      <div className="admin-row-actions">
        <button type="button" className="btn btn-primary" disabled={busy} onClick={save}>Save</button>
        <button type="button" className="btn btn-cancel" disabled={busy} onClick={del}>Delete</button>
      </div>
    </li>
  );
}

export default function CardsPanel({ cards, onChange }) {
  const [newCard, setNewCard] = useState(EMPTY_NEW_CARD);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);

  function setTitle(e) {
    const title = e.target.value;
    setNewCard((f) => ({
      ...f,
      title,
      slug: slugTouched ? f.slug : slugify(title),
    }));
  }

  function set(field) {
    return (e) => setNewCard((f) => ({ ...f, [field]: e.target.value }));
  }

  async function addCard(e) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const { ok, data } = await adminPost('/api/admin/cards', newCard);
    setBusy(false);
    if (!ok) {
      setError(data?.error || 'Could not add card.');
      return;
    }
    setNewCard(EMPTY_NEW_CARD);
    setSlugTouched(false);
    onChange();
  }

  const sorted = [...cards].sort((a, b) => a.sort - b.sort || a.id - b.id);

  return (
    <div>
      <form className="admin-card-new" onSubmit={addCard}>
        <h3>Add card</h3>
        <div className="admin-row-grid">
          <input value={newCard.emoji} maxLength={8} onChange={set('emoji')} placeholder="emoji" className="admin-input-emoji" />
          <input value={newCard.title} maxLength={80} onChange={setTitle} placeholder="Title" required />
          <input
            value={newCard.slug}
            maxLength={60}
            onChange={(e) => {
              setSlugTouched(true);
              setNewCard((f) => ({ ...f, slug: e.target.value }));
            }}
            placeholder="slug"
            required
          />
          <select value={newCard.category} onChange={set('category')}>
            {CATEGORY_ORDER.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select value={newCard.tier} onChange={set('tier')}>
            {TIERS.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <input value={newCard.sort} type="number" onChange={set('sort')} placeholder="sort" className="admin-input-sort" />
        </div>
        <input value={newCard.detail} maxLength={140} onChange={set('detail')} placeholder="Detail line" className="admin-input-wide" />
        {error && <p className="form-error">{error}</p>}
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Adding…' : 'Add card'}</button>
      </form>

      <ul className="admin-list">
        {sorted.map((card) => (
          <CardRow key={card.id} card={card} onChange={onChange} />
        ))}
      </ul>
    </div>
  );
}
