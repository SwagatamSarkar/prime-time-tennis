# Project State: Prime Time Tennis

**Current version:** app v0.21.0 (engine pin v0.18.1). R1 and R2 are built; R3 has menu, replays, commentary, crowd and umpire calls, twenty venues (8 hard, 6 clay, 6 grass); the splash and the cutscenes were removed in 0.16.2 (Sego, Dec 26); the recorded sounds (step F) are in and Sego found them good on a phone (Dec 25); the crowd and slam signatures (step G) are in; 3.8 laptop polish is in (0.15.0); slice 4.1 (tutorial, practice, offline, vibration) is in (0.18.0); slice 4.2 is in for learning where you aim (0.20.0), not for distinct styles; slice 4.3 (career season, challenges, records, save code, daily result) is in (0.21.0). The outside review of Dec 24 put release 4 on hold: what is left before the freeze is in `docs/Tennis roadmap.md`, "Flagship freeze scope". No release gate is closed until Sego's hand play.
**Goal:** a TV-broadcast-style 3D tennis game for personal play, in the browser (Vite + Three.js), on the shared Prime Time engine (`@prime-time/engine`, pinned by tag in `package.json`), brought to cricket's standard.
**Owner:** Sego. A hobby project, all rights reserved (`LICENSE`). Players and venues are fictional (generic names, no real logos).

## How to resume in a fresh context
1. Read `HANDOFF.md`, then this file, `QUICKSTART.md`, `CLAUDE.md`, the top of `CHANGELOG.md`, and the roadmap.
2. `npm install --allow-git=all && npm test` (159 pass).
3. Skim `src/main.js` (browser side), `src/game.js` (the pure sim) and the module you will change.
4. A sim change moves the fingerprints: put before and after numbers in the PR and CHANGELOG (Sego, Dec 25, 2026: merge without asking once CI is green).

## Architecture
Pure (no three.js, no DOM, seeded through the engine's `core/rng.js`, fixed step 120 Hz, tested): `physics.js` (ball flight, spin, bounce by surface, shot solver), `rules.js` (scoring, tie-breaks, win probability, pressure), `game.js` (the `Match` sim, the AI, the human-error model, challenges, `simulate`), `tour.js` (the career season), `career.js` (records, challenges, the daily result, the save code; `careerui.js` draws its screens), `learn.js` (the computer's memory of where a human aims, singles only), `courts.js` (venues, surfaces), `roster.js` (16 players, difficulty), `look.js`, `graphics.js` (which tier runs, High's shadow, exposure and post settings), `shareplay.js`, `states.js`, `drill.js` (the tutorial and ball machine: a `Match` with its own feed and point flow), `level.js` (the one difficulty setting, the timing word, the landing point), `commentary.js` (caller and analyst lines from events, the score and the stats; Off, Key moments, Full; no repeat in a set).
View only (the sim never reads them): `view.js` (arena: stands, roof, crowd), `gait.js` (pure: where the players' feet are planted), `skyline.js`, `rigfigures.js` (figures on the engine rig, posed from key frames, with a level of detail per role and tier: `figureLods` in `stage.js`; the ball is `ball.js`), `stage.js` (per-frame staging), `director.js` (camera shots and modes: broadcast, gameplay, classic, replay), `replaymode.js` (replay pace, camera choice and the side view's framing), `touchstick.js` (the floating thumb stick's maths), `scenes.js` (cutscene lengths, the wipe, the changeover's stat), `broadcastcam.js` (the pure maths of the still Broadcast camera), `broadcast.js` (TV graphics, the caption and the two-line commentary card), `aids.js` (landing marker, contact ring, timing word), `audio.js` (the sample pack and the synth fallbacks), `footwork.js` (slides and squeaks, pure).
Venues: `courts.js` holds `VENUES` (the four slams: the Grand Slam tour and the daily match use only these) and `EVENTS` (sixteen circuit events, generic names; `ALL_VENUES` is both); `crowdacts.js` (pure) says when the seated figures stand, clap and hush; `venuemap.js` (pure) is the picker's world map and region views.
`drillview.js` (the ring to walk to, the ball machine), `drillui.js` (the lesson card), `sw.template.js` (offline; `vite.config.js` writes `dist/sw.js`).
The menu screens, key rules and venue cards (`menuscreens.js`) are pure too. Browser: `main.js` (loop, input incl. touch stick, gamepad via the engine's `core/pad.js`, `body.touch` phone layout in `index.html`, screens, cutscenes, quality tiers and High's post chain (the engine's `render/post.js`); debug hook `window.__tennis` with `m`, `state`, `tier`, `camera`, `until(fn)`, `step(n)`), `index.html` (HUD and menu).

| Tool | What it does |
| --- | --- |
| `tools/determinism.mjs`, `tools/fingerprints.mjs` | pure node sim checks; they share `tools/lib/scripted.mjs` (a whole AI-vs-AI match with an event trace) |
| `tools/numbers/*.mjs` | read-only measurement scripts behind the "bring numbers first" rule (a scripted human against the AI with timing error, quality by timing, flight and serve times, ball size on screen; for 1.5 the power curve, the serve grid, hold time and `holdplay.mjs` for the built hold); copy `win.mjs` for a new question. Report only, not in CI |
| `tools/balance.mjs` | point statistics for seeded matches; `--check` compares with `tools/balance.baseline.json` (CI, sim job), `--update` re-records; the human-like scripted player and sweeps are in `tools/numbers/bal/` |
| `tools/habits.mjs` (`tools/lib/habits.mjs`) | scripted players that keep one habit; `--check` in CI |
| `tools/smoke.cjs`, `tools/mobile.cjs`, `tools/lookshots.cjs`, `tools/motionshots.cjs` | browser checks with Playwright (not a dependency; `PLAYWRIGHT` env); `motionshots` crops each stroke as it plays into a strip of frames |
| `tools/venueshots.cjs` | backdrop sheet: the skyline at three angles and a frame from outside for each venue (`VENUES=`, `TIME=`, `WEATHER=`, `QUALITY=low`) |
| `tools/closeshots.cjs` | close-up sheet (each player and the server, camera placed by hand) on desktop: where the rig's art shows; `YOU=` `OPP=` pick the draw |
| `tools/numbers/nodes.mjs`, `parts.mjs` | figure cost: nodes, draw calls, shadow-pass calls and triangles on court by tier (`nodes.mjs`), and the meshes of one figure (`parts.mjs`). Report only |
| `tools/play.mjs`, `watch.mjs`, `finish.mjs`, `shoot.mjs`, `preview.js` | older developer tools (headless Chrome at a fixed path); not in CI |
| `.github/workflows/checks.yml` | test, sim, browser (smoke), phone (a gate since 1.3); `pages.yml` deploys after it with `gate: true` |

## Rules that bind the work
- A visual change must not move the fingerprints. If `tools/fingerprints.mjs` reports a change you did not mean, you changed play. Change the sim first, record baselines after, looks last.
- Import the engine by package name; engine changes go in the engine repo, then a tag, then a pin bump here. Never push a `file:` dependency.
- Third-party assets only if CC0 and listed in `ASSET_MANIFEST.md` and `public/assets/CREDITS.md` (rule 3 in `CLAUDE.md`, `test/assets.test.js`); since slice 2.2 two grain textures ship (167 KB), and since step F 17 sound files (164 KB). Everything else is drawn or synthesised in code.
- Feature branch, PR, wait for all CI checks, merge with `gh pr merge N --merge`. Never push to `main`. Never touch the cricket repo; golf is frozen (bug fixes only).

## Not verified (carried forward)
Everything on a real GPU and phone (frame rate, touch feel, safe-area insets, the gamepad on hardware); audio and the browser announcer voice; how motion looks; a career season and the challenges played by a person (v0.6.0 and v0.7.0 were driven by scripts); the live site on a real browser; the three Dec 24 follow-ups by hand (Easy's feel, the portrait serve glide on a real phone, grass play); the figures' frame rate on a phone (counts only: 805 nodes and 533 draw calls on court on the low tier) and how the strokes feel; the figures close up after 2.1d (better; fingers and a thumb since 2.1e); the rim light and tone mapping at dusk, night and rain; frame rate on a phone (triangles on court: standard 130k, low 92k).
