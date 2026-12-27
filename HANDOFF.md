# Handoff: Prime Time Tennis (start here in a fresh context)

Last updated Dec 27, 2026, at 0.32.0. Read this, then `CLAUDE.md`, the "Freeze" section of `docs/Tennis roadmap.md` and the top of `CHANGELOG.md`. Earlier handoff notes are in git history.

## Start here
1. Check the live site shows the version in `package.json` (the deploy takes about 30 minutes after a merge), and that the merge commit is tagged.
2. **The one thing left: the crosscourt fix**, then tennis is frozen (bug fixes only). Always aiming crosscourt wins 75% of matches on Standard against 38% for not aiming (`docs/Slice 4.2 numbers.md`; sweep: `node tools/numbers/learn/sweep.mjs 150`). Those numbers are from Dec 26: measure again first. Find why crosscourt pays, try fixes, **give Sego before-and-after numbers and wait for the choice**. Then re-record `tools/fingerprints.baseline.json` and `tools/balance.baseline.json`, update the docs, release.
3. When it ships, mark tennis frozen in `README.md`, `PROJECT_STATE.md`, this file and the roadmap.

## Where things stand (0.30.0)
- From Sego's play test of 0.29.0 (Dec 27): camera too top-down, visuals felt worse than before, no Graphics switch on phones. Done in 0.30.0: a lower TV camera, the colourful crowd back, Low/Standard/High on every device (laptop High, phone Standard), new README pictures and link preview.
- **Sego has not yet played 0.30.0.** Open: the TV view on a real iPhone, frame rate and heat (above all High), whether the far player is big enough.
- Still true: players and their shadows are well behind cricket and golf. No more visual passes are planned; do not start one without Sego asking.
- If Sego asks for any visual change: **show before and after frames of the default in-match view first**, and say plainly when it is modest.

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
