# Prime Time Tennis

A TV-broadcast-style tennis game on the Prime Time engine. Everything (venues, skylines, players, sound) is generated in code.

```
npm run dev
npm test
npm run build
```

Hitting: tap a shot key, or hold it up to 0.3 s for more power (more risk) and let go to swing; on a phone, slide off the button to cancel. Serving: tap to toss, tap again at the top; Easy and Standard show your serve target.

Cameras (C cycles): Broadcast (still, high, both players), Gameplay (close behind you), Classic (the earlier TV camera).

URL options: `?camera=broadcast|gameplay|classic`, `?quality=low|med|high`, `?venue=melbourne|paris|london|newyork`, `?format=quick|set|best3`, `?you=<id>&opp=<id>`, `?time=day|dusk|night&weather=clear|overcast|rain`, `?level=easy|standard|pro` (the old `?difficulty=rookie|pro|champion` still works), `?cuts=off|short`, `?autostart=play|watch`. Share links use `#tennis=...`.

## Layout
- `src/courts.js` the four slams and the three surfaces; `roster.js` 16 players; `look.js` light and weather
- `src/physics.js rules.js game.js` the pure, seeded, fixed-step sim (ball flight and bounce, scoring, the AI)
- `src/view.js skyline.js figures.js stage.js` arena, city skylines, player and official models, per-frame staging
- `src/broadcast.js director.js main.js index.html` TV graphics, cameras, orchestrator, menu
- `src/audio.js shareplay.js states.js` sound, daily match and links, screens
- `tools/` `determinism.mjs` and `fingerprints.mjs` check the sim (pure node); `smoke.cjs`, `mobile.cjs` and `lookshots.cjs` are the browser checks and the look-test contact sheet (see `QUICKSTART.md`); `balance.mjs` plays seeded matches and prints the stats; `play.mjs`, `watch.mjs`, `finish.mjs`, `shoot.mjs` drive the game or the venue preview page in headless Chrome (needs `playwright-core` and Chrome; they are developer tools, not part of the game)
- `test/figuresize.test.js` prints how tall a player appears (px at 1080p, 16:9 and portrait) for each camera shot against cricket's Broadcast figure (110 to 130 px). Report only until the cap is set; needs engine 0.9.0.

## Upgrade
The flagship upgrade (cricket's standard: camera, phone, timing, balance, then figures, broadcast and depth) is planned in `docs/Tennis roadmap.md`; `HANDOFF.md` says where it stands.

## Scope
Singles, doubles (one human plus an AI partner against two AI), two humans on one keyboard in singles, 3 line-call challenges a set with a broadcast review, and a four-slam Grand Slam tour with saved progress (`src/tour.js`). Keys: arrows or WASD move, J K L I O shots, X or Enter challenges; in two-player mode P1 is WASD with F G H T Y and X, P2 is the arrows with J K L I O and Enter.

## Repo
This game lives in its own repo and uses the shared engine, pinned to a tagged release in `package.json` (`@prime-time/engine`, repo [prime-time-engine](https://github.com/SwagatamSarkar/prime-time-engine)). Live site: https://swagatamsarkar.github.io/prime-time-tennis/. See `DEPLOY.md`, and `docs/` for the work plan. History before 0.8.0 is in the monorepo changelog copied below.
