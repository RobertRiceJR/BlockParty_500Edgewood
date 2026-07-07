// Seed the real deck, schedule, and settings.
// SAFETY: refuses to run if cards already exist unless --reset is passed.
// --reset re-seeds cards, schedule, and settings but NEVER touches households.
const { db, DB_PATH } = require('./db');

const reset = process.argv.includes('--reset');

const existing = db.prepare('SELECT COUNT(*) AS c FROM cards').get().c;
if (existing > 0 && !reset) {
  console.error(
    `Seed refused: cards table already has ${existing} rows (DB: ${DB_PATH}).\n` +
    'Pass --reset to wipe and re-seed cards, schedule, and settings.\n' +
    'Households (real RSVPs) are never touched either way.'
  );
  process.exit(1);
}

// { slug, title, detail, category, tier, claimed_by, emoji }
const HOST = 'Robert';
const ANCHOR_TBD = 'TBD — direct ask';

const cards = [
  // ---- HOST tier: Robert has these covered ----
  { slug: 'grill-mains', emoji: '🔥', title: 'Grill + mains', detail: 'burgers, dogs, brats + buns & condiments', category: 'food', tier: 'host', claimed_by: HOST },
  { slug: 'big-inflatable-slide', emoji: '🛝', title: 'Big inflatable slide (booked!)', detail: '', category: 'kids', tier: 'host', claimed_by: HOST },
  { slug: 'water-play-zone', emoji: '💦', title: 'Water play zone', detail: 'hose + sprinklers', category: 'kids', tier: 'host', claimed_by: HOST },
  { slug: 'ice-drink-base', emoji: '🧊', title: 'Ice + drink base', detail: 'starter coolers + first ice load', category: 'drinks', tier: 'host', claimed_by: HOST },
  { slug: 'paper-goods', emoji: '🧻', title: 'Paper goods', detail: 'plates x2 headcount, utensils, napkins, cups + markers, spill kit', category: 'setup', tier: 'host', claimed_by: HOST },
  { slug: 'bubbles-chalk-supply', emoji: '🫧', title: 'Bubbles + chalk supply', detail: '', category: 'kids', tier: 'host', claimed_by: HOST },

  // ---- ANCHOR tier: direct asks, admin fills names later (5 max at 8 households) ----
  { slug: 'famous-dish', emoji: '⭐', title: 'Famous dish', detail: 'you know who you are', category: 'food', tier: 'anchor', claimed_by: ANCHOR_TBD },
  { slug: 'grill-master-2', emoji: '🍗', title: 'Grill master #2', detail: 'second grill: chicken / veggie', category: 'food', tier: 'anchor', claimed_by: ANCHOR_TBD },
  { slug: 'shade-canopy', emoji: '⛺', title: 'Shade canopy', detail: "food tables first; a second canopy if you've got one", category: 'setup', tier: 'anchor', claimed_by: ANCHOR_TBD },
  { slug: 'speaker-playlist', emoji: '🔊', title: 'Speaker + playlist', detail: 'family-friendly, takes requests', category: 'games', tier: 'anchor', claimed_by: ANCHOR_TBD },
  { slug: 'safety-lead', emoji: '🦺', title: 'Safety lead', detail: 'first aid kit at a visible spot + lost-kid point person, announced at kickoff', category: 'safety', tier: 'anchor', claimed_by: ANCHOR_TBD },

  // ---- OPEN tier: 22 claimable cards ≈ 8 households x 2.5 + slack ----
  // food
  { slug: 'cold-side-1', emoji: '🥗', title: 'Cold side dish', detail: 'potato/pasta salad, slaw — serves 10+', category: 'food', tier: 'open', claimed_by: null },
  { slug: 'cold-side-2', emoji: '🥗', title: 'Cold side dish', detail: 'potato/pasta salad, slaw — serves 10+', category: 'food', tier: 'open', claimed_by: null },
  { slug: 'hot-side-dish', emoji: '🍲', title: 'Hot side dish', detail: 'baked beans, mac & cheese, corn', category: 'food', tier: 'open', claimed_by: null },
  { slug: 'dessert-1', emoji: '🍰', title: 'Dessert', detail: 'cookies, brownies, cake — 2 dozen+', category: 'food', tier: 'open', claimed_by: null },
  { slug: 'dessert-2', emoji: '🍰', title: 'Dessert', detail: 'cookies, brownies, cake — 2 dozen+', category: 'food', tier: 'open', claimed_by: null },
  { slug: 'fruit-or-watermelon-tray', emoji: '🍉', title: 'Fruit or watermelon tray', detail: '', category: 'food', tier: 'open', claimed_by: null },
  // drinks
  { slug: 'bottled-water', emoji: '💧', title: 'Bottled water', detail: '2+ cases, more if hot', category: 'drinks', tier: 'open', claimed_by: null },
  { slug: 'juice-boxes', emoji: '🧃', title: 'Juice boxes', detail: 'kid count x2', category: 'drinks', tier: 'open', claimed_by: null },
  { slug: 'soda-variety', emoji: '🥤', title: 'Soda variety', detail: '3-4 twelve-packs', category: 'drinks', tier: 'open', claimed_by: null },
  { slug: 'ice-run-mid-party', emoji: '🧊', title: 'Ice run — mid-party', detail: 'on call, ~6 bags', category: 'drinks', tier: 'open', claimed_by: null },
  // setup
  { slug: 'setup-crew', emoji: '💪', title: 'Setup crew', detail: '2 hrs before start', category: 'setup', tier: 'open', claimed_by: null },
  { slug: 'teardown-crew', emoji: '🧹', title: 'Teardown crew', detail: 'last hour + final street sweep', category: 'setup', tier: 'open', claimed_by: null },
  { slug: 'trash-recycling-stations', emoji: '🗑', title: 'Trash + recycling stations', detail: 'bins, bags, own the mid-party bag swaps', category: 'setup', tier: 'open', claimed_by: null },
  { slug: 'tables-chairs-loan', emoji: '🪑', title: 'Tables + chairs loan', detail: 'a few folding tables + 10 extra chairs', category: 'setup', tier: 'open', claimed_by: null },
  // kids
  { slug: 'slide-watch-1', emoji: '🛝', title: 'Slide watch — shift 1', detail: 'one-hour shift, eyes on the slide', category: 'kids', tier: 'open', claimed_by: null },
  { slug: 'slide-watch-2', emoji: '🛝', title: 'Slide watch — shift 2', detail: 'one-hour shift, eyes on the slide', category: 'kids', tier: 'open', claimed_by: null },
  { slug: 'water-balloons', emoji: '🎈', title: 'Water balloons', detail: 'pre-filled + popped-shell pickup after', category: 'kids', tier: 'open', claimed_by: null },
  // games
  { slug: 'lawn-game', emoji: '🎯', title: 'Lawn game — bring it AND run it', detail: 'cornhole, ladder toss, giant Jenga...', category: 'games', tier: 'open', claimed_by: null },
  { slug: 'kids-race-mc', emoji: '🏁', title: "Kids' race series MC", detail: 'sack race, egg-and-spoon, tug-of-war (bring the rope)', category: 'games', tier: 'open', claimed_by: null },
  // safety
  { slug: 'sunscreen-bug-spray-table', emoji: '🧴', title: 'Sunscreen + bug spray table', detail: '', category: 'safety', tier: 'open', claimed_by: null },
  // wildcard
  { slug: 'wildcard-1', emoji: '🎁', title: `Wildcard "I've got something!"`, detail: '', category: 'wildcard', tier: 'open', claimed_by: null },
  { slug: 'wildcard-2', emoji: '🎁', title: `Wildcard "I've got something!"`, detail: '', category: 'wildcard', tier: 'open', claimed_by: null },
];

const schedule = [
  { time: '2:00 PM', title: 'Setup crew assembles', note: 'canopies, tables, grills, cones up', sort: 1 },
  { time: '4:00 PM', title: 'Kickoff!', note: 'welcome + safety lead announces lost-kid point', sort: 2 },
  { time: '4:30 PM', title: 'Food line opens', note: 'grills hot, sides and drinks out', sort: 3 },
  { time: '5:30 PM', title: "Kids' race series", note: 'sack race, egg-and-spoon, tug-of-war', sort: 4 },
  { time: '7:00 PM', title: 'Dessert + music hour', note: 'requests welcome', sort: 5 },
  { time: '8:00 PM', title: 'Teardown + street sweep', note: 'last hour crew — leave it cleaner than we found it', sort: 6 },
];

const settings = [
  ['party_date', '2026-08-29 TBD'],
  ['rain_date', 'TBD'],
  ['block_captain', 'Robert'],
  ['captain_phone', ''],
  ['party_status', 'on'],
  ['status_message', ''],
];

const insertCard = db.prepare(`
  INSERT INTO cards (slug, title, detail, category, tier, claimed_by, emoji, sort)
  VALUES (@slug, @title, @detail, @category, @tier, @claimed_by, @emoji, @sort)
`);
const insertScheduleRow = db.prepare(
  'INSERT INTO schedule (time, title, note, sort) VALUES (@time, @title, @note, @sort)'
);
const insertSetting = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');

const runSeed = db.transaction(() => {
  // NEVER touch households — real RSVPs live there.
  db.prepare('DELETE FROM cards').run();
  db.prepare('DELETE FROM schedule').run();
  db.prepare('DELETE FROM settings').run();

  cards.forEach((card, i) => insertCard.run({ ...card, sort: (i + 1) * 10 }));
  schedule.forEach((row) => insertScheduleRow.run(row));
  settings.forEach(([key, value]) => insertSetting.run(key, value));
});

runSeed();

const counts = {
  cards: db.prepare('SELECT COUNT(*) AS c FROM cards').get().c,
  open: db.prepare("SELECT COUNT(*) AS c FROM cards WHERE tier = 'open'").get().c,
  schedule: db.prepare('SELECT COUNT(*) AS c FROM schedule').get().c,
  settings: db.prepare('SELECT COUNT(*) AS c FROM settings').get().c,
  households: db.prepare('SELECT COUNT(*) AS c FROM households').get().c,
};
console.log(
  `Seeded ${counts.cards} cards (${counts.open} open), ` +
  `${counts.schedule} schedule rows, ${counts.settings} settings ` +
  `(households untouched: ${counts.households}) — DB: ${DB_PATH}`
);
