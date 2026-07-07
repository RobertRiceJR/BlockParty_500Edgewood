// Shared input validation for user-facing POST endpoints.
// Constitution: names trimmed + inner whitespace collapsed, 1-40 chars;
// counts clamped to 0-20 (out-of-range rejected, not silently clamped);
// notes max 60 chars.

function normalizeName(raw) {
  if (typeof raw !== 'string') return null;
  const normalized = raw.trim().replace(/\s+/g, ' ');
  if (normalized.length < 1 || normalized.length > 40) return null;
  return normalized;
}

function normalizeCount(raw) {
  if (raw === undefined || raw === null || raw === '') return 0;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 0 || n > 20) return null;
  return n;
}

// Returns '' for "no note supplied", null when the supplied note is invalid.
function normalizeNote(raw, maxLen = 60) {
  if (raw === undefined || raw === null) return '';
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (trimmed.length > maxLen) return null;
  return trimmed;
}

const CATEGORIES = ['food', 'drinks', 'setup', 'kids', 'games', 'safety', 'wildcard'];
const TIERS = ['host', 'anchor', 'open'];
const PARTY_STATUSES = ['on', 'rain-delay', 'rescheduled'];
const RSVP_VALUES = ['yes', 'no', 'maybe'];

// Generic short text: trim + collapse whitespace, bounded length.
// Unlike normalizeName, empty string is valid (e.g. optional detail/emoji).
function normalizeText(raw, maxLen) {
  if (raw === undefined || raw === null) return '';
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (trimmed.length > maxLen) return null;
  return trimmed;
}

function normalizeSlug(raw) {
  if (typeof raw !== 'string') return null;
  const slug = raw.trim().toLowerCase();
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 60) return null;
  return slug;
}

function normalizeSort(raw) {
  if (raw === undefined || raw === null || raw === '') return 0;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 0 || n > 100000) return null;
  return n;
}

module.exports = {
  normalizeName,
  normalizeCount,
  normalizeNote,
  normalizeText,
  normalizeSlug,
  normalizeSort,
  CATEGORIES,
  TIERS,
  PARTY_STATUSES,
  RSVP_VALUES,
};
