# Tennis roadmap

Updated Dec 27, 2026. This is the working list for the tennis upgrade; the reasoning is in `docs/Prime Time Tennis flagship upgrade plan.md` (an outside, reviewed plan, Dec 23, 2026) and golf's `Lessons learnt (golf).md`. The shared order of work across games is in `docs/Prime Time finer output plan.md` (identical in all four repos; edit it only at a release, in all four).

**Goal (Sego, Dec 23, 2026):** bring tennis to cricket's standard ("flagship"), full parity, phone and laptop equally, CC0 assets allowed, applying what golf taught. One slice per session, one branch per slice, wait for all CI checks, merge with `gh pr merge N --merge`. Play before presentation: do not start a release until the gate before it passes.

## Flagship freeze scope (Sego, updated Dec 27, 2026; replaces the order in the sections below)
Tennis is frozen after the work below. Freeze then means bug fixes only. This is the one current order.

**Goal of the visual upgrade:** clear figures and nothing covering play. Tennis's figures and venues were far behind cricket's, and tennis shows its players larger, so figure detail and contrast matter most. Compare with cricket on its live site only.

**Done:** 4.3 career season (0.21.0); visual pass 1, title screen, crowd, light, bigger players (0.22.0); pass 2, players up close (0.23.0); pass 3, court and courtside (0.24.0); pass 4, each venue's own character (0.25.0); the commentary card off the court (0.24.3, 0.25.0) and the coach hint off the near player (0.25.1); pass D's framing half, a taller court on an upright phone (0.26.0); player cards in match setup (0.27.0).

**Next, one PR each, in this order.** Letters are the names in Sego's Dec 27 brief.

| Order | Pass | Work | What is known |
| --- | --- | --- | --- |
| 1 | C, contrast | Kits that stand out from each surface and from white lines; mute the crowd and fade the upper rows into shade without thinning stands; check the ball is easy to follow. Sego, Dec 27, 2026: perhaps draw the stands and crowd dark, as silhouettes, to save graphics work (measure the crowd's frame cost first; show frames of both) | Far opponent lost in blue on Melbourne's blue. 11 of 16 kits are close to the court or surround at some venue (blue on the blue hard courts, red on clay, green on grass), so a second kit chosen per venue, with a test |
| 2 | F0, rig sample | One player with a new body, beside today's in the same frames (see "Player rig upgrade" below). **Sego judges it:** if clearly better, the rig and swings come next (3 and 4); if not, sharpness and light do, and the rig is dropped or rethought | Sego, Dec 27, 2026: moved up so the largest change is tried early |
| 3 | F1 to F4, player rig | A better player body in the shared engine, so later sports games get it too (see "Player rig upgrade" below). Steps F1 to F4, only if the sample is preferred | Today: about 800 lines in the engine's `figure/rig.js`, bodies built from separate rigid shapes |
| 4 | D, motion | Better swings and footwork, view only | Frames or a short clip to Sego before building it out |
| 5 | A, sharpness | Phones start on Standard (pixel ratio 2, shadows, fine faces) and drop to Low with the engine's autoStep if frames stay slow (handle boot-only settings; `?quality=` overrides). Laptops stay on Standard. Measure High on Retina, then sharpen it within budget or say so in the Graphics setting. Frame times in a debug overlay | Sego reads frame times on their iPhone |
| 6 | B, light | `makeSkyEnv` environment lighting per venue and time of day (confirm which materials respond); rebalance exposure; Low stays as cheap | Standard looked darker than Low in emulated phone shots |
| 7 | E, surroundings | A more polished court, stadium and backdrops, at every venue. The players stay on our own rigs | Sego, Dec 27, 2026 (reopens backdrops). The match camera shows little beyond the stands (checked at Melbourne, Paris, Rio, Rome), so first frame where the backdrop can be seen: menu, title sweep, replays. Do not thin the stands; keep the camera on the court |
| 8 | | README screenshots and link preview picture, from the finished look | |
| 9 | | Crosscourt fix: aiming crosscourt is much the strongest habit (`docs/Slice 4.2 numbers.md`) | **Moves the sim: numbers to Sego first, then wait** |

### Player rig upgrade (pass F, Sego, Dec 27, 2026)
The player is the most visible figure in any game. The work goes in `prime-time-engine`, not in tennis, and stays our own rig (no third-party models).

| Step | Work |
| --- | --- |
| F0 | A sample: one player, new body, shown beside today's in the same frames, phone and laptop. Go on only if Sego prefers it |
| F1 | One smooth body that bends at shoulders, elbows, hips and knees, with better proportions (no visible joins) |
| F2 | Head, face, hair and hands |
| F3 | Kit that moves with the body (shirt, shorts, skirt, shoes) and shading that suits it |
| F4 | Engine tag, bump tennis's pin, then pass D builds swings and footwork on it |

Rules: opt-in (a new `build` value), so cricket and golf look the same until they choose it; the same pose inputs (hands and feet on their targets), so no sim or fingerprint moves; keep the low and minimal detail levels and measure frame time on a phone; engine tests with each step.

**Rules for each pass:** before and after frames from the same moments, phone and laptop, several venues; tests, balance, smoke and mobile checks; no sim change; merge once CI is green; then stop until Sego has checked it on their iPhone.

Not in scope: 4.2b (styles that show), net tape flicker, map pins, winners target, the lob. Sego's hand play (and a new player, when one is found) is still the last flagship test.

## Order from Dec 26, 2026 (Sego; replaces the order within release 4 below)
**Done (Dec 26, 2026):** all four fixes below (0.16.1, 0.16.2, 0.16.4, 0.17.0). They were fixes from Sego's iPhone Safari play of v0.15.0, one branch each:

| Fix | Work |
| --- | --- |
| 1 | Buttons work while a thumb is on the stick (not click-only), are at least 44 px tall, and the pause menu scrolls from the top on short screens |
| 2 | Court view only: the menu over a still court, then a name card and the first serve. No splash flight or intro scene |
| 3 | Players look wooden: compare run, ready stance and swings frame by frame with cricket and golf, then fix |
| 4 | Stands and crowd look blocky and the backdrop barely shows. Sego chose D from the frames: open ends, thinner sides, a lower camera (built in 0.17.0, **undone in 0.19.0** after Sego played it) |

No sim changes in these.

**Then:**

| Order | Work | Comes with it |
| --- | --- | --- |
| 1 | 4.1 tutorial and ball-machine practice (done, 0.18.0) | a web app manifest and offline support; haptics on contact with an off setting (Android only) |
| dropped | New backdrops at cricket and golf level | Sego, Dec 26, 2026: little of the backdrop shows with this camera |
| 2 | Friends' playtest (guide written: `docs/PLAYTEST.md`) | Sego sends it out |
| 3 | 4.2 opponents that learn (done, 0.20.0: `docs/Slice 4.2 numbers.md`). 4.2b: make the styles show (**numbers first**) | |
| 4 | 4.3 career (done, 0.21.0) | a copy-result for the daily match, like golf's |

- **Before more visuals:** a phone frame-time budget, tested on Sego's phone.
- **After release 4, the next visual effort** goes on better player movement: swings, footwork and distinct player styles, ahead of other polish.
- **Cutscenes dropped** (Sego, Dec 26, 2026; 0.16.2): the splash, match intro, break cards and winner scene are gone. The line-call review stays.
- **No new venues for now. Online play stays off.**
- The R4a to R4d items below (net tape flicker, map pins, skylines, visual polish, balance) are no longer ahead of 4.1; their place in this order is not set.

**Phone play on record:** Dec 25 (Sego): it felt much better, so release 4 could start. A later report on iPhone Safari, v0.15.0, found the four problems above, which now come first.

## Current order (outside review, Dec 24, 2026; supersedes the order below)
`docs/Prime Time Tennis independent review.md`: **do not start release 4 yet.** One branch and PR each, merged when CI is green (Sego, Dec 25, 2026).

| Step | Work | Status |
| --- | --- | --- |
| A | Lob defence, lob-only and reference players in CI | done (Dec 25, 2026) |
| B | Replay side view frames the hitter and the ball | done (Dec 25, 2026) |
| C | Aiming, hold-for-power and flat shots rebalanced (sim change; numbers in CHANGELOG) | done (Dec 25, 2026) |
| D | Phone setup screen: venue cards first, map behind a button; portrait framing and courtside figures | done (Dec 25, 2026) |
| E | 3.6 cutscenes, "short and clean" (upgrade plan, Visuals and cutscenes) | done (Dec 25, 2026) |
| F | Recorded CC0 sounds | done (Dec 25, 2026; needs judging by ear) |
| F2 | Venues to 14: Miami, Madrid, Rome, Dubai, Shanghai, Moscow (Sego, Dec 25, 2026) | done (Dec 25, 2026), 0.12.0 |
| F3 | Venues to 20: Barcelona, Buenos Aires, Montreal, Beijing, Belgrade, Rio de Janeiro (in place of Munich; Sego, Dec 25, 2026) | done (Dec 25, 2026), 0.13.0 |
| G | 3.7b venue signatures and crowd | done (Dec 25, 2026), 0.14.0 |
| H | 3.8 laptop light and grade: the High tier | done (Dec 25, 2026), 0.15.0 |

**Versions:** 0.9.0 (Dec 25, 2026) covers steps A to C, the floating touch stick and everything built before them; 0.10.0 covers steps D and E; 0.11.0 is step F; 0.11.1 renames Halle to Leipzig; 0.12.0 is F2; 0.13.0 is F3; 0.14.0 is step G; 0.15.0 is step H; 0.16.0 is the tied hairstyles. Each later step is its own minor version.

Sego's hand play (a set on a phone, one on a laptop) is still owed; the review lists what to check. Release 4 waits for it.

## Release 4 order (Sego, Dec 25, 2026; superseded Dec 26, above)
The optional items come first, one branch, PR and minor version each:

| Order | Work | Note |
| --- | --- | --- |
| R4a | Net tape flicker; map pins easier to tap on a phone | |
| R4b | Skylines above the far stand during play | camera change: show Sego frames before merging |
| R4c | Visual polish: wet courts and puddles, replay blur and depth of field, faces and hands, banners and screens, venue fly-down | the backlog below |
| R4d | Balance: computer winners (about 21%, target 25%) and the lob | **moves the sim: numbers to Sego first** |
| R4e | 4.1 tutorial and ball machine, then 4.2 learning opponents (**numbers first**), then 4.3 career | |

Sego's hand play is still wanted; this order was chosen without waiting for it. Not in scope unless asked: mixed doubles, a different body shape for women.

## Flagship means (all must hold)
1. A new player serves and holds a five-shot rally in their first session, on phone or laptop.
2. Points are decided by choices and pressure more than by random errors.
3. Every camera shot keeps figures at a believable size; no HUD element covers a player or the ball.
4. Matches look and sound like a broadcast: replays, commentary, stats, a full crowd.
5. Reasons to return: tour, practice, challenges, records.
6. Automated checks and Sego's hand play pass for each release.

## Releases and gates
| Release | Content | Gate (before the next release) |
| --- | --- | --- |
| R1 playable and readable | camera, phone, timing, power and serve target, balance, check tools | Sego enjoys a set on a phone; outside review |
| R2 looks the part | engine figure rig, strokes, venues, crowd, lighting | contact-sheet frames and frame rate on a real phone pass |
| R3 broadcast | splash, menu, replays and charts, commentary, umpire and crowd audio, cutscenes | a match feels televised |
| R4 depth | tutorial and practice, opponents that learn, career season | every flagship test above is met |

## Slices
Status: `todo`, `building`, `PR open`, `done`. Each slice adds a CHANGELOG entry with a "Not verified" line and updates `HANDOFF.md` and `PROJECT_STATE.md`.

| Slice | Work | Borrow from | Moves the sim? | Status |
| --- | --- | --- | --- | --- |
| 1.1 | Check tools (smoke, determinism, fingerprints, phone, look sheet), CI, starter docs, engine pin to v0.10.0 | golf `tools/`, `HANDOFF.md` | no | done (PR #3, Dec 23, 2026) |
| 1.2 | Still, high broadcast camera showing both players; today's views become Classic; set the figure-size cap by eye | cricket camera, engine `camera/figuresize.js` | no | done (PR #5, Dec 23, 2026) |
| 1.3 | Phone layout: compact score bug, thumb stick and shot buttons, no keyboard hints on touch, slide-off cancel, gamepad; flip the phone CI job to a gate | golf phone work, engine `core/pad.js` | no | done (Dec 23, 2026; slide-off cancel deferred to 1.5) |
| 1.4 | Timing you can read: landing marker, contact ring, early/late/spacing word, per the aids table below | cricket `mistime.js`, `shotguide.js` | **yes: ask first** | done (Dec 23, 2026; numbers brought first, display only, fingerprints unmoved) |
| 1.5 | Hold to add power (more risk); serve placement target | new | **yes: ask first** | done (Dec 23, 2026; numbers first in PR #10, in-between curve and 300 ms hold decided by Sego) |
| 1.6 | Balance: pressure causes errors; then record baselines (`balance.baseline.json`); outside review; hand-play list | golf `balance.mjs` | **yes: ask first** | done (Dec 23, 2026; numbers in PR #13, Sego chose the recommendation: dials A, pressure x6; needs hand play) |
| 2.1 | Engine figure rig; serve, forehand, backhand, volley, smash, slide, reactions (build serve and forehand first, judge them, then the rest) | engine `figure/rig.js` | no | done in three parts (Dec 24, 2026): 2.1 (rig, serve and forehand judged), 2.1b (other moves tuned), 2.1c (low-node tier, moves seen in motion; engine v0.13.0), 2.1d (close-up pass, engine v0.14.0) |
| 2.1d | Figure close-up pass: fix what shows at 400 to 700 px tall (belt-like hoops, black V-neck, jagged sleeve and elbow joins, mitten hands, pelvis wedge, eyes, shorts length, skin shading); engine release then pin bump; add a close-up sheet to the look checks | engine `figure/rig.js` | no | done (Dec 24, 2026; engine v0.14.0; asked for by Sego after hand play; hands and face art still simple) |
| 2.1e | Compare with cricket's players (read-only) and port what makes them look better into the engine rig (hands, face, kit art, shading); engine release then pin bump | cricket `players/humanoid.js` (read only), engine `figure/rig.js` | no | done (Dec 24, 2026; engine v0.15.0; the rig was already ahead of cricket's, so the gaps were light, kit art and hands; see `docs/Slice 2.1e cricket comparison.md`) |
| 2.2 | Venues: crowd, court wear, shadows, skies, skylines; CC0 textures (rule 3 changes, asset manifest and test added) | cricket stadium, engine `scenery/` | no | done Dec 24, 2026 (sun shadows on standard, dusk light, wear, crowd, CC0 grass and clay grain; skies and skylines stay procedural) |
| 3.1 | Splash with a slow flight around a venue, skip on any tap or key, still under reduced motion | cricket home, golf `flyover.js` | no | done Dec 24, 2026 (Melbourne at dusk, 16 s ping-pong flight, any tap or key skips, reduced motion slows it to 0.35 speed; `src/splash.js`) |
| 3.2 | Menu screens, quick start, pickers, settings, help; touch, keyboard and gamepad | cricket and engine `menu/` | no | done Dec 24, 2026 (Home, Setup, Settings, Help; Quick match, picture venue cards, keyboard and gamepad focus; `src/menuscreens.js`) |
| 3.3 | Replay director with ball trace, shot placement and rally charts | cricket replay | no | done Dec 24, 2026 (trace, bounce rings, rally chart, overhead angle, Shot or Point and speed chooser, reduced motion, phone bar) |
| 3.4 | Commentary (caller and analyst, text; Off, Key moments, Full; no repeat in a set) | cricket `commentary.js` | no | done Dec 24, 2026 (`src/commentary.js`, pure; Settings row; two-line card in the caption slot; tests 104) |
| 3.5 | Umpire calls, crowd that follows pressure, recorded CC0 sounds | cricket `crowdaudio.js` | no | done (calls and crowd Dec 24; recorded sounds Dec 25, step F) |
| 3.6 | Walk-on, changeover and trophy scenes at broadcast distance | cricket cutscenes | no | done Dec 25, 2026 (step E: short aerial intro, one-card breaks behind a wipe, winner with the cup and one result card; `tools/cutshots.cjs`) |
| 3.7 | Venues, backdrops and venue selection (visual): richer backdrops per venue (skyline, sea, mountains, desert, indoor roof), a better venue picker (cricket's venue cards and world map as reference), and 3 to 5 new ATP-style venues across the world on generic names (no real tournament names or logos) | cricket stadium and `venuecard.js` (read only), engine `scenery/`, `menu/` | no | done Dec 24, 2026 (four events: Palm Springs, Monte Carlo, Tokyo indoor, Halle (Leipzig since 0.11.1); engine terrain backdrops; picker with surface chips, world map and region zoom; see CHANGELOG, Slice 3.7) |
| 3.8 | Desktop high-tier visual polish (a tier above Standard, see the backlog) | engine render helpers, cricket post (read only) | no | done Dec 25, 2026 (step H: High in Settings with bloom and grade, finer sun shadow, net shadow, floodlight glow and cones; the rest of the backlog stays open) |
| 4.1 | Tutorial and ball-machine practice | cricket `tutorial.js`, `practice.js` | no (new mode) | done (Dec 26, 2026; 0.18.0: `src/drill.js`, offline play, vibration; a real new player has not tried it) |
| 4.2 | Opponents that learn your patterns, visible styles | cricket `ai/learn.js` | **yes: ask first** | part done (Dec 26, 2026; 0.20.0 learns your aim; styles still look alike: 4.2b) |
| 4.3 | Career season: rankings, challenges, records, save code | cricket modes, golf Majors | no (new mode) | done (Dec 26, 2026; 0.21.0: `src/career.js`; not yet played by a person) |

## Backlog (not scheduled; Sego asked for these Dec 24, 2026)
Visual polish, desktop first. Built in 0.15.0: the High tier, its light and shadow items and bloom and grade. Still open: everything else below (surfaces, depth of field, motion blur, per-venue grades, figures, boards). Each item is judged on frames from `tools/lookshots.cjs` (`DESK=1`) and must not move the fingerprints. The phone tiers keep their budget: anything heavy is behind the new tier only.
- **A higher desktop tier ("High", above Standard):** off by default on phones; chosen from the quality setting, with `?quality=high` for the look tools.
- **Light and shadow:** softer, higher-resolution sun shadows with contact shadows under players, ball and net; floodlight glow and light cones at dusk and night; a gentle bloom on lights and the sun.
- **Surfaces:** sharper court and crowd textures (CC0, added to the asset manifest), wet-court sheen and puddles in rain, clay dust where the ball bounces, grass that shows wear and mowing stripes.
- **Camera and lens:** anti-aliasing at the top tier, a light depth of field in replays and close-ups, a touch of motion blur on the ball in replays, a subtle lens vignette and grade per venue.
- **Figures:** the rig's close-up pass for the top tier (more face and hand detail, cloth shading); kit variety.
- **Crowd and arena:** denser, more varied crowd; banners, big screens and sponsor boards per venue; roofs, retractable roofs and sky variety.
- **Venue picker:** the world map and filters are done (3.7). Still open: the fly-down animation from the map to the city (engine `mapzoom.js`; left out on purpose in 3.7), a live preview per card, favourites, search.
- **Checks to add with it:** a frame-time budget per tier on the look tool, and a High-tier contact sheet per venue.
- **Open from R2 (Sego's):** phone frame rate with and without shadows; hand play.

Order inside R1 matters: sim and scoring changes (1.4 to 1.6) come before baselines are recorded; the fingerprint baseline from 1.1 will be re-recorded (`--update`) in the slice that moves the sim, with the reason in the commit.

## Aids per difficulty (built in 1.4 as in this table; Sego confirmed Dec 23, 2026)
One difficulty choice sets both the aids and the opponent (today they are two settings).
| Aid | Easy | Standard | Pro |
| --- | --- | --- | --- |
| Ball landing marker | full flight | brief, after the opponent hits | none |
| Contact ring | shown | shown | none |
| Early/late/spacing word | after each shot | after each shot | after each shot |
| Help moving to the ball | strong | light | none |
| Serve target | shown | shown, with scatter | direction only |

Golf's lesson: an aim guide that shows the real physics solves every shot. The landing marker must not be a perfect solver on Easy beyond what a casual player needs, and must be checked with a scripted player (does it beat Pro?).

## Balance targets (the outside plan's own estimates, to be tuned by play)
Unforced errors at most 50% of points (today 74%), winners at least 25% (today 16%), forced errors at least 20% (today 4%); first serves in near 66%. A "match" for the balance run is the quick format, AI versus AI and a scripted human-like player (policy to design in 1.6), over every venue and difficulty, at a small default seed count with `--update` and a drift tolerance.

## Decisions
| Date | Decision | By |
| --- | --- | --- |
| Dec 23, 2026 | Tennis is the next build; golf frozen at v0.21.0 (bug fixes only) | Sego |
| Dec 23, 2026 | Scope: full parity with cricket, phone and laptop equally, CC0 assets allowed; follow the outside plan's four releases | Sego |
| Dec 23, 2026 | Start with slice 1.1 (no gameplay change); engine pin moves from v0.9.0 to v0.10.0 | Sego / Claude |
| Dec 23, 2026 | Golfer's face is fixed in the engine at the start of R2, before slice 2.1 | Sego |
| Dec 24, 2026 | R2 starts before the R1 leftovers: the outside review, Sego's hand play and the v0.9.0 release are checked together after R2 | Sego |
| Dec 23, 2026 | Each sim change (1.4 to 1.6, 4.2) is brought to Sego with numbers before it is built | Sego |
| Dec 23, 2026 | Figure-size cap 260 px (1080p) for in-play shots; cutscene close-ups exempt until 3.3 and 3.6 | Claude, set by eye on frames in 1.2 |
| Dec 23, 2026 | Three cameras: Broadcast (new default), Gameplay, Classic (the earlier broadcast) | Claude, per the outside plan |
| Dec 23, 2026 | Phone CI job warns only until 1.3, then gates (the layout problems are known and reported by the tool) | Claude, to confirm |
| Dec 23, 2026 | 1.4: keep Easy's auto-swing on groundstrokes; leave the timing window as it is until hand play on a phone gives a real press error; merge Difficulty and Assist into one setting (Easy = rookie + strong help, Standard = pro + light help, Pro = champion + none) | Sego |
| Dec 23, 2026 | Phone CI job is a gate from 1.3 (zero findings) and also runs in the deploy gate | Claude, per the instruction for 1.3 |
| Dec 23, 2026 | 1.6: balance dials A (`err` 2.2, `aiAgg` 5, then `vb` 3.1, `vs` 2.5, `serveErr` 4.9 re-solved after the level table moved), pressure x6 in the error model, looser forced-error rule (stretch over 0.45 or Q under 0.5), hold reward R4 (gentler risk curve plus the AI worse against pace), AI levels re-tuned; baseline `tools/balance.baseline.json` with `--check` in CI | Sego (the recommendation in `docs/Slice 1.6 numbers.md`), numbers re-solved by Claude |
| Dec 24, 2026 | Low-node tier: a level of detail per figure in the engine (`setLod`, v0.13.0); players full (lite on the low tier), officials and ball kids lite (minimal on the low tier) | Claude, measured in 2.1c |
| Dec 24, 2026 | Sego, after hand play on desktop: players look poor up close; wants hints during play on Easy; asks when the splash and the menu redo come. Order recommended: 2.1d (close-ups), Easy hints (a view-only slice, see HANDOFF), 2.2 venues, then R3 (3.1 splash, 3.2 menu stay in R3 unless Sego pulls them forward). Sego also said Claude may merge PRs on its own once CI is green | Sego / Claude |
| Dec 24, 2026 | 3.1 splash built to the recommendations (fixed Melbourne dusk, 16 s ping-pong flight, any tap or key skips, slower flight under reduced motion, once per page load); README cut to splash plus one gameplay frame, menu shot after 3.2 | Sego ("your recommendations") / Claude |
| Dec 24, 2026 | 3.2 menu built to the recommendations (four screens, Quick match with Easy for a first-timer, painted venue cards without the map fly-down, help as a screen and in pause) | Sego ("your recommendations") / Claude |
| Dec 23, 2026 | Slide-off cancel waits for 1.5: shots act on the press today, so there is nothing to cancel until hold-to-power exists | Claude, to confirm with 1.5 |

## Open questions for Sego (defaults shown; none blocks 1.1 to 1.3)
1. ~~Golfer's face~~ decided Dec 23, 2026: at the start of R2, before 2.1 (see Decisions).
2. ~~Figure-size cap~~ set in 1.2 (260 px); the over-cap close-ups were removed in 3.6; only the two close serve views stay exempt.
3. ~~Sim changes~~ decided Dec 23, 2026: each is brought with numbers first (see Decisions).
4. **Cricket extraction (engine phase 2) and golf's season code into the engine.** Not needed for tennis; default: leave open, revisit after R2.
5. **Golf hand play.** Still owed by Sego; golf stays frozen meanwhile.
6. **Independent review.** Default: at the end of R1, before the R2 gate.

## Risks
Timing from a distant camera may feel hard (prototype camera and timing aids together; Classic stays as fallback). Swing animation is the biggest single job (serve and forehand first). Phone frame rate with four rigged figures and a crowd (a low-detail tier from the start). Doubles and two-player mode share camera and controls: check both every release. Real GPU, phone speed, touch feel, sound and how motion looks cannot be verified here: they go on each release's hand-play list.
