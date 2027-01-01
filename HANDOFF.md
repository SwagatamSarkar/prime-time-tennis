# Handoff: Prime Time Tennis (start here in a fresh context)

**Jan 1, 2027: 0.38.0 (engine v0.27.0) adds smoother hands and feet, a taller court on upright phones and three tutorial lessons, on top of the 0.37.0 polish pass. Sego asked for both. See the top of `CHANGELOG.md`. The freeze below still holds after them. Not checked on a real phone.**

Last updated Dec 31, 2026, at 0.36.1 (0.36.0 added the Prime Time Games intro, `src/intro.js`, `?intro=on` to force it; 0.36.1 a new icon). Read this, then `CLAUDE.md`, the "Freeze" section of `docs/Tennis roadmap.md` and the top of `CHANGELOG.md`. Earlier handoff notes are in git history.

## Start here
**Tennis was reopened for 0.33.0 (Sego, Dec 28, 2026), then for 0.34.0 (faces), 0.34.1 (true-size players) and 0.35.0 (the stretched return, Dec 29), and is frozen again: bug fixes only.** Start no other work. If Sego reports something from playing, say what it would take before doing it.

1. Check the live site shows the version in `package.json` (the deploy takes about 30 minutes after a merge), and that the merge commit is tagged.
2. Merge one PR at a time and wait for its deploy: a second merge cancels the deploy in progress.

## Where things stand (0.36.1)
- 0.36.0 and 0.36.1 (Dec 31): the intro and new icons. Not checked on a phone.
- 0.35.0: players lunge and reach for wide, low and high balls (view only, `stretch` in `src/rigfigures.js`). Sego approved frames; not yet seen at full speed or on a phone. The title screen has a "NEW" line for it (`src/splash.js`): change or drop it at the next release. Ordinary swings still often miss the ball by about 0.8 m on screen (not changed).
- 0.34.3: players stay facing the net before the serve (view only). Sego to re-check from play; the step back was not checked on screen.
- 0.34.2: engine pin v0.23.0 (no change in looks or movement); the title screen says mobile is for casual play, with the version.
- 0.34.1: players true to life (about 1.69 to 1.97 m), narrower shoulders, a serve jump (view only). Not yet tried on a phone.
- 0.34.0: sculpted faces for players (view only). Not yet tried on a phone.
- 0.33.1: hair no longer pokes through the headbands (view only).
- 0.33.0: backdrops, the flyover, set breaks, meters, new figures and movement (CHANGELOG). It was built without a GPU, so frame rate and heat on a phone are the first things to check.
- Adding or changing a venue's backdrop: its entry in `src/venueplan.js`, a landmark in `src/landmarks.js`, then `tools/venuecards.cjs` for its card.
- 0.31.0: the crosscourt fix (`docs/Crosscourt numbers.md`). 0.32.0: players 16% larger and firmer shadows. 0.32.1: a banner.
- **Known, accepted by Sego at the merge:** `tools/sceneryhidden.cjs` fails at Rio at 844x390, clear and rain: 1 pixel changes when the scenery is hidden. It repeats. The other 238 venue, weather and screen cases are clean. The check is not in CI.
- **Not yet played by Sego:** 0.30.0 onwards on a real iPhone (the TV view, frame rate and heat), and whether Standard feels too easy. A scripted player that moves back to the middle and does not aim wins almost every Standard match.
- **If Sego reopens tennis:** the order is in the roadmap, "Third outside review".

## How Sego wants it done
- Merge each PR yourself once every CI check is green, delete the merged branch, tag, update the docs. Say when a fresh context is due and give the prompt.
- Sim changes: numbers first. Never push to `main`. Golf is frozen; engine changes must be opt-in. Never touch the cricket repo; compare on its live site only.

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
- Playwright for the browser tools is outside the repos: `PLAYWRIGHT=/Users/swagatamsarkar/Games/Repos/.tennis-tools/node_modules/playwright`. Frames for Sego go in `../tennis-before-after/`.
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
