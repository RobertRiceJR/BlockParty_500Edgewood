# TESTING.md — QE acceptance record

Two passes are recorded here: the original **W4** pass (2026-07-07) against the
tiered/age-band design, and the **W5** pass (2026-07-08) after the design
revision (single `kids` column, every card claimable) plus launch hardening
(boot migration, CSV formula escaping, admin backup, smoke suite).

Rows struck through were valid for W4 but describe behavior the W5 revision
removed on purpose — kept for the record, superseded below.

## W5 results (2026-07-08) — current design

Environment: Windows 10, Node 20+, built client served by `npm start` against
a fresh seeded scratch SQLite DB. Browser checks headless Chromium at 390×844.

| Check | Result | Evidence / notes |
|---|---|---|
| SMOKE | **PASS** | `npm run smoke`: board fetch (33 cards, 0 pre-claimed), RSVP round-trip (`kids` persists), 8-way concurrent-claim race (1×200 / 7×409), admin 401/200, CSV formula cells apostrophe-escaped. Runs on a throwaway DB, never touches real data. |
| MIGRATE-1 | **PASS** | Built an old-schema DB (`kids_4_5=1, kids_8_12=2, kids_other=3+…`), booted the server → `kids` column added and back-filled by summing (1+2+1 → 4). Second boot is a clean no-op (idempotent). First prod boot after deploy migrates the live volume automatically — do **not** delete `/data/party.db`. |
| RSVP-1 | **PASS** | Single Kids stepper: submitted name + 2 kids through the form → confirmation card "1 adult, 2 kids", `kids=2` on the server, meter 0% → 5% (1 yes / 8 × 40), survives reload and a fresh browser profile. |
| CLAIM-1 | **PASS** | Re-run on `grill-mains` — a **formerly-host** card, now claimable like every card. Shows "Claim it"; race gives exactly one winner; loser sees "Just got claimed!" and the board refreshes to the winner's name. |
| BANNER-1 | **PASS** | (Replaces HYPE-1.) Slide banner renders title + the two chips (swimsuits, shade canopy) and — by design — **no** big-kids headcount line; zero "8-12" strings anywhere in client/src, dist, or server UI code. |
| EXPORT-1 | **PASS** | Household columns now `household,rsvp,adults,kids,notified,created_at`; cards table unchanged; every row matches header width. **Formula escaping verified live**: `=EVIL()`, `=2+5+cmd\|calc`, `@SUM(A1:A9)`, `=HYPERLINK(...)` submitted through the public forms all export with a leading apostrophe — nothing in the file starts with `= + - @`. |
| BACKUP-1 | **PASS** | `GET /api/admin/backup`: 401 unauthed; authed returns a valid SQLite snapshot (`SQLite format 3` magic) that opens read-only with all rows present. The admin-console "Download backup" button downloads `party-backup-YYYY-MM-DD.db`. |
| MOBILE-1 | **PASS** | Re-swept at 390×844 (board incl. single Kids stepper, admin incl. the new backup button): zero horizontal overflow, zero tap targets under 44px. |
| VALID-1 | **PASS** | Unchanged battery still green (see W4 row). One case retired: ~~claiming a non-open (anchor/host) card → 400~~ — every card is claimable now, so that rejection no longer exists by design. |

## W4 results (2026-07-07) — original tiered design

Run date: 2026-07-07. Environment: Windows 10, Node 20+, built client served by
`npm start` (Express + static `dist/`) against a fresh seeded SQLite DB
(`DB_PATH` pointed at a throwaway file; the dev `party.db` was not touched).
Browser checks ran headless Chromium at 390×844 via Playwright.

| Check | Result | Evidence / notes |
|---|---|---|
| QR-1 | **PASS** | Built app via `npm start`; board fully rendered (8 sections, 33 cards) in **2.65 s** on an LTE profile (150 ms RTT, ~1.6 Mbps down, 4× CPU slowdown) — well under 5 s. |
| RSVP-1 | **PASS** | RSVP submitted through the form; confirmation card + meter 0% → 5% (matches formula: 1 yes / 8 × 40). Survives reload, and a fresh browser profile sees the row via `/api/board` — server-side persistence, not just localStorage. |
| CLAIM-1 | **PASS** (after fix) | 8 threads claimed the same card simultaneously: exactly 1× 200, 7× 409 `"Just got claimed!"`, DB keeps the winner. UX fix applied — see "Fixes" below. Loser's board refreshes to show the winner's name with the notice readable for ~4 s. |
| PERSIST-1 | **PASS** | Board JSON snapshotted, server killed hard, restarted → byte-identical board (4 households, 33 cards, 15 claims). Railway version below. |
| ADMIN-1 | **PASS** | `/api/admin/ping` and `/api/admin/export.csv`: 401 with no/wrong `x-admin-pass`, 200 with correct. Grepped `dist/` for the passcode string: absent (only the `bp_admin_pass` sessionStorage key name appears, which is not the secret). |
| ~~HYPE-1~~ | ~~PASS~~ | Superseded: the big-kids (8-12) headcount and age-band RSVP fields were removed in the W5 revision — see **BANNER-1** above. |
| STATUS-1 | **PASS** | `rain-delay` → ☔ RAIN CHECK! banner + status message; `rescheduled` + rain_date → 📅 NEW DATE! with the date; back to `on` → banner gone. |
| VALID-1 | **PASS** (after fix) | 301-char name, `adults=-5`, `adults=3.7`, `rsvp=banana`, whitespace-only name, 200-char claim note → all clean JSON 400s with friendly messages; nothing persisted (verified against `/api/board` after). Malformed-JSON fix applied — see below. *(The anchor-claim rejection case was retired in W5 — all cards claimable.)* |
| MOBILE-1 | **PASS** (after fix) | 9 views swept at 390×844 (board, claim form open, page bottom, admin login, all 5 admin tabs): zero horizontal overflow, zero tap targets under 44px. Admin inputs were 42px tall before the fix. |
| EXPORT-1 | **PASS** | CSV fetched with the admin header parses cleanly (every row matches its header width — spreadsheet-safe). Both tables present; cards include `detail` and `claim_note`; comma-containing fields quoted correctly. *(Column set changed in W5 — see the W5 EXPORT-1 row.)* |
| EMPTY-1 | **PASS** | Fresh seeded DB, zero RSVPs: 0% meter with "Just getting started — claim a card! 🍦", "Be the first RSVP on the block!", day-zero "Be the first to claim this!" invites. Reads intentional, not broken. |
| ABUSE-1 | **PASS** | Through the admin UI: unclaim a card, reassign it to another name, and edit a household's RSVP (count + status) — **1.6 s** scripted, ≈15–20 s by hand. Well under 30 s. |

## Fixes applied during the W4 pass

1. **`client/src/ClaimCard.jsx`** — the "Just got claimed! Refreshing…" notice
   was cleared the instant the refreshed board arrived with the winner's name,
   so on fast connections it flashed for milliseconds and was unreadable. It
   now stays up for 4 s on a timer.
2. **`server/index.js`** — a malformed JSON body hit Express's default error
   handler, which returned an HTML stack trace leaking server file paths.
   Added a JSON error handler: 400 with a friendly message for parse errors,
   500 JSON for anything unexpected.
3. **`client/src/styles.css`** — admin console inputs/selects rendered at 42px
   tall (charter floor is 44px). `min-height: 40px` → `44px` on
   `.admin-row-grid input/select` and `.admin-input-wide`.

## PERSIST-1, Railway edition (run this after deploying)

A local restart doesn't prove the volume is wired up — a **redeploy replaces
the container**, which is the real test:

1. Open `https://<your-app>.up.railway.app/api/health` and confirm the `db`
   path says `/data/party.db`. If it says `party.db` (relative), the `DB_PATH`
   env var is missing and your data is sitting on the ephemeral container
   disk — it will be wiped on the next deploy. Fix that first
   (`DB_PATH=/data/party.db`, volume mounted at `/data`).
2. On the live board, submit a test RSVP (e.g. "Persist Test") and claim one
   card with a name you'll recognize.
3. In the Railway dashboard → your service → Deployments → **⋮ → Redeploy**
   on the latest deployment (or push any trivial commit). Wait for the new
   deployment to go **Active**.
4. Hard-refresh the board. The test RSVP and the claim must still be there.
5. Clean up: admin console → Households → delete "Persist Test"; Cards →
   clear the test claim → Save.

## Re-running the suite

`npm run smoke` covers the load-bearing server paths automatically (throwaway
DB, safe anywhere, see PREPARTY.md). The browser rows above are reproducible
by hand: seed a scratch DB (`DB_PATH=<tmp>/qe.db node server/seed.js`), build
(`npm run build`), start (`DB_PATH=<tmp>/qe.db npm start`), then walk the
table. The concurrency checks are the only ones that genuinely need two
devices/tabs racing the same card.
