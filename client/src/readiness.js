// A card is covered when someone real has it — the anchor "TBD" placeholder
// doesn't count until the admin fills in a name.
export function isCovered(card) {
  return Boolean(card.claimed_by) && !card.claimed_by.startsWith('TBD');
}

// Constitution formula: claims fill 60 points, yes-RSVPs fill 40.
// RSVP denominator never drops below 8 households (the block on paper).
export function computeReadiness(cards, households) {
  const open = cards.filter((c) => c.tier === 'open');
  const claimed = open.filter(isCovered).length;
  const claimPart = open.length === 0 ? 0 : (claimed / open.length) * 60;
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
