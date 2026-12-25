# Prime Time Tennis: flagship upgrade plan

Dec 23, 2026 · @Swagatam Sarkar

## What flagship means

Bring tennis to cricket’s standard in four releases, starting with play: camera, phone controls, timing and rally balance. Figures, broadcast and modes follow. Scope is full parity, on phone and laptop equally, with CC0 (public domain) assets allowed.

Tennis is flagship when all of these are true:

- A new player can serve and hold a five-shot rally in their first session, on phone or laptop.
- Points are decided by choices and pressure, more than by random errors.
- Every camera shot keeps figures at a believable size, and no HUD element covers a player or the ball.
- Matches look and sound like a broadcast: replays, commentary, stats, a full crowd.
- There are reasons to return: tour, practice, challenges, records.
- Automated checks and your own hand play pass for each release.

## Where tennis stands

The foundation is sound, but the game is hard to see and read while playing. All 38 tests pass and it builds. It already has four venues, doubles, a Grand Slam tour, two players, line challenges and replays.

| Area | Finding (Dec 23, 2026) | Evidence |
| --- | --- | --- |
| Camera | The near player fills much of the frame; the far opponent sits at the top edge or out of view | Screenshots, grass venue |
| Phone | Score panels cover the near player, buttons overlap, hints name keyboard keys | Screenshot at 844×390 |
| Rally balance | 74% of points end in unforced errors, 16% in winners, 4% forced | 6 simulated matches, 440 points |
| Feedback | Contact quality is calculated but never shown to the player | `src/game.js` |
| Decisions | You choose shot type and direction; risk is fixed for human shots | `src/game.js` |
| Figures | Private, simpler figures; the engine’s shared rig is not used | Engine pinned at 0.9.0; latest is 0.10.0 |
| Checks | No smoke, determinism, fingerprint or phone tools | `tools/` folder |

The screenshots used software rendering, so real-device speed, touch feel and sound are untested.

## Lessons from cricket and golf

The biggest change from golf’s process is to settle play before presentation.

| Lesson | What tennis does |
| --- | --- |
| Golf’s swing problems surfaced only after ten releases | Hand-play serve and rally in release 1, before any scenery |
| Golf’s aim guide solved every shot | Fix the aids for each difficulty before building them |
| Sim changes invalidate baselines | Change the sim and scoring first, then record baselines |
| Check tools found a real bug on day one | Build them in release 1 |
| Golf found existing engine code late | Check the engine and cricket before writing any new system |
| Cricket’s cutscenes stay at broadcast distance | Apply the same rule to every tennis shot |
| Cricket teaches its controls | Port the ideas behind its tutorial, practice, shot guide and mistime readout |
| Cricket’s bowler learns how you score | Give opponents a memory of your patterns |
| Golf needed an outside review | Get one at the end of release 1 |

## Release plan

Four releases, one slice per session and one branch per slice. Do not start a release until the gate before it passes.

*Diagram: Play comes before presentation (tennis release plan · 4 releases, 3 gates)*

+ R1: playable and readable (highlighted) · Camera, phone, timing, balance, checks
+ Gate: you enjoy a set on phone
+ R2: looks the part · Shared figure rig, venues, lighting
+ Gate: frames and frame rate pass
+ R3: broadcast · Splash, menu, replays, commentary
+ Gate: a match feels televised
+ R4: depth and reasons to return · Smart opponents, practice, challenges
+ Exit: every flagship test is met
+ R1: playable and readable → R2: looks the part
+ R2: looks the part → R3: broadcast
+ R3: broadcast → R4: depth and reasons to return

| Slice | Work | Borrow from |
| --- | --- | --- |
| 1.1 | Check tools: smoke, determinism, fingerprints, phone, contact sheet; starter docs; update engine pin to 0.10.0 | Golf `tools/` and docs |
| 1.2 | Still, high broadcast camera that shows both players; current views become Classic | Cricket camera, engine figure-size test |
| 1.3 | Phone layout: compact score bug, thumb stick and shot buttons, no keyboard hints, slide-off cancel, gamepad | Golf phone work, engine `core/pad.js` |
| 1.4 | Timing you can read: ball landing marker, contact ring, early or late and spacing word | Cricket `mistime.js`, `shotguide.js` |
| 1.5 | Hold to add power, with more risk; serve placement target | New |
| 1.6 | Balance: pressure causes errors; then record baselines; outside review | Golf `balance.mjs` |
| 2.1 | Engine figure rig; serve, forehand, backhand, volley, smash, slide, reactions | Golf 0.9.0 golfer |
| 2.2 | Venues: crowd, court wear, shadows, skies, city skylines; CC0 textures | Cricket stadium, engine `scenery/` |
| 3.1 | Splash screen: title over a slow flight around a venue, tap or press to start | Cricket home, golf `flyover.js` |
| 3.2 | Menu screens: home with mode cards, player and venue pickers, match setup, settings, help | Cricket `menu/`, engine `menu/` |
| 3.3 | Replay director with ball trace, shot placement and rally charts | Cricket replay and charts |
| 3.4 | Rich text commentary that follows shots, momentum and stats | Cricket `commentary.js` |
| 3.5 | Umpire calls, crowd that follows pressure, recorded CC0 sounds | Cricket `crowdaudio.js` |
| 3.6 | Walk-on, changeover and trophy scenes at broadcast distance | Cricket cutscenes |
| 4.1 | Tutorial and ball-machine practice | Cricket `tutorial.js`, `practice.js` |
| 4.2 | Opponents that learn your patterns and have visible styles | Cricket `ai/learn.js` |
| 4.3 | Career season with rankings, challenges, records, save code | Cricket modes, golf Majors |

## Splash, menu and commentary

The new front end follows cricket’s style and arrives in release 3, once play and visuals have settled.

- **Splash:** loads fast, skips on any tap or key, and holds still when reduced motion is on.
- **Menu:** Play, Grand Slam tour, Practice, Challenges and Settings. Practice and Challenges appear when release 4 builds them. Every screen works by touch, keyboard and gamepad.
- **Quick start:** one tap from the home screen replays your last match setup.
- **Commentary:** two voices, a caller and an analyst, as on-screen text. Lines cover serves, winners, errors, long rallies, break and match points, momentum and player styles.
- **Commentary rules:** no line repeats within a set, nothing covers play, and settings offer Off, Key moments or Full. Browser speech stays optional.

## Visuals and cutscenes (added Dec 24, 2026)

Tennis should borrow cricket’s approach: keep people at broadcast distance, and give each venue a skyline and a mood you can see from the match camera. Richer effects go on laptops, with a lighter version on phones.

| Area | What to change | Phone |
| --- | --- | --- |
| Players | Pull the intro and reaction close-ups back to mid-distance. Give each player a distinct build, headwear and kit pattern. Add clear reactions: fist pump, head drop, racket tap. | Same; test an outline if players get lost |
| Venues | Make landmarks and skylines show above the far stand. Give each venue one signature: Melbourne evening session, Paris clay marks and dust, London roof closing, New York floodlit night. | Fewer background objects |
| Crowd | Seated shapes with heads and arms in blocks of colour. Stand on big points, hush before the serve, clap after long rallies. | Keep today’s count, simpler motion |
| Light | Add the engine’s bloom and colour grade, which golf already uses. Add floodlight glow at night and longer shadows at dusk. | Off |
| Sound | Add CC0 recordings: hits per surface, slides, crowd bed, gasps and applause. | Same files, fewer layers |

**Cutscene overhaul: short and clean (your choice, Dec 24, 2026).** Recorded frames show the current scenes need rebuilding. Players walk into the lens, the camera holds on an empty chair, and close-ups show still, jointed figures. Replace them with a few distant shots and clear graphics.

| Scene | New version | Remove | Length |
| --- | --- | --- | --- |
| Intro | One aerial of the venue with the title and matchup, then both players at their baselines with name cards | Sky pan and close-ups | 6 s or less |
| Changeover | Stay on a wide view, show the score and one stat, swap ends behind a wipe | Bench and crowd shots | 3 s or less |
| Set break | Wide view with one stats card | Bench shots | 4 s or less |
| Match end | Winner celebrates at mid-distance, trophy held in both hands, one result card with stats | Separate score and stats screens | 8 s or less |

Rules for every scene:

- No figure larger than the in-play size cap, with no exemptions.
- No camera near a player who is walking.
- Any line-call review finishes before the match-end scene starts. It overlapped in my recording, possibly because I fast-forwarded the match.
- One tap skips, and the skip hint does not cover buttons.

Build in this order, after the lob and replay fixes:

1. Cutscene overhaul (3.6).
2. Sound, because the sample pack is empty.
3. Venue signatures and crowd (a new slice, 3.7b).
4. Laptop light and grade (3.8).

Prompt for Claude Code:

```text
Slice 3.6, one branch. Rebuild the cutscenes as "short and clean", following
the table in the upgrade plan: introScene, breakScene and overScene in
src/main.js and the shots in src/director.js. No new acted animation and no
sim changes. No figure may exceed the in-play size cap; remove the close-up
exemptions. Show me a frame sheet of every scene before merging.
```

Judge each scene on frame sheets and then on your phone. I watched the intro, changeover and match end as frame sequences in software rendering, without sound; I did not capture the set break.

## Documentation

Docs are updated in the same branch as the change, before the version is tagged.

| Document | What it holds | When |
| --- | --- | --- |
| `README.md` and screenshots | Features, controls, how to run | Each release |
| `QUICKSTART.md` | First match on phone and laptop | Create in 1.1, revise each release |
| In-game help | Controls, aids, scoring | 1.3, then when controls change |
| `CHANGELOG.md` | Each change, with a “Not verified” line | Every slice |
| `docs/Tennis roadmap.md` | Slices, gates, decisions with dates | Create in 1.1, update every slice |
| `HANDOFF.md`, `PROJECT_STATE.md` | Where the next session starts | Create in 1.1, update every slice |
| Hand-play checklist | What you test on real devices | One per release |
| Shared plan file | Order of work across games | Each release, identical in all four repos |

## Aids, balance targets and checks

Offer one difficulty choice that sets both the aids and the opponent. Today they are two separate settings.

| Aid | Easy | Standard | Pro |
| --- | --- | --- | --- |
| Ball landing marker | Full flight | Brief, after the opponent hits | None |
| Contact ring | Shown | Shown | None |
| Early, late and spacing word | After each shot | After each shot | After each shot |
| Help moving to the ball | Strong | Light | None |
| Serve target | Shown | Shown, with scatter | Direction only |

Starting targets for simulated matches are my own estimates, to be tuned by play: unforced errors at most 50% of points, winners at least 25%, forced errors at least 20%. Keep first serves near today’s 66%.

Each release must pass:

- Tests, build, smoke, determinism, fingerprint and balance checks.
- A phone layout check at 844×390 and portrait.
- Your hand-play list on a real phone and laptop, including sound and frame rate.

For CC0 assets, change rule 3 in tennis’s `CLAUDE.md`, list each file in `public/assets/CREDITS.md`, and add golf’s asset test.

## Risks and first session

The largest risk is that timing from a distant camera feels hard. Prototype the camera and timing aids together, and keep Classic as the fallback.

- **Swing animation** is probably the biggest single job. Build serve and forehand first and judge them before the rest.
- **Frame rate on phones** may drop with four rigged figures and a crowd. Set a low-detail tier from the start.
- **Doubles and two players** share the camera and controls, so check both in every release.
- **Engine changes** go into the engine repo and a tagged release, never copied into tennis. Cricket stays untouched.
- **Golf** still lists hand play as owed. Decide whether to close that before tennis starts.

Prompt for the first Claude Code session:

```text
Read CLAUDE.md, the CHANGELOG and golf's "Lessons learnt (golf).md".
Do slice 1.1 only: port golf's smoke, determinism, fingerprint, balance
and phone tools to tennis, add a contact-sheet tool, and pin the engine
to v0.10.0. Create QUICKSTART.md, HANDOFF.md, PROJECT_STATE.md and
docs/Tennis roadmap.md. No gameplay changes. Record baselines later, in slice 1.6.
Run npm test and npm run build, list what you could not verify, and stop.
```
