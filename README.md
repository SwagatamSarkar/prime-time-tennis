# Prime Time Tennis v0.38.0

![Prime Time Tennis: tennis in your browser, presented like a TV broadcast](docs/banner.jpg)

**Play it now:** https://swagatamsarkar.github.io/prime-time-tennis/ (keyboard, gamepad, or touch on a phone)

**Tennis in your browser, presented like a TV broadcast.** A stylized 3D arcade game (Three.js + Vite): twenty venues (four Grand Slams and sixteen tour-circuit events) on hard, clay, grass and indoors, sixteen players, an AI that plays to a rating, line-call challenges with a broadcast review, and a career season. Nothing to install, no account, nothing sent anywhere. It can be added to a phone or laptop home screen, and plays offline after the first visit.

It opens with a short Prime Time Games intro (tap or press a key to move on; `?intro=off` skips it), then a title screen over the venue in its city. Added to a phone's home screen, it has its own icon. Play, the broadcast presentation and the career season are built. Screenshots are from v0.33.0.

<table>
<tr>
<td width="50%"><img src="docs/screenshots/flyover-paris.jpg" alt="The flyover before a match at the Paris Open: the stadium, its outer courts and the city"></td>
<td width="50%"><img src="docs/screenshots/flyover-newyork.jpg" alt="The flyover before a night match at the New York Open, with the lit skyline"></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/menu.jpg" alt="Home screen: tutorial, quick match, setup, career, daily, watch and settings over the live venue"></td>
<td width="50%"><img src="docs/screenshots/night-newyork.jpg" alt="A night match at the New York Open from the TV camera, with the crowd, scoreboard and score bug"></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/gameplay-london.jpg" alt="Grass at London from the TV camera, with the worn court and full stands"></td>
<td width="50%"><img src="docs/screenshots/gameplay-paris.jpg" alt="Clay at the Paris Open from the TV camera, with the momentum and pressure meters"></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/set-break-rio.jpg" alt="The set break in Rio de Janeiro: the scorecard, win probability and match stats over the city"></td>
<td width="50%"><img src="docs/screenshots/venues.jpg" alt="Match setup, with a picture of each venue"></td>
</tr>
</table>

## Highlights

### Play
- **Five shots:** topspin, flat, slice, lob and drop shot. Move with the stick or keys; the stick also aims.
- **Hold to add power:** tap a shot key to hit, or hold it up to 0.3 s for more power and let go to swing. More power and a longer hold are more risk of an error, and the AI is worse against pace. Flat is the fast, risky shot. On a phone, slide your thumb off the button to cancel.
- **A serve you time:** tap to toss, tap again as the ball reaches the top. The stick aims; Easy and Standard show where it is aiming (a dot, and on Standard the scatter), Pro shows nothing.
- **The opponent learns where you aim** (Standard and Pro, singles): it stands toward your favourite side, and the commentary says so.
- **One difficulty choice sets the opponent and the aids:**

| Level | Opponent | Aids |
|---|---|---|
| Easy | Rookie, makes more errors | a gold marker where the ball will bounce, a ring that closes at the moment to swing, a helping hand toward the ball and a longer reach |
| Standard (default) | Pro, an even match | a brief marker after the opponent's hit, the ring, light help |
| Pro | Champion, plays to its full rating | no marker, no ring, no help |

- **Replays** of the last shot or the whole point, with the ball trail, bounce marks and a rally chart.
- **Stretched returns:** on a wide, low or high ball players lunge and reach for it.
- **A word after every swing** on every level: Perfect, Good, Early, Late, Stretched or Cramped.
- **A tennis-shaped match:** the AI mixes serves, rallies, winners, forced and unforced errors and aces; pressure on break points, set points and tie-breaks makes errors more likely. Surfaces play differently (grass is fast and low, clay slow and high).

### Modes
- **Tutorial:** eleven short lessons (move, hit, slice and lob, timing, power, aim, serve, return of serve, volley, a five-shot rally and keeping score), each passed by doing it, with feedback on every try. A new player is offered it first; skip a lesson or all of it, or replay any one from the lesson list.
- **Practice:** a ball machine (pace, side, spin or lob, each can be Random) or serve practice, with a count of balls in and well-timed swings.
- **Singles** against the AI, in a quick set (first to 4 games), one set, or best of three.
- **Doubles:** you and an AI partner against two AI.
- **Two players on one keyboard** in singles.
- **Daily match:** the same match for everyone on a given day.
- **Watch a match,** **Surprise me,** and **share links** (`#tennis=...`) that open the same match.
- **Line-call challenges:** three a set, with a broadcast review.
- **Grand Slam tour:** the four slams in one year, with its own tile and its own saved season.
- **Career:** season after season of eight tournaments, an eight-player draw at each (quarter-final, semi-final, final), ranking points and saved progress.
- **Challenges:** six matches with a goal (aces, no double faults, a long rally, a tie-break, a comeback from 0-3, a runaway set).
- **Records and a save code:** your bests and past seasons, and a text code that moves them and your career to another browser.
- **Copy result:** after the daily match, the score and one square per game to paste to a friend.

### Venues and the circuit
Twenty venues in real cities, with invented tournament and arena names. All of them work in Quick match, Match setup, Watch, Surprise me and share links.

**Grand Slams** (in every career season; the Grand Slam tour and the daily match use only these):

| Tournament | Arena and city | Surface | Setting |
|---|---|---|---|
| Melbourne Open | Yarra Park Arena, Melbourne | hard | January, night, roof |
| Paris Open | Stade du Bois, Paris | clay | June, day, open air |
| London Championships | Southfields Centre Court, London | grass | July, day, roof |
| New York Open | Meadows Stadium, New York | hard | September, night, roof |

**Tour-circuit events** (ATP-style, a full career season adds one before each slam, on the same surface, worth about a quarter of its points):

| Tournament | Arena and city | Surface | Setting |
|---|---|---|---|
| Desert Valley Masters | Sunrise Valley Stadium, Palm Springs | hard | March, day, open air |
| Riviera Open | Corniche Country Club, Monte Carlo | clay | April, day, open air |
| Capital Indoor Cup | Bayside Dome, Tokyo | hard, indoor | October, night, roof always shut |
| Saxony Grass Open | Parkland Tennis Garden, Leipzig | grass | June, day, open air |
| Biscayne Open | Palmetto Park Stadium, Miami | hard | March, day, open air |
| Meseta Open | Caja del Sol, Madrid | clay | May, day, retractable roof |
| Seven Hills Open | Campo dei Pini, Rome | clay | May, dusk, open air |
| Gulf Tennis Championships | Creekside Stadium, Dubai | hard | February, night, open air |
| Huangpu Masters | Magnolia Court, Shanghai | hard | October, night, retractable roof |
| Winter Palace Cup | Sparrow Hills Arena, Moscow | hard, indoor | October, night, roof always shut |
| Catalan Open | Tibidabo Club, Barcelona | clay | April, day, open air |
| River Plate Open | Parque Palermo, Buenos Aires | clay | February, dusk, open air |
| Laurentian Open | Mount Royal Stadium, Montreal | grass | August, day, open air |
| Northern Capital Open | Jade Court, Beijing | grass | October, night, retractable roof |
| Danube Open | Kalemegdan Courts, Belgrade | grass | April, day, open air |
| Guanabara Open | Jardim Atlantico, Rio de Janeiro | grass | November, day, open air |

The venue picker has surface filters and a world map. Each venue has its own skyline, stand colours and sound, with full stands around the court; day, dusk or night and clear, overcast or rain can be chosen outdoors (or left on Auto, which draws from the venue's climate).

### Presentation
- **Broadcast camera:** one still TV view from behind your end, low enough to show the far stand, the crowd and the scoreboard, with both players, the net and both baselines in frame at every screen shape. It does not zoom during a point. A phone held upright looks from a little higher, with the court just above the controls.
- **TV graphics:** score bug, serve speed and kind, win probability, challenge counter, match stats cards, replays (R) and line-call reviews. No cutscenes: the menu sits over a still court, a name card shows for the first serve, ends change at once and the result card comes straight up.
- **Kits:** each player has a second shirt and wears it where their own would blend into the court or look like the opponent's. London's whites are unchanged.
- **Every venue in its city:** a short flyover before each match and a scorecard over the city between sets, both skippable and both with a switch in Settings.
- **Who is on top:** momentum and pressure meters in the score bug, and a card after each game.
- **Crowd and signatures:** a colourful crowd, who stand with their arms up on big points, clap (longer after a long rally) and go quiet for the serve. Each slam has one thing of its own: Melbourne's twilight, the red dust in Paris, London's roof shut in the rain, New York's floodlit glare.
- **Sound and speech:** recorded racket hits, bounces, shoe squeaks and clay slides, a stadium murmur, applause, gasps and groans (CC0, 164 KB), filtered to suit each surface; calls, chimes, rain and thunder made in code; commentary as text (a caller and an analyst; Off, Key moments or Full in Settings; no line repeats within a set), with the browser's voice as an option in the menu.
- **Graphics:** Low, Standard or **High** in Settings, on every device. A laptop starts on High (bloom and a colour grade, finer sun shadows, a shadow under the net, floodlight glow and a bigger crowd), a phone on Standard, and either steps down once if frames stay slow. A choice made in Settings is kept.

### Made from code
- The venues, skylines, players and officials are drawn in code. The only third-party assets are two CC0 grain textures and the CC0 sound recordings (`public/assets/CREDITS.md`).
- Every match is seeded and replays exactly.

## Controls

| Key | Action |
| --- | --- |
| Arrows or WASD | Move and aim |
| J / K / L / I / O | Topspin / flat / slice / lob / drop shot (tap, or hold up to 0.3 s for power) |
| J, K or L, then again | Serve: toss, then hit as the ball reaches the top |
| X or Enter | Challenge a line call |
| C | Camera: Broadcast, Gameplay or Classic |
| R | Replay the last point |
| Esc | Pause |

**Two players, one keyboard:** P1 is WASD with F G H T Y and X; P2 is the arrows with J K L I O and Enter.

**Gamepad:** A topspin (serve flat), X flat, B slice (kick), Y lob, right bumper drop shot, left bumper challenge, Start pause, Select camera; stick or D-pad moves.

**On a phone, use both thumbs:** the left one, put down anywhere on the lower left, moves and aims; the right one hits with the shot buttons (hold for power, slide off to cancel), and a tap on the banner challenges. On Android the phone buzzes as your racket meets the ball (off in Settings).

URL options for testing: `?level=easy|standard|pro`, `?camera=broadcast|gameplay|classic`, `?quality=low|standard|high`, `?fps=1` (frame time on screen), `?venue=melbourne|paris|london|newyork|palmsprings|montecarlo|tokyo|leipzig|miami|madrid|rome|dubai|shanghai|moscow|barcelona|buenosaires|montreal|beijing|belgrade|rio`, `?format=quick|set|best3`, `?you=<id>&opp=<id>`, `?time=day|dusk|night&weather=clear|overcast|rain`, `?cuts=off|short`, `?autostart=play|watch`. The full list is in `QUICKSTART.md`.

## Run it from source
You only need this to work on the code. Install the engine from git, then run:
```
npm install --allow-git=all
npm run dev
npm test
npm run build
```

## Code map (`src/`)
- `courts.js`: the twenty venues (`VENUES`, the four slams; `EVENTS`, the sixteen circuit events) and three surfaces. `roster.js`: sixteen players and the three AI levels. `look.js`: light and weather. `level.js`: the difficulty choice, the timing word and the serve target.
- `intro.js`: the Prime Time Games intro, the same file in all four games. `splash.js`: the title screen. `physics.js`, `rules.js`, `game.js`: the pure, seeded, fixed-step sim (ball flight and bounce, scoring and pressure, the match, the AI). `learn.js`: the computer's memory of where you aim. `tour.js`: the career season. `career.js`: records, challenges, the daily result and the save code. `shareplay.js`: the daily match and share links. `graphics.js`: which tier runs and what High changes.
- `venueplan.js` (what stands behind each venue, pure), `venuescenery.js`, `landmarks.js` (the cities, landmarks and grounds), `flyover.js` (the camera paths over them, pure), `momentum.js` (momentum, pressure, runs, the chart, pure), `wardrobe.js` (who wears what, pure), `skirt.js`.
- `character.js` (what makes each venue itself: side walls, banners, roofing), `courtside.js` (lines, net, boards, speed clocks, the umpire's chair, benches and courtside kit), `view.js`, `skyline.js`, `rigfigures.js` (the engine's figure rig with its sculpted face for players, posed from tennis's own key frames), `ball.js`, `stage.js`: the arena, city skylines, player and official models, per-frame staging.
- `broadcastcam.js`, `director.js`: the cameras and which shot is on. `broadcast.js`: TV graphics. `aids.js`: the landing marker, the ring, the word and the serve target.
- `main.js`, `index.html`, `states.js`: input (keys, touch stick, gamepad), the loop, screens and menus. `audio.js`: sound and the sample pack; `crowdaudio.js`: what the crowd does when; `footwork.js`: when feet are heard.
- `drill.js` (the tutorial and ball machine: the match with its own feeds, pure), `drillview.js`, `drillui.js`; `sw.template.js` (offline play).
- `tools/`: checks (`determinism.mjs`, `fingerprints.mjs`, `balance.mjs`, the habit players `habits.mjs`, `smoke.cjs`, the phone pass `mobile.cjs`) and `lookshots.cjs`, the look-test contact sheet; `numbers/` holds the read-only measurement scripts behind each balance decision. See `QUICKSTART.md`.

The sim is deterministic: the same seed and the same inputs give the same match.

## Docs
- `docs/Tennis roadmap.md`: the steps and what is done. `HANDOFF.md`: where it stands now.
- `docs/Prime Time finer output plan.md`: engine and camera rules shared with the other games. `docs/Prime Time Tennis flagship upgrade plan.md`: the outside plan the roadmap follows.
- `docs/Slice 1.5 numbers.md`, `docs/Slice 1.6 numbers.md`: the measurements behind the hold, the aids and the balance.
- `docs/Crosscourt numbers.md`: why crosscourt paid and what changed. `docs/Slice 4.2 numbers.md`: the measurements behind the opponents that learn. `docs/PLAYTEST.md`: the one-page guide for friends.
- `CHANGELOG.md`: version history, newest first. `CLAUDE.md`: working rules. `DEPLOY.md`: publishing. `QUICKSTART.md`: commands and checks.

## Not yet checked
A real phone (touch feel, frame rate, safe-area insets, the portrait serve view), the gamepad on hardware, how the aids and the balance feel in the hand (Easy and the hold in particular), audio and the browser voice, and how motion looks. `CHANGELOG.md` lists what each change did not verify.

## Repo and licence
Uses the shared engine, pinned to a tagged release in `package.json` (`@prime-time/engine`, [prime-time-engine](https://github.com/SwagatamSarkar/prime-time-engine)). The build is published to GitHub Pages from this repo's `main`; see `DEPLOY.md`. Licence: [all rights reserved](LICENSE); you may play the published game. History before 0.8.0 is in the monorepo changelog at the end of `CHANGELOG.md`.
