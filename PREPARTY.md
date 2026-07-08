# PREPARTY.md — the day-of / week-of checklist

Run through this before the party (and the relevant parts after every deploy).
It's the difference between "the board just works" and "why is it 401ing at 3pm."

## After every deploy to Railway

1. **Confirm env vars are set** (Railway → your service → Variables):
   - `DB_PATH=/data/party.db` — without this, data sits on the ephemeral
     container disk and is wiped on the next deploy.
   - `ADMIN_PASS=<your real passcode>` — without this the admin console
     refuses *everyone* (fail-safe, but you'll be locked out too).
   - Volume mounted at `/data`.
2. **Check `/api/health`** — open `https://<your-app>.up.railway.app/api/health`.
   The `db` field must read `/data/party.db`. If it shows a relative
   `party.db`, `DB_PATH` didn't take — fix it before anyone RSVPs.
3. **Run the smoke test** against the code you just shipped:
   ```
   npm run smoke
   ```
   It boots a throwaway DB, exercises board load, RSVP, the concurrent-claim
   race, the admin gate, and CSV escaping, then cleans up. It never touches
   real data. Green = the build is sound. (It verifies the code/artifact, not
   the live instance — for the live instance, step 2 + eyeballing the board is
   the check.)

## Schema note (one-time, automatic)

The kids age-bands were collapsed into a single `kids` count. On boot, an older
database that still has `kids_4_5 / kids_8_12 / kids_other` gets a `kids` column
added and back-filled (summed) automatically — no manual migration. Fresh
databases already have the right shape.

## The night before

4. **Download a backup.** Admin console → **Download backup**. Saves a
   `party-backup-YYYY-MM-DD.db` — a full, restorable SQLite copy. If a bad
   edit or corruption happens, drop this in as `party.db` to roll back. Do this
   again the morning of, once RSVPs are final.
5. **Print the master roster.** Admin console → **Export CSV**, open it, and
   print it. This is your offline fallback: two tables — households (who's
   coming + headcounts) and cards (who's bringing/doing what). If Railway or
   the neighborhood wifi hiccups mid-party, you run the party off the paper.
6. **Week-out review pass.** Admin console → **Week-out review**: every
   uncovered card gets a name (Cover it) or gets Cut. Don't let slots ride on
   "someone will probably handle it."

## Day-of quick reference

- Rain call: Admin → Settings → **Party status** → `rain-delay` or
  `rescheduled` (+ set the rain date). The board shows a full-width banner.
- A claim went to the wrong person / needs undoing: Admin → Cards → clear
  **Claimed by** → Save, or reassign from the Week-out review tab.
- Someone can't find their RSVP: it's keyed by household name (case-insensitive).
  Re-submitting the same name edits the existing row, it doesn't duplicate.
