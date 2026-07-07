import { useCallback, useEffect, useRef, useState } from 'react';
import RsvpCard from './RsvpCard';
import ClaimCard from './ClaimCard';

// Constitution section order (one section per category).
const CATEGORY_ORDER = ['food', 'drinks', 'kids', 'games', 'setup', 'safety', 'wildcard'];

const SECTION_TITLES = {
  food: 'Food',
  drinks: 'Drinks',
  kids: 'Kids',
  games: 'Games',
  setup: 'Setup',
  safety: 'Safety',
  wildcard: 'Wildcard',
};

const STORAGE_KEY = 'bp_household_name';
const POLL_MS = 15000;

// A card is covered when someone real has it — the anchor "TBD" placeholder
// doesn't count until the admin fills in a name.
function isCovered(card) {
  return Boolean(card.claimed_by) && !card.claimed_by.startsWith('TBD');
}

export default function App() {
  const [board, setBoard] = useState(null);
  const [error, setError] = useState(null);
  const pollRef = useRef(null);

  const fetchBoard = useCallback(() => {
    return fetch('/api/board')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        setBoard(data);
        setError(null);
      })
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    fetchBoard();
    pollRef.current = setInterval(fetchBoard, POLL_MS);
    return () => clearInterval(pollRef.current);
  }, [fetchBoard]);

  function upsertHousehold(household) {
    setBoard((prev) => {
      if (!prev) return prev;
      const idx = prev.households.findIndex((h) => h.id === household.id);
      const households =
        idx === -1
          ? [...prev.households, household]
          : prev.households.map((h) => (h.id === household.id ? household : h));
      return { ...prev, households };
    });
  }

  function upsertCard(card) {
    setBoard((prev) => {
      if (!prev) return prev;
      const cards = prev.cards.map((c) => (c.id === card.id ? card : c));
      return { ...prev, cards };
    });
  }

  if (error && !board) {
    return (
      <main className="page">
        <p className="load-error">Couldn&apos;t load the board: {error}</p>
      </main>
    );
  }
  if (!board) {
    return (
      <main className="page">
        <p>Loading the board…</p>
      </main>
    );
  }

  const { cards, schedule, settings, households } = board;
  const prefillName = localStorage.getItem(STORAGE_KEY) || '';

  return (
    <main className="page">
      <h1>Block Party Board 🍧</h1>
      <p className="party-meta">
        {settings.party_date} · Block captain: {settings.block_captain}
      </p>

      <RsvpCard households={households} onSaved={upsertHousehold} />

      {CATEGORY_ORDER.map((category) => {
        const sectionCards = cards.filter((c) => c.category === category);
        if (sectionCards.length === 0) return null;
        const covered = sectionCards.filter(isCovered).length;
        return (
          <section key={category} className={`section section--${category}`}>
            <h2>
              {SECTION_TITLES[category]}{' '}
              <small>
                ({covered} of {sectionCards.length} covered)
              </small>
            </h2>
            <ul className="card-list">
              {sectionCards.map((card) => (
                <ClaimCard
                  key={card.slug}
                  card={card}
                  prefillName={prefillName}
                  onClaimed={upsertCard}
                  onConflict={fetchBoard}
                />
              ))}
            </ul>
          </section>
        );
      })}

      <section className="section">
        <h2>Schedule</h2>
        <ul className="schedule-list">
          {schedule.map((row) => (
            <li key={row.id}>
              <strong>{row.time}</strong> — {row.title}
              {row.note && (
                <>
                  <br />
                  <small>{row.note}</small>
                </>
              )}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
