# Handoff: Prime Time Tennis (start here in a fresh context)

Last updated Dec 27, 2026, at 0.29.0. Read this, then `CLAUDE.md`, `docs/Tennis roadmap.md` ("Flagship freeze scope") and the top of `CHANGELOG.md`. Earlier handoff notes are in git history.

## Start here
1. Check the live site shows the version in `package.json`, and that the merge commit is tagged (create the tag if not).
2. Portrait framing (0.26.0) and player cards (0.27.0, `src/playercards.js`) are merged and live. Sego will check them on the iPhone later: **it does not block the next pass** (Sego, Dec 27, 2026).
2b. Kit contrast is done (0.28.0): second kits (`src/kits.js`), and Sego chose the silhouette crowd over a muted one. Sego has not checked 0.27.0 or 0.28.0 on the iPhone and will later.
2c. The rig sample is in (0.28.1): `?rig=new` draws the near player on the engine's `build: 'smooth'` (`figure/body.js`, v0.20.0). **Sego judges it; wait for that.** If clearly better: the rest of the rig (F1 to F4: everyone on it, officials too, knees, head and hair), then swings and footwork (frames first). If not: sharpness, then light, and drop or rethink the rig. Frames: `node tools/rigshots.cjs`; copies in `../tennis-before-after/rig/`.
2d. **Sego, Dec 27, 2026, after 0.28.1: go on with the planned passes and keep merging; Sego play-tests later.** Say when a fresh context is due and give the prompt. This does not settle the rig verdict (so F1 to F4 and swings wait) or the crosscourt choice. Order meanwhile: A, sharpness (done, 0.29.0), B, light, E, surroundings, then README screenshots and link preview. One PR a pass, merge once every check is green.
2e. 0.29.0: a phone starts on Standard and drops to Low if frames stay slow (`makeFrameWatch` in `src/graphics.js`, `dropToLow` in `src/main.js`). CI's phone checks pin `?quality=low`, so they do not run the phone default. Ask Sego to open the game with `?fps=1` and report the numbers.
3. Give Sego a handoff prompt when a fresh context is due.
4. Before and after frames for the card and pass 4 are in `../tennis-before-after/` (outside the repo).
5. The browser tools default to the cricket repo's Playwright. One is installed outside the repos: set `PLAYWRIGHT` to `/Users/swagatamsarkar/Games/Repos/.tennis-tools/node_modules/playwright`.

**Sego's play, Dec 26:** the camera seemed to zoom out (fixed in 0.24.1); "don't see much improvement in visuals yet" (the live site then had passes 1 and 2 only). Ask again after 0.25.0 is live, with before and after frames. Sego asked for the Grand Slam tour to have its own home tile again: done in 0.24.2 (`feat/slam-tile`, its own saved season under `tennis-slams`).

## Where things stand
The outside review (Dec 24) said not to start release 4. Done since: lob defence (PR #40), floating touch stick (PR #41), replay side view (PR #42), shot balance and v0.9.0 (PR #43), phone setup screen (PR #44, step D), cutscenes (PR #45, step E), 0.10.0 with a docs pass (PR #46), recorded sounds (PR #47, step F, 0.11.0), Halle renamed to Leipzig (PR #48, 0.11.1), six venues (PR #49, F2, 0.12.0), six more (PR #50, F3, 0.13.0), the crowd with slam signatures (PR #51, step G, 0.14.0), fewer oohs with a new intro framing (PR #52, 0.14.1) High graphics (PR #53, step H, 0.15.0) ponytails, buns and braids (0.16.0, engine v0.18.1), the four iPhone fixes (0.16.1 to 0.17.0) slice 4.1 (0.18.0), the restored stadium (0.19.0), opponents that learn (0.20.0) and the career season (0.21.0).

**Venues:** 20, the four slams in `VENUES` and sixteen events in `EVENTS` (`src/courts.js`): 8 hard, 6 clay, 6 grass (a test holds the mix). Sego's choices: Belgrade is grass, not clay; Rio de Janeiro stands in place of Munich ("we already have one german city"), on grass to keep the mix. The slam tour and the daily match stay on the four slams. A renamed venue goes in `RENAMED` (`src/courts.js`) so old links and saved settings still work.

## Next, in this order (Sego, Dec 26, 2026)
Done: fix 1, buttons (PR #56, 0.16.1); fix 2, court view only (PR #57, 0.16.2); link previews (PR #58, 0.16.3); fix 3, players move their feet (PR #59, 0.16.4, `src/gait.js`); fix 4, the open stadium, Sego's choice D (0.17.0, since undone in 0.19.0). No sim changes in any of them. The `proto/stadium` branch was deleted on Dec 27.

Done: 4.1 (0.18.0): the tutorial and practice (`src/drill.js`, a `Match` subclass, so `game.js` is untouched), offline play and the home-screen manifest, Android vibration.

Done: 4.2 (0.20.0): the computer learns where you aim (`src/learn.js`, `docs/Slice 4.2 numbers.md`); strength is `learn` in `DIFFICULTY` (`src/roster.js`).

**Freeze scope (Sego, Dec 26, 2026):** tennis is frozen after these, then bug fixes only.
1. ~~4.3, career season~~ done (0.21.0): `src/tour.js` (the calendar), `src/career.js` (records, challenges, save code, daily result), `src/careerui.js`.
1b. **Visual passes** (the order is now the roadmap's table). Pass 1 (title screen, crowd, light, bigger players) is 0.22.0; pass 2 (athletic build, engine v0.19.2; rackets) is 0.23.0; pass 3 (lines, surfaces, net, furniture, boards; `src/courtside.js`) is 0.24.0; pass 4 (`src/character.js`, light by time of day) is 0.25.0. Compare with cricket on its live site only. Sego: tennis shows players larger than cricket, so figure detail matters most; multiple passes are fine. After pass 4: new README screenshots (Sego asked).
2. **Crosscourt fix** after all the passes (moves the sim: **numbers first**, then wait for Sego; `docs/Slice 4.2 numbers.md`).
3. **Better swings and footwork** is pass D's motion half, before the crosscourt fix (view only; frames first).
4. The old visual-polish backlog is replaced by the passes. A phone frame-time budget is still owed, measured on Sego's phone.
Not in scope: 4.2b (styles that show), net tape flicker, map pins, skylines, new backdrops, the winners target, the lob.
- **Friends' playtest** whenever Sego finds people (none yet, Dec 26, 2026); the guide is `docs/PLAYTEST.md`. Nothing waits on it.

**Backdrops are back in scope** (Sego, Dec 27, 2026: pass E in the roadmap; our own player rigs stay). On Dec 26 they had been dropped: little of the backdrop shows in this game. Frames at Melbourne, Paris, Rio and Rome show no sky or skyline on the menu, in landscape play or in portrait; replays were not checked. The stands stay: **do not thin them again.** The default camera is framed on the court with no zoom during a point (0.24.1; Sego, Dec 26: "keep it focused on the court").

No new venues; online play stays off.

## How Sego wants it done (Dec 25, 2026)
- Work through the phases, merge each PR yourself once every CI check is green, delete the merged branch, update the docs, and ping only when a fresh context is needed. End a phase with a handoff prompt.
- Sim changes are covered by that: record before and after numbers in the PR and CHANGELOG.
- Never push to `main`. Golf is frozen (bug fixes only; the shared plan's Status paragraph is the exception). Never touch the cricket repo.

## Sego's hand play so far
**New in 0.25.0:** can you tell the venues apart; do day, dusk and night look right on the phone.

**New in 0.24.0:** can you follow the ball against the coloured boards; do the lines and net look clean on the phone.

**New in 0.23.0:** do the players look better up close and in replays.

**New in 0.22.0:** does the title screen open and close on the iPhone; do the crowd and players look better; does play stay smooth.

**Phone, Dec 25 (before 0.14.1):** the recorded sounds are good. Too many oohs (fixed in 0.14.1). The opening cutscene did not look good: "only show the stadium with little of the backdrop" (read as the match intro, not the splash; changed in 0.14.1). **Ask Sego whether both are right now.**

**Laptop, new in 0.15.0:** Settings, Graphics, High: does it look better, and does play stay smooth?

**iPhone Safari, v0.15.0 (reported Dec 26):** the four fixes above; "Space to skip" printed over Sound and Menu; the flyover filled the screen with dark stadium structure; cutscenes don't look good; the on-court instructions were small and faint; no venue backdrops visible.

**Check with Sego on the phone after 0.18.0:** can a new player finish the tutorial, and which lesson is hardest (timing and aim are the likely ones); is the lesson card in the way; does the home-screen icon work and does the game open with no signal; vibration needs an Android phone. **Still from 0.17.0:** do the players still look wooden; is the court big enough now, in landscape and portrait; frame rate with the fuller crowd back. And still from 0.16.2: do buttons work with a thumb on the stick (not verified on real Safari); is the line-call review worth keeping now the other scenes are gone; is the change of ends clear with only a banner.

**New in 0.21.0:** play a tournament of a career season; try the challenges (are any too hard or too easy?); copy the daily result and a save code on the iPhone, and paste the code back.

**New in 0.20.0:** on Standard or Pro, aim crosscourt for a while: does the opponent visibly lean, and is the line that says so noticed or too frequent?

**Still owed (phone and laptop):** does the stick feel right; does holding feel risky or just bad; is flat worth using; is lob still useful; does aiming pay; can you follow the ball; replay motion; frame rate (`?shadows=0` against `?shadows=1`, and the fuller crowd); how the crowd stands, claps and hushes; umpire calls by ear; portrait serve view; gamepad.

## Known gaps
- Far skylines (`skyline.js`) barely show from the match camera.
- On a phone the map pins sit closer than a thumb (Europe above all); the venue cards are the main way to choose.
- The newer venues have been seen only on software rendering: frame rate with their backdrops is unmeasured.
- The shared plan file (identical in all four repos) still says recorded sound and short cutscenes are left; it was not edited, since cricket is never touched from here.
- Computer-v-computer winners are about 21% at Pro (plan target 25%).
- Lob may be weak: about as good as drop shots only.
- Figures' hands and faces are simple; the crowd reads as blocks from the match camera.
- The Gameplay and Classic serve views are still close (434 and 595 px against the 260 px cap).

## Working notes that cost time before
- Comparing frames: start the match with `__tennis.start({ seed, human: -1 })` (a URL load draws a random seed), move any free camera before pausing (a paused frame does not move it), and never name files that differ only in case.
- `vite preview` refuses a second server for the same folder: a leftover one keeps serving. Run `node node_modules/vite/bin/vite.js preview` and stop it by its own process id.
- `tools/lib/cardcheck.cjs` projects the near half of the court and fails if the commentary card covers any of it; anything new placed over the court needs the same care.
- A browser check without `autostart` must load with `nosplash=1`, or the title screen covers the menu.
- For frames that look like the real game, run headless Chromium with `--use-angle=metal`; SwiftShader lost the context in `closeshots.cjs` ("Graphics are back" over every frame).
- `tools/mobile.cjs` leaves another camera chosen after its two-thumbs check; set `cfg.camera` before measuring anything after it.
- A figure is hidden with `f.show(false)`, not `f.root.visible`: the arms are outside the root.
- The home-screen Tutorial tile is first only for someone who has never played; `tools/smoke.cjs` sets `tennis-tutorial` so its keyboard walk starts on Quick match.
- A portrait frame is limited by width, so changing tilt barely changes size: `broadcastFrame` picks the lowest court that costs under 4% (`TALL_BOTTOM`).
- CI's phone pass took 14 minutes on Dec 26, not 10.
- Frame time can be measured on the real GPU: headless Chromium with `--use-angle=metal --disable-gpu-vsync --disable-frame-rate-limit`, one `readPixels` a frame. Software GL (the tools' default) says nothing about speed.
- Upgrading the engine needs `npm install --allow-git=all github:...#vX.Y.Z` (npm 12 treats the upgrade as a nested git dependency), then `npm ci` to confirm.
- The engine tag `v0.17.0` is incomplete; use 0.17.1 or later. After an engine merge, check the content on `main` before tagging.
- Judge a backdrop with `VENUES=<id> node tools/venueshots.cjs` (dev server on 5199): landmarks hide behind the city ring or the score bug at top left.
- Order: sim changes, then baselines, then looks. A view change must not move `tools/fingerprints.mjs`.
- Browser tools: `npm run build && npx vite preview --port 5199`, stop it afterwards, and give `replayshots.cjs` and `mobile.cjs` up to 10 minutes. CI's phone job takes about 20 minutes, and the deploy after a merge about 30.
- A shot name the director does not have stops the frame loop (black screen); `test/stage.test.js` now checks the names.
- `tools/habits.mjs` with 100 matches takes several minutes; sweeps run faster split into parallel processes with `TUNE` set in each.
- A pushed commit cancels in-progress runs on the same PR: batch pushes.
- CDP `Input.dispatchTouchEvent`: a `touchEnd` lists the finger that **lifts**. Getting this backwards lifted the thumb and made a check pass for the wrong reason.
- `gh pr checks N` exits 8 while anything is pending. Read its exit code, not a filtered listing, before merging; delete a branch only after `gh pr view` says MERGED (deleting the branch of an open PR closes it).
- The phone pass does not cover a laptop layout: take a 1280x720 frame for anything placed along the bottom (the shot buttons are there too).
- CI's Linux fonts are wider than a Mac's: a card that fits one or two lines here can wrap there and cover a player. Try it with `font-family: Verdana` before pushing.
- The check tools pass `?cuts=off` so a line-call review resolves at once; without it an AI challenge can hide the controls just as a check taps (a failure that shows only now and then).
- A CI phone failure has its own frames: `gh run download <run id>`.
