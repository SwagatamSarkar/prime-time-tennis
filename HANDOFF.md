# Handoff: Prime Time Tennis (start here in a fresh context)

Last updated Dec 25, 2026, after 0.16.0 (step H and the tied hairstyles). Read this, then `CLAUDE.md`, `docs/Tennis roadmap.md` ("Current order"), `docs/Prime Time Tennis independent review.md`, `docs/Prime Time Tennis flagship upgrade plan.md` and the top of `CHANGELOG.md`. Earlier handoff notes are in git history.

## Where things stand
The outside review (Dec 24) said not to start release 4. Done since: lob defence (PR #40), floating touch stick (PR #41), replay side view (PR #42), shot balance and v0.9.0 (PR #43), phone setup screen (PR #44, step D), cutscenes (PR #45, step E), 0.10.0 with a docs pass (PR #46), recorded sounds (PR #47, step F, 0.11.0), Halle renamed to Leipzig (PR #48, 0.11.1), six venues (PR #49, F2, 0.12.0), six more (PR #50, F3, 0.13.0), the crowd with slam signatures (PR #51, step G, 0.14.0), fewer oohs with a new intro framing (PR #52, 0.14.1) High graphics (PR #53, step H, 0.15.0) and ponytails, buns and braids (0.16.0, engine v0.18.1).

**Venues:** 20, the four slams in `VENUES` and sixteen events in `EVENTS` (`src/courts.js`): 8 hard, 6 clay, 6 grass (a test holds the mix). Sego's choices: Belgrade is grass, not clay; Rio de Janeiro stands in place of Munich ("we already have one german city"), on grass to keep the mix. The slam tour and the daily match stay on the four slams. A renamed venue goes in `RENAMED` (`src/courts.js`) so old links and saved settings still work.

## Next (Sego, Dec 26, 2026): the iPhone fixes, before release 4
The order is in the roadmap, "Order from Dec 26, 2026". It replaces the R4a to R4e order in the next section, which is kept for the detail of those items.

## Next: release 4, in this order (roadmap "Release 4 order"; Sego, Dec 25, 2026)
1. **R4a** the net tape that flickers against the top of the net (Standard and High), and map pins too close to tap on a phone. **Start here.**
2. **R4b** skylines above the far stand (camera change: show frames first).
3. **R4c** visual polish from the backlog (wet courts, replay blur and depth of field, faces and hands, banners and screens, venue fly-down).
4. **R4d** balance: computer winners and the lob (**numbers first**).
5. **R4e** 4.1 tutorial, 4.2 learning opponents (**numbers first**), 4.3 career.

## How Sego wants it done (Dec 25, 2026)
- Work through the phases, merge each PR yourself once every CI check is green, delete the merged branch, update the docs, and ping only when a fresh context is needed. End a phase with a handoff prompt.
- Sim changes are covered by that: record before and after numbers in the PR and CHANGELOG.
- Never push to `main`. Golf is frozen (bug fixes only; the shared plan's Status paragraph is the exception). Never touch the cricket repo.

## Sego's hand play so far
**Phone, Dec 25 (before 0.14.1):** the recorded sounds are good. Too many oohs (fixed in 0.14.1). The opening cutscene did not look good: "only show the stadium with little of the backdrop" (read as the match intro, not the splash; changed in 0.14.1). **Ask Sego whether both are right now.**

**Laptop, new in 0.15.0:** Settings, Graphics, High: does it look better, and does play stay smooth?

**Still owed (phone and laptop):** does the stick feel right; does holding feel risky or just bad; is flat worth using; is lob still useful; does aiming pay; can you follow the ball; replay motion; do the cutscenes feel short and do they skip with one tap; frame rate (`?shadows=0` against `?shadows=1`, and the fuller crowd); how the crowd stands, claps and hushes; umpire calls by ear; portrait serve view; gamepad.

## Known gaps
- Skylines still do not show above the far stand from the match camera (asked for in the upgrade plan; it needs a camera change).
- The fuller crowd figures (four boxes each instead of one) have not been timed on a phone.
- On a phone the map pins sit closer than a thumb (Europe above all); the venue cards are the main way to choose.
- The newer venues have been seen only on software rendering: frame rate with their backdrops is unmeasured.
- The shared plan file (identical in all four repos) still says recorded sound and short cutscenes are left; it was not edited, since cricket is never touched from here.
- Computer-v-computer winners are about 21% at Pro (plan target 25%).
- Lob may be weak: about as good as drop shots only.
- Figures' hands and faces are simple; the crowd reads as blocks from the match camera.
- The Gameplay and Classic serve views are still close (434 and 595 px against the 260 px cap).
- With the roof shut (indoor venues, rain) the intro is seen from under it.

## Working notes that cost time before
- Frame time can be measured on the real GPU: headless Chromium with `--use-angle=metal --disable-gpu-vsync --disable-frame-rate-limit`, one `readPixels` a frame. Software GL (the tools' default) says nothing about speed.
- Upgrading the engine needs `npm install --allow-git=all github:...#vX.Y.Z` (npm 12 treats the upgrade as a nested git dependency), then `npm ci` to confirm.
- The engine tag `v0.17.0` is incomplete; use 0.17.1 or later. After an engine merge, check the content on `main` before tagging.
- Judge a backdrop with `VENUES=<id> node tools/venueshots.cjs` (dev server on 5199): landmarks hide behind the city ring or the score bug at top left.
- Order: sim changes, then baselines, then looks. A view change must not move `tools/fingerprints.mjs`.
- Browser tools: `npm run build && npx vite preview --port 5199`, stop it afterwards, and give `replayshots.cjs` and `mobile.cjs` up to 10 minutes. CI's phone job takes about 10 minutes.
- A shot name the director does not have stops the frame loop (black screen); `test/stage.test.js` now checks the names.
- `tools/cutshots.cjs` moves only a scene's clock; the ceremony and camera glide keep their own, so the tool sets them too.
- `tools/habits.mjs` with 100 matches takes several minutes; sweeps run faster split into parallel processes with `TUNE` set in each.
- A pushed commit cancels in-progress runs on the same PR: batch pushes.
