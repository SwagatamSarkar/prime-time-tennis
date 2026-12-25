# Project State: Prime Time Tennis

**Current version:** app v0.8.0 (engine pin v0.15.0; R2 done; R3 slices 3.1 splash, 3.2 menu, 3.3 replay director, 3.7 venues and 3.4 commentary done Dec 24, 2026 (see CHANGELOG), 3.5 crowd and sounds, 3.6 scenes and 3.8 High tier next). The flagship upgrade is under way: **R1 (playable and readable), slices 1.1 (check tools, CI), 1.2 (Broadcast camera), 1.3 (phone layout), 1.4 (timing aids, one difficulty setting) and 1.5 (hold to add power, serve target) and 1.6 (balance, baselines) done**, plus three follow-ups (Dec 24, 2026, PRs #15 to #17): Easy aids cut so Easy no longer beats Champion widely, a portrait serve camera, and grass skid `mu` 0.38 (fewer aces on grass). **R2 (looks the part) is under way: slice 2.1 (engine figure rig), 2.1b (strokes tuned) and 2.1c (low-node tier, moves seen in motion) and 2.1d (figures up close) and 2.1e (cricket compared: light, kit marks, fingers) done; Easy hints (with a "Hints off" setting) are built, then 2.2 venues.** What to do next: `HANDOFF.md`; steps: `docs/Tennis roadmap.md`; every change: `CHANGELOG.md`.
**Now (Dec 25, 2026):** the outside review found lobbing beat the computer; fixed. Release 4 is on hold; the current order is in `docs/Tennis roadmap.md`.
**Goal:** a TV-broadcast-style 3D tennis game for personal play, in the browser (Vite + Three.js), on the shared Prime Time engine (`@prime-time/engine`, pinned by tag in `package.json`), brought to cricket's standard.
**Owner:** Sego. A hobby project, all rights reserved (`LICENSE`). Players and venues are fictional (generic names, no real logos).

## How to resume in a fresh context
1. Read `HANDOFF.md`, then this file, `QUICKSTART.md`, `CLAUDE.md`, the top of `CHANGELOG.md`, and the roadmap.
2. `npm install --allow-git=all && npm test` (104 pass).
3. Skim `src/main.js` (browser side), `src/game.js` (the pure sim) and the module you will change.
4. Ask Sego before changing the sim's rules or scoring in any way: it moves the fingerprints.

## Architecture
Pure (no three.js, no DOM, seeded through the engine's `core/rng.js`, fixed step 120 Hz, tested): `physics.js` (ball flight, spin, bounce by surface, shot solver), `rules.js` (scoring, tie-breaks, win probability, pressure), `game.js` (the `Match` sim, the AI, the human-error model, challenges, `simulate`), `tour.js` (Grand Slam tour), `courts.js` (venues, surfaces), `roster.js` (16 players, difficulty), `look.js`, `shareplay.js`, `states.js`, `level.js` (the one difficulty setting, the timing word, the landing point), `commentary.js` (caller and analyst lines from events, the score and the stats; Off, Key moments, Full; no repeat in a set).
View only (the sim never reads them): `view.js` (arena, roof, crowd), `skyline.js`, `rigfigures.js` (figures on the engine rig, posed from key frames, with a level of detail per role and tier: `figureLods` in `stage.js`; the ball is `ball.js`), `stage.js` (per-frame staging), `director.js` (camera shots and modes: broadcast, gameplay, classic), `broadcastcam.js` (the pure maths of the still Broadcast camera), `broadcast.js` (TV graphics, the caption and the two-line commentary card), `aids.js` (landing marker, contact ring, timing word), `audio.js`.
Venues: `courts.js` holds `VENUES` (the four slams: the tour and the daily match use only these) and `EVENTS` (four more stops, generic names; `ALL_VENUES` is both); `venuemap.js` (pure) is the picker's world map and region views.
The splash path (`splash.js`) and the menu screens, key rules and venue cards (`menuscreens.js`) are pure too. Browser: `main.js` (loop, input incl. touch stick, gamepad via the engine's `core/pad.js`, `body.touch` phone layout in `index.html`, screens, cutscenes, quality tiers; debug hook `window.__tennis` with `m`, `state`, `camera`, `until(fn)`, `step(n)`), `index.html` (HUD and menu).

| Tool | What it does |
| --- | --- |
| `tools/determinism.mjs`, `tools/fingerprints.mjs` | pure node sim checks; they share `tools/lib/scripted.mjs` (a whole AI-vs-AI match with an event trace) |
| `tools/numbers/*.mjs` | read-only measurement scripts behind the "bring numbers first" rule (a scripted human against the AI with timing error, quality by timing, flight and serve times, ball size on screen; for 1.5 the power curve, the serve grid, hold time and `holdplay.mjs` for the built hold); copy `win.mjs` for a new question. Report only, not in CI |
| `tools/balance.mjs` | point statistics for seeded matches; `--check` compares with `tools/balance.baseline.json` (CI, sim job), `--update` re-records; the human-like scripted player and sweeps are in `tools/numbers/bal/` |
| `tools/smoke.cjs`, `tools/mobile.cjs`, `tools/lookshots.cjs`, `tools/motionshots.cjs` | browser checks with Playwright (not a dependency; `PLAYWRIGHT` env); `motionshots` crops each stroke as it plays into a strip of frames |
| `tools/venueshots.cjs` | backdrop sheet: the city cutaway at three angles and a fly-over frame for each of the eight venues (`VENUES=`, `TIME=`, `WEATHER=`, `QUALITY=low`) |
| `tools/closeshots.cjs` | close-up sheet (`isoA`, `isoB`, `isoServe`) on desktop: where the rig's art shows; `YOU=` `OPP=` pick the draw |
| `tools/numbers/nodes.mjs`, `parts.mjs` | figure cost: nodes, draw calls, shadow-pass calls and triangles on court by tier (`nodes.mjs`), and the meshes of one figure (`parts.mjs`). Report only |
| `tools/play.mjs`, `watch.mjs`, `finish.mjs`, `shoot.mjs`, `preview.js` | older developer tools (headless Chrome at a fixed path); not in CI |
| `.github/workflows/checks.yml` | test, sim, browser (smoke), phone (a gate since 1.3); `pages.yml` deploys after it with `gate: true` |

## Rules that bind the work
- A visual change must not move the fingerprints. If `tools/fingerprints.mjs` reports a change you did not mean, you changed play. Change the sim first, record baselines after, looks last.
- Import the engine by package name; engine changes go in the engine repo, then a tag, then a pin bump here. Never push a `file:` dependency.
- Third-party assets only if CC0 and listed in `ASSET_MANIFEST.md` and `public/assets/CREDITS.md` (rule 3 in `CLAUDE.md`, `test/assets.test.js`); since slice 2.2 two grain textures ship (167 KB). Everything else is drawn in code.
- Feature branch, PR, wait for all CI checks, merge with `gh pr merge N --merge`. Never push to `main`. Never touch the cricket repo; golf is frozen (bug fixes only).

## Not verified (carried forward)
Everything on a real GPU and phone (frame rate, touch feel, safe-area insets, the gamepad on hardware); audio and the browser announcer voice; how motion looks; the tour and challenges played by a person (v0.6.0 and v0.7.0 were driven by scripts); the live site on a real browser; the three Dec 24 follow-ups by hand (Easy's feel, the portrait serve glide on a real phone, grass play); the figures' frame rate on a phone (counts only: 805 nodes and 533 draw calls on court on the low tier) and how the strokes feel; the figures close up after 2.1d (better; fingers and a thumb since 2.1e); the rim light and tone mapping at dusk, night and rain; frame rate on a phone (triangles on court: standard 130k, low 92k).
