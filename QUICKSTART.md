# Prime Time Tennis: Quick Start (v0.38.0)

Live build (GitHub Pages, from `main`): https://swagatamsarkar.github.io/prime-time-tennis/

Needs Node 22 (CI uses 22) and a modern browser (Chrome or Edge recommended).

```
cd prime-time-tennis
npm install --allow-git=all      # the engine comes from git; .npmrc allows it for npm ci
npm run dev                      # http://localhost:5173
```

| Command | Purpose |
| --- | --- |
| `npm test` | Unit tests (`node --test "test/*.test.js"`), no browser, a few seconds |
| `npm run build` | Static production build in `dist/` |
| `npm run preview` | Serve the production build locally |

## Playing
`?intro=on` forces the Prime Time Games intro (it is skipped for automated browsers) and `?intro=off` skips it.

1. Pick a venue, players, format and difficulty (Easy, Standard or Pro: one choice sets the opponent and the aids) in **Match setup** (players are cards, men and women apart: tap the place to fill, then a card), then **Play match**; or tap **Quick match** on the home screen (your last choices; Easy on a first run). Watch a match, Daily match, Career, Challenges, Records, Settings and How to play are on the home screen. In the menu the arrow keys (or the D-pad) move, Enter (or A) selects, Esc (or B) goes back.
2. **Gamepad:** A topspin (serve flat), X flat, B slice (kick), Y lob, right bumper drop, left bumper challenge, Start pause, Select camera. **Move:** arrows or WASD (touch: put your left thumb anywhere on the lower left and drag; gamepad: stick or D-pad). **Shots:** J topspin, K flat, L slice, I lob, O drop. **Serve:** press J, K or L to toss, press again as the ball reaches the top. **X** or Enter challenges a line call (touch: tap the banner; pad: left bumper), **C** changes camera, **R** replays, **Esc** pauses.
**Tutorial** (eleven lessons; **Lessons** on the card replays any one) and **Practice** are on the home screen; in practice the machine's settings are under Settings on the card (or the pause menu).
3. Two players on one keyboard, doubles (you and an AI partner) are in Match setup. Career is a season of eight tournaments (or the four slams); Records holds your bests and the save code (copy it, paste it on another device, press Load twice).

The page opens on the menu, over a still court; `?reduce=1` tries reduced motion and `?autostart=` (the look tools) starts a match.

Graphics (Settings): Low, Standard or High on every device. A laptop starts on High and a phone on Standard; if frames stay above 20 ms the default steps down one tier until the page is reloaded. A tier you choose is kept. `?fps=1` shows frame time, tier and pixel ratio.

On Standard and Pro the computer learns where you aim (singles). Commentary (Settings: Off, Key moments, Full) puts a caller line and an analyst line on screen; Key moments is the default and no line repeats within a set. Easy also shows a short hint now and then (serve, move to the marker, lob, hold for power, aim); the menu setting "Hints" turns them off. Aids: a gold marker where the ball will first bounce (Easy: until it bounces; Standard: briefly), a ring that closes on the ball at the moment to swing (Easy, Standard), and a word after each swing (all levels): Perfect, Good, Early, Late, Stretched, Cramped. Pro shows only the word.

URL parameters (for testing): `?level=easy|standard|pro`, `?quality=low|standard|high` (also stops a phone dropping by itself), `?fps=1` (frame time, tier and pixel ratio on screen), `?venue=melbourne|paris|london|newyork|palmsprings|montecarlo|tokyo|leipzig|miami|madrid|rome|dubai|shanghai|moscow|barcelona|buenosaires|montreal|beijing|belgrade|rio`, `?time=day|dusk|night&weather=clear|overcast|rain`, `?camera=broadcast|gameplay|classic`, `?cuts=off` (no line-call review, for the check tools), `?autostart=play|watch`, `?dt=0.0167` (every frame advances that many seconds: a slow software renderer then plays at game speed), `?post=0`, `?sw=off` (no offline cache), `?shadows=0|1`, `?rim=0` (no rim light), `?tone=0` (no tone mapping).

## Checks (slice 1.1)
All of these run in CI (`.github/workflows/checks.yml`). The first two need no browser.

| Command | What it checks | Time |
| --- | --- | --- |
| `node tools/determinism.mjs` | AI-vs-AI matches on every venue and difficulty, singles, doubles and a full set, repeat exactly and do not depend on order | 50 s |
| `node tools/fingerprints.mjs` | 90 hashes of venue data (twenty venues), ball flight on each surface, the shot solver, scripted matches, the win model and the Grand Slam tour against `tools/fingerprints.baseline.json`. `--update` only when play is meant to change; a visual change must not move them | 15 s |
| `node tools/balance.mjs [matches] [venue] [format]` | prints point statistics (serve %, aces, winners, errors); `--check` compares with `tools/balance.baseline.json` (CI), `--update` re-records | 1 min |
| `node tools/habits.mjs [matches]` | scripted players that keep one habit (lob only, hold for power, flat only, aim); `--check` (CI) fails if a habit beats plain play | 3 min |
| `node tools/smoke.cjs` | the menu screens by keyboard, a match, a serve, points, both cameras, a replay, a lost and restored WebGL context, the tutorial and practice, a reload with no connection, no page errors | 30 s |
| `node tools/mobile.cjs` | emulated phone (844x390, 932x430, 667x375, portrait): controls on screen and not overlapping, the commentary card clear of them, players not off screen or under the HUD, the name card, a touch on a shot button, a second finger on a button, button heights, every tutorial lesson and practice. **A gate since slice 1.3: zero findings** | 1.5 min |
| `node tools/venueshots.cjs` | backdrop sheet: the skyline at three angles and a frame from outside for each venue (`VENUES=`, `TIME=`, `WEATHER=`, `QUALITY=low`). Judge a backdrop change here |
| `node tools/closeshots.cjs` | close-up sheet: each player and the server, camera placed by hand, on desktop (`YOU=vasquez OPP=thornton` for women). Judge a figure art change here as well as on the lookshots | 1 min |
| `node tools/motionshots.cjs` | motion test: watches a match and crops each stroke (serve, forehand, backhand, volley, smash) as it plays into a strip of frames with the swing phase on each (`CAM=gameplay|broadcast`, `DESK=1` for desktop else phone size, `FRAMES=`, `OUT=`). Software GL says nothing about frame rate | 3 min |
| `node tools/numbers/nodes.mjs` | figure cost on court by tier: nodes, draw calls, shadow calls, triangles (no browser) | 1 s |
| `node tools/lookshots.cjs` | look test: one in-play frame per venue (`VENUES=`, `WEATHER=clear,rain`, `TIME=day,night`, `CAM=gameplay`, `DESK=1`, `QS="&post=0"`) tiled into one contact sheet. Judge a look change on these frames | 30 s |

The browser tools need the dev server (`npm run dev -- --port 5199`) or `npm run build && npx vite preview --port 5199`, and Playwright. Playwright is not a tennis dependency: set `PLAYWRIGHT` to its folder (default: the cricket repo's copy, read-only; CI installs it with `--no-save`). Software GL is slow, so make waits generous (`SLOW=`). Do not edit files while a browser tool runs against the dev server: it reloads and breaks the run. Stop the server when done.

Older developer tools (`play.mjs`, `watch.mjs`, `finish.mjs`, `shoot.mjs`, `preview.js`) drive Chrome through `playwright-core` at a fixed path; they are not part of CI.

## Where things are
`CLAUDE.md` (rules), `PROJECT_STATE.md` (architecture), `HANDOFF.md` (what to do next), `docs/Tennis roadmap.md` (slices, gates, decisions), `CHANGELOG.md` (every change with "Not verified"), `DEPLOY.md`, `docs/PLAYTEST.md` (send this to friends).
