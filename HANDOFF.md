# Handoff: Prime Time Tennis (start here in a fresh context)

Last updated Dec 26, 2026, after 0.16.3 (fixes 1 and 2 from the iPhone play, and link previews). Read this, then `CLAUDE.md`, `docs/Tennis roadmap.md` ("Order from Dec 26, 2026") and the top of `CHANGELOG.md`. Earlier handoff notes are in git history.

## Where things stand
The outside review (Dec 24) said not to start release 4. Done since: lob defence (PR #40), floating touch stick (PR #41), replay side view (PR #42), shot balance and v0.9.0 (PR #43), phone setup screen (PR #44, step D), cutscenes (PR #45, step E), 0.10.0 with a docs pass (PR #46), recorded sounds (PR #47, step F, 0.11.0), Halle renamed to Leipzig (PR #48, 0.11.1), six venues (PR #49, F2, 0.12.0), six more (PR #50, F3, 0.13.0), the crowd with slam signatures (PR #51, step G, 0.14.0), fewer oohs with a new intro framing (PR #52, 0.14.1) High graphics (PR #53, step H, 0.15.0) and ponytails, buns and braids (0.16.0, engine v0.18.1).

**Venues:** 20, the four slams in `VENUES` and sixteen events in `EVENTS` (`src/courts.js`): 8 hard, 6 clay, 6 grass (a test holds the mix). Sego's choices: Belgrade is grass, not clay; Rio de Janeiro stands in place of Munich ("we already have one german city"), on grass to keep the mix. The slam tour and the daily match stay on the four slams. A renamed venue goes in `RENAMED` (`src/courts.js`) so old links and saved settings still work.

## Next, in this order (Sego, Dec 26, 2026)
Done: fix 1, buttons (PR #56, 0.16.1: a second finger's tap, 44 px, pause scrolls from the top) and fix 2, court view only (0.16.2: no splash, intro or cutscenes; name card; larger on-court instructions). No sim changes in any fix.

1. **Fix 3, players look wooden. Sego approved the plan (Dec 26): build it.** View only, no sim change. Measured: 70% of swing time is on the move with feet locked in the swing pose (`glide.mjs`; `game.js` sets the swing pose up to 0.5 s early, so fix it in `stage.js` / `rigfigures.js`, not the sim); the planted foot slides at 49 to 59% of body speed running (cricket 14 to 37%) and 98% side-stepping; ready stance nearly still; swings turn only the torso. Plan: (a) legs keep stepping under the swing, then plant for contact; (b) stride and step rate follow ground speed, side step opens and closes; (c) split step as the opponent hits, weight shift; (d) hips turn and weight moves in swings, finish not over the face; (e) longer straighter stride, lean into starts, stops and turns. Leave the serve mostly alone. Frames and the three-game pose sheet tool: `test-output/fix3/` (git-ignored, on Sego's Mac; the harness reads cricket and golf, writes nothing there).
2. **Fix 4, stands and backdrop. Sego: "lower the stadium far side and thin out the stadium".** Prototype on local branch `proto/stadium` (not pushed, not for merge): `?bowl=low` or `open`, `?cam=stage`, `?set=1`. Frames in `test-output/stadium/stadium.jpg`: A today, B lowered and thinned with today's camera, C with the camera at 12 m and close scenery, D no end seats and shallower sides. **Waiting for Sego's choice; do not merge before it.** Why the camera matters: at 17 m the whole screen is below the horizon, so lower stands alone show no more scenery, a higher camera neither, and no sensible camera shows open sky; a backdrop has to be built close behind the ends, about 6 m tall. Still to do after the choice: rounder crowd figures, cricket-style variety per venue (far-end scenery, side stand shape, roof, trees, flags, one signature object, crowd mix) for all 20, the indoor venues, portrait, lights and roof on the new shape.
3. **4.1 tutorial and ball-machine practice.** Sego's words: a tutorial and ball-machine practice borrowing ideas from cricket's `modes/tutorial.js` and `modes/practice.js`; the tutorial teaches the stick, shot buttons, timing, holding for power, aiming and serving, one at a time, and can be skipped; a new player can serve and hold a five-shot rally by the end, on phone or laptop; no changes to match play; run all checks, show phone frames, list what could not be verified. With it: a web app manifest and offline support, and haptics on contact with an off setting (Android only). No code written yet.
4. A one-page playtest guide (like cricket's), then friends' playtest, 4.2 (**numbers first**), 4.3 with a copy-result for the daily match (like golf's).

Before more visuals after these: a phone frame-time budget, tested on Sego's phone. After release 4 the next visual effort goes on swings, footwork and player styles. No new venues; online play stays off. The older R4a to R4d items (net tape flicker, map pins, skylines, polish, balance) have no place in this order yet.

**A design idea for 4.1, not tried:** a pure `src/drill.js` that subclasses `Match` (own feed and point flow, a soft returning partner), so `game.js` is not edited and the fingerprints cannot move. Test it in node with a scripted new player (timing noise) for the five-shot rally. On Easy the sim swings by itself, so the tutorial should use `assist: 'standard'` to teach timing.

## How Sego wants it done (Dec 25, 2026)
- Work through the phases, merge each PR yourself once every CI check is green, delete the merged branch, update the docs, and ping only when a fresh context is needed. End a phase with a handoff prompt.
- Sim changes are covered by that: record before and after numbers in the PR and CHANGELOG.
- Never push to `main`. Golf is frozen (bug fixes only; the shared plan's Status paragraph is the exception). Never touch the cricket repo.

## Sego's hand play so far
**Phone, Dec 25 (before 0.14.1):** the recorded sounds are good. Too many oohs (fixed in 0.14.1). The opening cutscene did not look good: "only show the stadium with little of the backdrop" (read as the match intro, not the splash; changed in 0.14.1). **Ask Sego whether both are right now.**

**Laptop, new in 0.15.0:** Settings, Graphics, High: does it look better, and does play stay smooth?

**iPhone Safari, v0.15.0 (reported Dec 26):** the four fixes above; "Space to skip" printed over Sound and Menu; the flyover filled the screen with dark stadium structure; cutscenes don't look good; the on-court instructions were small and faint; no venue backdrops visible.

**Check with Sego on the phone after 0.16.2:** do buttons work with a thumb on the stick (not verified on real Safari); is the line-call review worth keeping now the other scenes are gone; is the change of ends clear with only a banner.

**Still owed (phone and laptop):** does the stick feel right; does holding feel risky or just bad; is flat worth using; is lob still useful; does aiming pay; can you follow the ball; replay motion; frame rate (`?shadows=0` against `?shadows=1`, and the fuller crowd); how the crowd stands, claps and hushes; umpire calls by ear; portrait serve view; gamepad.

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

## Working notes that cost time before
- Frame time can be measured on the real GPU: headless Chromium with `--use-angle=metal --disable-gpu-vsync --disable-frame-rate-limit`, one `readPixels` a frame. Software GL (the tools' default) says nothing about speed.
- Upgrading the engine needs `npm install --allow-git=all github:...#vX.Y.Z` (npm 12 treats the upgrade as a nested git dependency), then `npm ci` to confirm.
- The engine tag `v0.17.0` is incomplete; use 0.17.1 or later. After an engine merge, check the content on `main` before tagging.
- Judge a backdrop with `VENUES=<id> node tools/venueshots.cjs` (dev server on 5199): landmarks hide behind the city ring or the score bug at top left.
- Order: sim changes, then baselines, then looks. A view change must not move `tools/fingerprints.mjs`.
- Browser tools: `npm run build && npx vite preview --port 5199`, stop it afterwards, and give `replayshots.cjs` and `mobile.cjs` up to 10 minutes. CI's phone job takes about 10 minutes.
- A shot name the director does not have stops the frame loop (black screen); `test/stage.test.js` now checks the names.
- `tools/habits.mjs` with 100 matches takes several minutes; sweeps run faster split into parallel processes with `TUNE` set in each.
- A pushed commit cancels in-progress runs on the same PR: batch pushes.
- CDP `Input.dispatchTouchEvent`: a `touchEnd` lists the finger that **lifts**. Getting this backwards lifted the thumb and made a check pass for the wrong reason.
- `gh pr checks N` exits 8 while anything is pending. Read its exit code, not a filtered listing, before merging; delete a branch only after `gh pr view` says MERGED (deleting the branch of an open PR closes it).
- The phone pass does not cover a laptop layout: take a 1280x720 frame for anything placed along the bottom (the shot buttons are there too).
- CI's Linux fonts are wider than a Mac's: a card that fits one or two lines here can wrap there and cover a player. Try it with `font-family: Verdana` before pushing.
- The check tools pass `?cuts=off` so a line-call review resolves at once; without it an AI challenge can hide the controls just as a check taps (a failure that shows only now and then).
- A CI phone failure has its own frames: `gh run download <run id>`.
