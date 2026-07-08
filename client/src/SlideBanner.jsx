// Hype, not a decision — the rental is committed.
export default function SlideBanner({ cards }) {
  const shadeCard = cards.find((c) => c.slug === 'shade-canopy');
  const shadeBy = shadeCard ? shadeCard.claimed_by : null;

  return (
    <section className="slide-banner" aria-label="Big slide announcement">
      <h2 className="slide-banner-title">The Big Slide is ON! 🛝</h2>
      <div className="slide-banner-chips">
        <span className="chip chip--lemon">🩱 swimsuits + towels + water shoes!</span>
        <span className="chip chip--mint">
          {shadeBy ? `⛺ shade pledged by ${shadeBy}` : '⛺ shade canopy still up for grabs!'}
        </span>
      </div>
    </section>
  );
}
