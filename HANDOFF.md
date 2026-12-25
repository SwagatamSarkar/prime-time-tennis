# Handoff: Prime Time Tennis (start here in a fresh context)

Last updated Dec 25, 2026, at v0.9.0. Read this, then `CLAUDE.md`, `docs/Tennis roadmap.md` ("Current order"), `docs/Prime Time Tennis independent review.md`, `docs/Prime Time Tennis flagship upgrade plan.md` and the top of `CHANGELOG.md`. Earlier handoff notes are in git history.

## Where things stand
The outside review (Dec 24) said not to start release 4. Done since: lob defence (PR #40), floating touch stick from Sego's phone test (PR #41), replay side view (PR #42), shot balance and v0.9.0.

## Next, in order (one branch and PR each)
1. **D, phone setup screen:** venue cards first, the map behind a button (at 844x390 the cards are hidden behind the map and the Play bar). Also from the review, portrait play: near sidelines outside the frame, two large courtside figures behind the stick and buttons.
2. **E, slice 3.6 cutscenes**, "short and clean": the table and rules under "Visuals and cutscenes" in the upgrade plan. No new acted animation, no sim change, no figure above the in-play size cap. Judge on frame sheets.
3. **F** recorded CC0 sounds (`SAMPLE_PACK` in `src/audio.js` is empty; licence read on the source's page, rows in `ASSET_MANIFEST.md` and `public/assets/CREDITS.md`).
4. **G** 3.7b venue signatures and crowd. **H** 3.8 laptop light and grade.

Release 4 waits for Sego's hand play.

## How Sego wants it done (Dec 25, 2026)
- Work through the phases, merge each PR yourself once every CI check is green, and ping only when a fresh context is needed.
- Sim changes are covered by that: record before and after numbers in the PR and CHANGELOG.
- Never push to `main`. Golf is frozen (bug fixes only; the shared plan's Status paragraph is the exception). Never touch the cricket repo.

## Owed by Sego (hand play, phone and laptop)
Does the stick feel right; does holding feel risky or just bad; is flat worth using; is lob still useful; does aiming pay; can you follow the ball; replay motion; frame rate (`?shadows=0` against `?shadows=1`); umpire calls, crowd and effects by ear; portrait serve view; gamepad.

## Known gaps
- Computer-v-computer winners are about 21% at Pro (plan target 25%).
- Lob may be weak: about as good as drop shots only.
- Figures' hands and faces are simple; the crowd reads as blocks from the match camera.

## Working notes that cost time before
- Order: sim changes, then baselines, then looks. A view change must not move `tools/fingerprints.mjs`.
- Browser tools: `npm run build && npx vite preview --port 5199`, stop it afterwards, and give `replayshots.cjs` and `mobile.cjs` up to 10 minutes. CI's phone job takes about 10 minutes.
- `tools/habits.mjs` with 100 matches takes several minutes; sweeps run faster split into parallel processes with `TUNE` set in each.
- A pushed commit cancels in-progress runs on the same PR: batch pushes.
