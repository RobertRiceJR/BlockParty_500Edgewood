import { useState } from 'react';
import { adminPost, adminDelete } from './adminApi';
import { CATEGORY_ORDER, SECTION_TITLES } from '../constants';

function ReviewRow({ card, onChange }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function cover() {
    const name = window.prompt(`Who's covering "${card.title}"?`);
    if (!name) return;
    setBusy(true);
    setError(null);
    const { ok, data } = await adminPost(`/api/admin/cards/${card.id}/cover`, { name });
    setBusy(false);
    if (!ok) {
      setError(data?.error || 'Could not cover this card.');
      return;
    }
    onChange();
  }

  async function cut() {
    if (!window.confirm(`Cut "${card.title}"? This deletes the card entirely.`)) return;
    setBusy(true);
    setError(null);
    const { ok, data } = await adminDelete(`/api/admin/cards/${card.id}`);
    setBusy(false);
    if (!ok) {
      setError(data?.error || 'Could not cut this card.');
      return;
    }
    onChange();
  }

  return (
    <li className={`card card--${card.category}`}>
      <div className="card-main">
        <span className="card-emoji">{card.emoji}</span>
        <div className="card-body">
          <p className="card-title">{card.title}</p>
          {card.detail && <p className="card-detail">{card.detail}</p>}
        </div>
      </div>
      {error && <p className="form-error">{error}</p>}
      <div className="admin-row-actions">
        <button type="button" className="btn btn-primary" disabled={busy} onClick={cover}>Cover it</button>
        <button type="button" className="btn btn-cancel" disabled={busy} onClick={cut}>Cut it</button>
      </div>
    </li>
  );
}

export default function ReviewPanel({ cards, onChange }) {
  const unclaimed = cards.filter((c) => c.tier === 'open' && !c.claimed_by);

  if (unclaimed.length === 0) {
    return <p>Every open card is covered. Nothing left to review 🎉</p>;
  }

  return (
    <div>
      <p className="admin-review-hint">
        These slots don&apos;t survive on &quot;someone will probably handle it.&quot; Cover each with a name, or cut it.
      </p>
      {CATEGORY_ORDER.map((category) => {
        const sectionCards = unclaimed.filter((c) => c.category === category);
        if (sectionCards.length === 0) return null;
        return (
          <section key={category} className={`section section--${category}`}>
            <h2>{SECTION_TITLES[category]}</h2>
            <ul className="card-list">
              {sectionCards.map((card) => (
                <ReviewRow key={card.id} card={card} onChange={onChange} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
