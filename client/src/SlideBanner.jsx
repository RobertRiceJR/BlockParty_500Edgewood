import { isCovered } from './readiness';

// Hype, not a decision — the rental is committed.
export default function SlideBanner({ households, cards }) {
  const bigKids = households
    .filter((h) => h.rsvp === 'yes')
    .reduce((sum, h) => sum + (h.kids_8_12 || 0), 0);

  const shadeCard = cards.find((c) => c.slug === 'shade-canopy');
  const shadeBy = shadeCard && isCovered(shadeCard) ? shadeCard.claimed_by : null;

  return (
    <section className="slide-banner" aria-label="Big slide announcement">
      <h2 className="slide-banner-title">The Big Slide is ON! 🛝</h2>
      <p className="slide-banner-count">
        {bigKids === 0
          ? 'Big kids (8-12): RSVP below — it’s waiting for you!'
          : `${bigKids} big kid${bigKids === 1 ? '' : 's'} (8-12) signed up`}
      </p>
      <div className="slide-banner-chips">
        <span className="chip chip--lemon">🩱 swimsuits + towels + water shoes!</span>
        <span className="chip chip--mint">
          {shadeBy ? `⛺ shade pledged by ${shadeBy}` : '⛺ shade canopy still up for grabs!'}
        </span>
      </div>
    </section>
  );
}
