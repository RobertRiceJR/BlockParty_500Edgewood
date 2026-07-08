// Every card is claimable now — covered simply means someone's name is on it.
export function isCovered(card) {
  return Boolean(card.claimed_by);
}

// Constitution formula: claims fill 60 points, yes-RSVPs fill 40.
// All cards count toward the claim part (no tiers gate claiming anymore).
// RSVP denominator never drops below 8 households (the block on paper).
export function computeReadiness(cards, households) {
  const claimed = cards.filter(isCovered).length;
  const claimPart = cards.length === 0 ? 0 : (claimed / cards.length) * 60;
  const yes = households.filter((h) => h.rsvp === 'yes').length;
  const rsvpPart = (yes / Math.max(households.length, 8)) * 40;
  return Math.min(100, Math.round(claimPart + rsvpPart));
}

export function readinessLabel(pct) {
  if (pct >= 100) return 'PARTY READY! 🎉';
  if (pct >= 75) return 'Almost ready';
  if (pct >= 50) return 'Halfway to party';
  if (pct >= 25) return 'Warming up';
  return 'Just getting started — claim a card! 🍦';
}
