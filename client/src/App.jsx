import { useEffect, useState } from 'react';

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

// A card is covered when someone real has it — the anchor "TBD — direct ask"
// placeholder doesn't count until the admin fills in a name.
function isCovered(card) {
  return Boolean(card.claimed_by) && !card.claimed_by.startsWith('TBD');
}

export default function App() {
  const [board, setBoard] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch('/api/board')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(setBoard)
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <main style={{ padding: 16 }}>Couldn&apos;t load the board: {error}</main>;
  if (!board) return <main style={{ padding: 16 }}>Loading the board…</main>;

  const { cards, schedule, settings } = board;

  return (
    <main style={{ padding: 16, maxWidth: 640, margin: '0 auto' }}>
      <h1>Block Party Board 🍧</h1>
      <p>
        {settings.party_date} · Block captain: {settings.block_captain}
      </p>

      {CATEGORY_ORDER.map((category) => {
        const sectionCards = cards.filter((c) => c.category === category);
        if (sectionCards.length === 0) return null;
        const covered = sectionCards.filter(isCovered).length;
        return (
          <section key={category}>
            <h2>
              {SECTION_TITLES[category]}{' '}
              <small>
                ({covered} of {sectionCards.length} covered)
              </small>
            </h2>
            <ul>
              {sectionCards.map((card) => (
                <li key={card.slug}>
                  {card.emoji} {card.title}
                  {card.claimed_by ? ` — ${card.claimed_by}` : ' — up for grabs'}
                  {card.detail && (
                    <>
                      <br />
                      <small>{card.detail}</small>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <section>
        <h2>Schedule</h2>
        <ul>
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
