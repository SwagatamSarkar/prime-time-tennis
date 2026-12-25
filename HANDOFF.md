# Handoff: Prime Time Tennis (start here in a fresh context)

Last updated Dec 25, 2026, after step E (cutscenes, slice 3.6). Read this, then `CLAUDE.md`, `docs/Tennis roadmap.md` ("Current order"), `docs/Prime Time Tennis independent review.md`, `docs/Prime Time Tennis flagship upgrade plan.md` and the top of `CHANGELOG.md`. Earlier handoff notes are in git history.

## Where things stand
The outside review (Dec 24) said not to start release 4. Done since: lob defence (PR #40), floating touch stick (PR #41), replay side view (PR #42), shot balance and v0.9.0 (PR #43), phone setup screen and portrait play (PR #44, step D), and the "short and clean" cutscenes (step E). Steps D and E are version 0.10.0.

## Next, in order (one branch and PR each)
1. **F** recorded CC0 sounds: hits per surface, slides, crowd bed, gasps and applause (upgrade plan, "Visuals and cutscenes"). `SAMPLE_PACK` in `src/audio.js` is empty. Read each licence on the source's page; rows in `ASSET_MANIFEST.md` and `public/assets/CREDITS.md`; keep the total to a few hundred KB.
2. **G** 3.7b venue signatures and crowd. **H** 3.8 laptop light and grade.

Release 4 waits for Sego's hand play.

## How Sego wants it done (Dec 25, 2026)
- Work through the phases, merge each PR yourself once every CI check is green, delete the merged branch, update the docs, and ping only when a fresh context is needed. End a phase with a handoff prompt.
- Sim changes are covered by that: record before and after numbers in the PR and CHANGELOG.
- Never push to `main`. Golf is frozen (bug fixes only; the shared plan's Status paragraph is the exception). Never touch the cricket repo.

## Owed by Sego (hand play, phone and laptop)
Does the stick feel right; does holding feel risky or just bad; is flat worth using; is lob still useful; does aiming pay; can you follow the ball; replay motion; do the cutscenes feel short and do they skip with one tap; frame rate (`?shadows=0` against `?shadows=1`); umpire calls, crowd and effects by ear; portrait serve view; gamepad.

## Known gaps
- Computer-v-computer winners are about 21% at Pro (plan target 25%).
- Lob may be weak: about as good as drop shots only.
- Figures' hands and faces are simple; the crowd reads as blocks from the match camera.
- The Gameplay and Classic serve views are still close (434 and 595 px against the 260 px cap).
- The intro aerial stays under the roof at roofed venues, so it shows the bowl rather than the skyline.

## Working notes that cost time before
- Order: sim changes, then baselines, then looks. A view change must not move `tools/fingerprints.mjs`.
- Browser tools: `npm run build && npx vite preview --port 5199`, stop it afterwards, and give `replayshots.cjs` and `mobile.cjs` up to 10 minutes. CI's phone job takes about 10 minutes.
- A shot name the director does not have stops the frame loop (black screen); `test/stage.test.js` now checks the names.
- `tools/cutshots.cjs` moves only a scene's clock; the ceremony and camera glide keep their own, so the tool sets them too.
- `tools/habits.mjs` with 100 matches takes several minutes; sweeps run faster split into parallel processes with `TUNE` set in each.
- A pushed commit cancels in-progress runs on the same PR: batch pushes.
