import { useCallback, useEffect, useRef, useState } from 'react';
import RsvpCard from './RsvpCard';
import ClaimCard from './ClaimCard';
import StatusBanner from './StatusBanner';
import ReadinessMeter from './ReadinessMeter';
import SlideBanner from './SlideBanner';
import ScheduleStrip from './ScheduleStrip';
import { PopsicleLogo, WavyDivider, StreetSign } from './Decor';
import { isCovered } from './readiness';
import { CATEGORY_ORDER, SECTION_TITLES, SECTION_EMOJI, SECTION_ACCENTS } from './constants';

const STORAGE_KEY = 'bp_household_name';
const POLL_MS = 15000;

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
        <p className="loading-note">🍧 Loading the board…</p>
      </main>
    );
  }

  const { cards, schedule, settings, households } = board;
  const prefillName = localStorage.getItem(STORAGE_KEY) || '';
  // Day zero: nobody has claimed anything yet — every open card invites.
  const dayZero = !cards.some((c) => c.tier === 'open' && isCovered(c));

  return (
    <>
      <StatusBanner settings={settings} />
      <main className="page">
        <header className="board-header">
          <PopsicleLogo />
          <div className="board-header-text">
            <h1>Block Party Board</h1>
            <p className="party-meta">
              {settings.party_date}
              {settings.block_captain ? ` · Block captain: ${settings.block_captain}` : ''}
            </p>
          </div>
        </header>

        <ReadinessMeter cards={cards} households={households} />
        <SlideBanner households={households} cards={cards} />
        <RsvpCard households={households} onSaved={upsertHousehold} />

        {CATEGORY_ORDER.map((category) => {
          const sectionCards = cards.filter((c) => c.category === category);
          if (sectionCards.length === 0) return null;
          const covered = sectionCards.filter(isCovered).length;
          return (
            <section key={category} className={`board-section board-section--${category}`}>
              <WavyDivider color={SECTION_ACCENTS[category]} />
              <StreetSign
                title={SECTION_TITLES[category]}
                emoji={SECTION_EMOJI[category]}
                covered={covered}
                total={sectionCards.length}
                houseRule={category === 'food' ? '1 dish per household minimum 🍽' : null}
              />
              <ul className="card-list">
                {sectionCards.map((card) => (
                  <ClaimCard
                    key={card.slug}
                    card={card}
                    prefillName={prefillName}
                    dayZero={dayZero}
                    onClaimed={upsertCard}
                    onConflict={fetchBoard}
                  />
                ))}
              </ul>
            </section>
          );
        })}

        <section className="board-section board-section--schedule">
          <WavyDivider color="var(--orange)" />
          <StreetSign title="Schedule" emoji="⏰" covered={0} total={0} />
          <ScheduleStrip schedule={schedule} />
        </section>

        {settings.captain_phone && (
          <footer className="board-footer">
            <p className="board-footer-note">Questions → text the block captain</p>
            <a className="captain-chip" href={`tel:${settings.captain_phone}`}>
              📱 {settings.block_captain} · {settings.captain_phone}
            </a>
          </footer>
        )}
      </main>
    </>
  );
}
