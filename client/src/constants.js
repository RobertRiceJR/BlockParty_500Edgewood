// Constitution section order (one section per category).
export const CATEGORY_ORDER = ['food', 'drinks', 'kids', 'games', 'setup', 'safety', 'wildcard'];

export const SECTION_TITLES = {
  food: 'Food',
  drinks: 'Drinks',
  kids: 'Kids',
  games: 'Games',
  setup: 'Setup',
  safety: 'Safety',
  wildcard: 'Wildcard',
};

export const SECTION_EMOJI = {
  food: '🌭',
  drinks: '🥤',
  kids: '🛝',
  games: '🎯',
  setup: '🛠️',
  safety: '🦺',
  wildcard: '🎁',
};

// Constitution color mapping (wildcard alternates per card in CSS).
export const SECTION_ACCENTS = {
  food: 'var(--coral)',
  drinks: 'var(--sky)',
  setup: 'var(--orange)',
  kids: 'var(--grape)',
  games: 'var(--mint)',
  safety: 'var(--lemon)',
  wildcard: 'var(--grape)',
};

export const TIERS = ['host', 'anchor', 'open'];

export const PARTY_STATUSES = ['on', 'rain-delay', 'rescheduled'];

export const RSVP_OPTIONS = ['yes', 'maybe', 'no'];
