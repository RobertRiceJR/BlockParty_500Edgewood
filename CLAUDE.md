# Block Party Board

One-page mobile-first web app for a small neighborhood block party.
~8 households. Everyone arrives via a QR code on a paper flyer.

## Stack (fixed — do not substitute)
- Frontend: React + Vite
- Backend: Express (Node 20+)
- DB: SQLite via better-sqlite3, file at process.env.DB_PATH || './party.db'
  (production sets DB_PATH=/data/party.db on a Railway volume)
- One service: Express serves /api/* AND the built Vite dist/ as static files
- No ORM. No TypeScript unless I ask. Hand-written SQL.

## Hard scope rules (WON'T — never build these)
- No user accounts, auth, sessions, or magic links. Identity = a typed name.
- No SMS, email, or push notifications.
- No payments.
- No AI/chatbot features.
- No multi-event or multi-block generality. This is for ONE party.
- No photo uploads.
If a task seems to need one of these, stop and ask me instead.

## Product shape
- The board is grouped into sections, one per card category, in this order:
  food, drinks, kids, games, setup, safety, wildcard.
- Card categories are exactly: 'food','drinks','setup','kids','games',
  'safety','wildcard' (enforced with a CHECK constraint).
- Deck sizing principle: claimable (open-tier) cards ≈ households × 2.5.
  If the block skews small, the admin CUTS cards rather than letting the
  board sit mostly unclaimed. Never auto-generate more cards.
- Cards carry a short `detail` line for quantity targets and timing
  (e.g. "2+ cases, more if hot", "last hour + street sweep"). Render it
  small under the title.

## Design system: RETRO POPSICLE
- Vibe: 1970s ice-cream truck sticker sheet. Bright, bold, chunky, joyful.
- Background: cream (#FFF6E9). Ink: deep chocolate (#3B2A20).
- Popsicle palette: hot coral (#FF5D5D), orange crush (#FF9F1C),
  lemon (#FFD23F), mint (#2EC4B6), grape (#9B5DE5), sky (#4CC9F0).
- Category color mapping: food=coral, drinks=sky, setup=orange,
  kids=grape, games=mint, safety=lemon, wildcard=alternating palette.
- Shapes: big border-radius (16-24px), thick 3px ink borders,
  hard offset shadows (4px 4px 0 ink) — sticker style, no blur shadows.
- Type: 'Fredoka' (Google Fonts) for headings, 'Nunito' for body.
- Motion: springy micro-interactions, confetti on claim. Respect
  prefers-reduced-motion.
- Mobile-first: design at 390px. Tap targets >= 44px. Desktop is secondary.

## Quality bar
- Every feature ends with a manual verification step I can run.
- Concurrency: card claims must be atomic (single UPDATE ... WHERE
  claimed_by IS NULL, check changes count).
- Admin routes require header x-admin-pass matching process.env.ADMIN_PASS,
  checked server-side. The passcode must never appear in client code.
- ALL user input is validated server-side: names trimmed, inner whitespace
  collapsed, 1-40 chars; numeric counts clamped to 0-20; free-text notes
  max 60 chars. Reject out-of-range input with a 400 and a friendly message.
- Features that reference a specific card do it by `slug`, never by title.
- Git hygiene: all work on dev. One commit per work package (W1, W2A, ...)
  with that prefix in the message. Merge dev -> main only at release tag.
