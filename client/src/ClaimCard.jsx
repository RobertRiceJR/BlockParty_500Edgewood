import { useEffect, useState } from 'react';
import { postJson } from './api';
import { celebrate } from './celebrate';
import { isCovered } from './readiness';

function claimText(card) {
  if (!card.claimed_by) return null;
  return card.claim_note ? `${card.claimed_by} — ${card.claim_note}` : card.claimed_by;
}

export default function ClaimCard({ card, prefillName, dayZero, onClaimed, onConflict }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [justClaimed, setJustClaimed] = useState(false);

  const isOpenTier = card.tier === 'open';
  const claimed = Boolean(card.claimed_by);
  const noteField =
    card.category === 'wildcard' ? 'required' : card.category === 'food' ? 'optional' : 'none';

  // Keep the "just got claimed" notice readable: on a fast connection the
  // refreshed board (with the winner's name) lands in milliseconds, so
  // clearing on claimed_by would blink the message away before anyone reads it.
  useEffect(() => {
    if (!conflict) return undefined;
    const t = setTimeout(() => setConflict(false), 4000);
    return () => clearTimeout(t);
  }, [conflict]);

  useEffect(() => {
    if (!justClaimed) return undefined;
    const t = setTimeout(() => setJustClaimed(false), 900);
    return () => clearTimeout(t);
  }, [justClaimed]);

  function openForm() {
    setName((prev) => prev || prefillName || '');
    setError(null);
    setOpen(true);
  }

  async function submit(e) {
    e.preventDefault();
    setError(null);
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Enter your name.');
      return;
    }
    if (noteField === 'required' && !note.trim()) {
      setError("Let neighbors know what you're bringing.");
      return;
    }

    setSubmitting(true);
    const { ok, status, data } = await postJson(`/api/cards/${card.id}/claim`, {
      name: trimmedName,
      note: noteField === 'none' ? undefined : note.trim(),
    });
    setSubmitting(false);

    if (status === 409) {
      setConflict(true);
      onConflict();
      return;
    }
    if (!ok) {
      setError(data?.error || 'Something went wrong.');
      return;
    }

    setJustClaimed(true);
    setOpen(false);
    onClaimed(data.card);
    celebrate();
  }

  const text = claimText(card);
  const covered = isCovered(card);

  return (
    <li className={`card card--${card.category}${claimed ? ' card--claimed' : ''}${justClaimed ? ' card--pop' : ''}`}>
      <div className="card-main">
        <span className="card-emoji">{card.emoji}</span>
        <div className="card-body">
          <p className="card-title">{card.title}</p>
          {card.detail && <p className="card-detail">{card.detail}</p>}
          {claimed && covered && <p className="card-claimed-by">✓ {text}</p>}
          {claimed && !covered && <p className="card-claimed-tbd">🤝 spoken for — name coming</p>}
        </div>
      </div>

      {isOpenTier && !claimed && !open && (
        <>
          {dayZero && <p className="card-invite">Be the first to claim this!</p>}
          <button type="button" className="btn btn-claim" onClick={openForm}>
            Claim it
          </button>
        </>
      )}

      {isOpenTier && !claimed && open && (
        <form className="claim-form" onSubmit={submit}>
          <input
            type="text"
            value={name}
            maxLength={40}
            placeholder="Your name"
            onChange={(e) => setName(e.target.value)}
            required
          />
          {noteField !== 'none' && (
            <input
              type="text"
              value={note}
              maxLength={60}
              placeholder={
                noteField === 'required'
                  ? 'What are you bringing?'
                  : 'e.g. Greek pasta salad — helps avoid three potato salads!'
              }
              onChange={(e) => setNote(e.target.value)}
              required={noteField === 'required'}
            />
          )}
          {error && <p className="form-error">{error}</p>}
          <div className="claim-form-actions">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Claiming…' : 'Confirm'}
            </button>
            <button type="button" className="btn btn-cancel" onClick={() => setOpen(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {conflict && <p className="card-conflict">Just got claimed! Refreshing…</p>}
    </li>
  );
}
