# Changelog

## 0.38.0: easier on the eye, and a fuller tutorial (Jan 1, 2027)
Engine v0.27.0. A view and lesson change: match play, seeds and fingerprints are unchanged.
- Hands and feet move more smoothly: `tools/motion.mjs` hand jumps are down from 59 to 32 a minute and foot jumps from 54 to 16.
- Phone held upright: the court fills about a quarter more of the screen in singles. Laptop framing is unchanged.
- Tutorial: three new lessons (return of serve, volley at the net, keeping score), eleven in all.
- Each try now says what went wrong (early, late, wide, long, into the net), with a tip after two misses.
- A lesson list to replay any one lesson, progress remembered, the button being taught ringed, and the next visit starts at the first lesson not passed.
- On an upright phone the lesson view sits higher so the card does not cover the near player.
- Not verified: a real phone (touch feel, frame rate, iPhone Safari), and the movement at full speed on a real screen.

## 0.37.0: polish pass (Jan 1, 2027)
Engine v0.26.0 (rounder shoulders). A view change: fingerprints 90 of 90, determinism clean.
- The intro shows the stadium behind the logo, with a softer sound. `src/intro.js` is the same file in all four games.
- Players stand out: a warmer, stronger light from behind them, darker contact shadows, a larger ball with a short ribbon trail.
- Phone held upright: the camera looks from a little higher, so the court takes more of the screen.
- The big in-stadium board is hidden under the play camera (it was cut off and repeated the score box). It still shows in the flyover, cutaways and replays.
- The near-end court lettering reads upright.
- Watch mode shows no joystick.
- Players stand taller between shots and drop deeper on the split step; strokes turn further, hips first. Hip jumps in `tools/motion.mjs` are down from 43 to 39 a minute.
- Not verified: a real phone (frame rate, touch), the sound by ear, and the movement on a real screen (checked from still frames and numbers). The light change is subtle at play-camera distance.

## 0.36.1: a new home-screen icon (Dec 31, 2026)
- The tab, home-screen and app icons are redrawn to match the other Prime Time games: a ball over a court.
- Play is unchanged.
- Not verified: a real phone. A shortcut added earlier may keep its old picture until it is removed and added again.

## 0.36.0: Prime Time Games intro (Dec 30, 2026)
- On opening: tap, the four sports' balls form Prime Time Games, then an animated logo for this game. A tap or key moves on. About 6 seconds, with sound.
- Skipped by ?nosplash, ?intro=off, ?autostart and automated browsers; ?intro=on forces it.
- Play is unchanged.
- Not verified: a real phone, sound, and smoothness while the 3D scene loads.

## 0.35.0: players stretch for the ball (Dec 29, 2026)
Sego asked for it. View only; no sim change (fingerprints unchanged), so shot results and difficulty are as before.
- **Lunge:** on a wide ball the near leg goes out, the hips and trunk go over it and the arm reaches, with the racket pointed at the ball. A low ball gets a deeper bend and a high one a longer reach.
- **Backhand:** at full stretch one hand lets go.
- **Title screen:** a line about the stretch, above the note for phones.
- **Not verified:** how the lunge looks at full speed (checked in still frames at a close camera); low and high balls on screen; real iPhone Safari.
- **Known:** on an ordinary swing the strings are still often about 0.8 m from the ball at contact, as before.

## 0.34.3: no turned backs before the serve (Dec 29, 2026)
Bug fix from Sego's play: a player looked the opposite way. View only; no sim change.
- **Facing:** while moving to the serve or return spot, players now stay facing the net. Before, they turned to face the way they walked, so a serve could be tossed while a player (often in doubles) still had their back turned. They still turn to walk after a point and at breaks.
- **Not verified:** how the step back looks on screen.

## 0.34.2: engine v0.23.0, and a note about phones (Dec 29, 2026)
- **Engine:** pin moved from v0.22.0 to v0.23.0, the latest rig. Its face code is unchanged, and its new poses and props are opt-in and unused here, so players look and move as before. No sim change.
- **Title screen:** says that mobile is for casual play, with the version number.
- **Not verified:** real iPhone Safari.

## 0.34.1: true-to-life players (Dec 28, 2026)
Sego asked for realistic proportions. View only; no sim change (fingerprints unchanged).
- **Height:** players are drawn at about 1.70 to 1.97 m against the 23.77 m court (were 2.17 to 2.51 m). The 1.1 and 1.16 multipliers are gone.
- **Shoulders:** narrower (men use the engine's neutral build instead of the broad one, and both have less girth, which also slims the limbs a little).
- **Serve:** the server jumps into the hit (up to 0.4 m), so the racket still meets the toss.
- **Shadows** under players are smaller to match.
- **Not verified:** real iPhone Safari; how the serve jump and strokes look in motion; readability on an upright phone, where players are now smaller.

## 0.34.0: sculpted faces (Dec 28, 2026)
Sego asked for better player graphics. View only.
- **Faces:** players have the engine's sculpted head (v0.22): sockets, a nose, lips and ears, eyes that blink, and a cap shaped to the head. Officials and ball kids keep the old face, which keeps them within the low tier's part budget.
- **Fix:** a white bar no longer floats above the peak of a player's cap (it was part of the old cap).
- **Not verified:** a real phone or GPU; frame rate.

## 0.33.1: hair no longer pokes through the headbands (Dec 28, 2026)
Bug fix, view only. The sweatband (and the strap of a visor) was a plain oval, and the hair has a quiff that stands off one side, so it came through in jagged patches close up. The band is now laid on the hair's surface. 1 new test (184).

## 0.33.0: every venue in its city, new players, set breaks (Dec 28, 2026)
Sego reopened tennis for one round of looks and presentation. **No sim change:** fingerprints 90 of 90, balance as before. **Needs engine v0.21.0 or later; released pinned at v0.22.0.**
- **Backdrops:** all twenty venues have a new city, landmarks, water or hills, outer courts, trees and people, built on the scenery modules the engine took from cricket (`src/venueplan.js`, `src/venuescenery.js`, `src/landmarks.js`). The old skylines are gone. Nothing of it is drawn under the still Broadcast camera, which cannot see it (`tools/sceneryhidden.cjs` compares the pixels), so a point draws less than before.
- **Flyover:** about 5 seconds over the city and down into the match view before each match. Any key or tap skips it. Settings, "Venue flyover". Under a shut roof it cuts to the court instead.
- **Set breaks:** in best of 3, a scorecard with the sets, the win-probability line and the match stats over the city. It lasts 9 seconds and any key or tap skips it. Settings, "Set breaks".
- **Game card:** after each game, who won it, hold or break, the score and any run worth knowing. It blocks nothing.
- **Momentum and pressure:** two meters in the score bug, phones included (there, two thin lines).
- **Players:** men and women have their own builds, on the engine's smooth body. Shirts have collars, yokes, hoops, slashes and stripes; women wear dresses or pleated skirts that drape over the legs; headbands, visors, ankle or crew socks; a new racket with real strings.
- **Movement:** a change of pose carries the body's motion on instead of cross-fading, feet stay where they are put and roll from heel to toe, arms swing with the legs, and weight moves from back foot to front through a stroke. `tools/motion.mjs` measures it: planted feet sliding, 4.5% of frames before, 0.4% now; hip jolts, 91 a minute before, about 20 now. It runs in CI.
- **Light:** softer sun shadows, a softer shade under each player that follows the feet, and a warm light behind the players that never touches the court.
- **Fix:** the back wall hid the second player's row on the big scoreboard. The board is 1.45 m higher and a test checks both rows from every match camera at every venue.
- **Fix:** older clouds ended in a straight edge.
- **Title and menus:** the venue in its city behind both, and real pictures of the venues on the cards (469 KB; `tools/venuecards.cjs`).
- **README pictures and banner** retaken (`tools/readmeshots.cjs`, `tools/banner.cjs`).
- **Not improved:** hands still jump as often in a fast swing (about 120 a minute, before 132); most of that is the racket's real speed. Feet jump about as often as before when running (61 a minute, before 56).
- **Not verified:** a real phone (frame rate, heat, the first-match pause while the new bodies are built), a real GPU, High, and how the movement feels to play.

## 0.32.1: a banner; tennis is frozen (Dec 27, 2026)
- **Banner** at the top of the README, also the picture shown when the link is shared (`tools/banner.cjs`).
- **Tennis is frozen:** bug fixes only from here.
- **Not verified:** how the new link preview looks in messaging apps, which may keep the old picture for a while.

## 0.32.0: larger players, firmer shadows (Dec 27, 2026)
The last visual round before the freeze; Sego chose option B from frames. View only; no sim change (fingerprints as after 0.31.0).
- **Players** are drawn 16% larger. Officials and ball kids are unchanged.
- **Shadows:** a soft dark disc under each player in place of the faint flat one, and a darker sun shadow.
- **The change is modest,** least on an upright phone.
- **Not verified:** real iPhone Safari; whether a hit looks a few centimetres off with the larger figures (reach is the sim's and did not change).

## 0.31.0: crosscourt no longer gets the easy reply (Dec 27, 2026)
**A sim change** (fingerprint and balance baselines re-recorded). Numbers: `docs/Crosscourt numbers.md`.
- **Why it paid:** the computer always replies to the far side, so against crosscourt it could only send a straight ball, which you could reach.
- **Now:** when its open court is straight ahead, it hits wider and a bit harder. Singles only.
- **Standard:** for the scripted player that never moves back, always crosscourt wins 52% of matches (before, 76%), against 24% for not aiming (before, 38%).
- **Pro** is a little harder; **Easy** barely changes.
- **Not solved:** a scripted player that moves back to the middle and does not aim still wins almost every Standard match, and crosscourt is still strong on Easy.
- **Not verified:** how it feels to play; whether Standard is too easy or hard for a person.

## 0.30.0: a TV camera, the colour crowd back, Graphics on phones (Dec 27, 2026)
From Sego's play test of 0.29.0. View and menu only; no sim change.
- **Broadcast camera:** lower and closer (10.5 m high, before 17 m), with room above the far end for the stands, crowd and scoreboard, like the README pictures. On an upright phone it looks down at 30 degrees (before, 35).
- **Crowd:** the colourful, lit crowd and stands from before 0.28.0 replace the dark silhouettes. Second kits stay.
- **Graphics:** Settings offers Low, Standard and High on every device, phones included. A laptop now starts on **High**, a phone on Standard. The default steps down one tier if frames stay slow; a chosen tier is never changed. The setting is saved afresh, so an earlier choice has to be made again.
- **Pictures:** new README screenshots and link preview.
- **Plan:** the crosscourt fix is the one item left before tennis is frozen; the light, surroundings, rig and motion passes are dropped to the backlog.
- **Trade-offs:** the far player is about a quarter smaller, and on an upright phone the court fills about a third of the height (before, 42%). The crowd costs about 1.5 ms more of a laptop frame, and High more than Standard.
- **Not improved:** the player models and the look of their shadows.
- **Not verified:** real iPhone frame rate and heat, above all on High; laptops slower than an Apple M2.

## 0.29.0: phones start on the sharper setting (Dec 27, 2026)
Visual pass A. View only; no sim change (fingerprints as before). Laptops look as before.
- **Phones start on Standard**, not Low: 2 pixels per point instead of 1.5, real sun shadows, fine faces, fingers, wristbands and shirt lettering, and a fuller crowd.
- **A slow phone drops to Low by itself** when frames stay above 20 ms for 4 seconds (the first 3 seconds of a match are not counted). Sharpness, shadows and figure detail change at once, the crowd with the next match. It lasts until the page is reloaded. `?quality=` fixes the tier.
- **`?fps=1`** shows frame time, tier and pixel ratio on screen.
- **High** stays at 1.5 pixels per point, and Settings now says it is a little softer on Retina screens. At 2 it took 16 ms a frame at 1440x900 and 21 ms at 1728x1117 on an Apple M2, against about 14 and 17 now.
- **In the match view the change is modest:** sun shadows by day and a slightly crisper picture; night venues look nearly the same. It shows close up and in replays.
- **Measured** (Apple M2 emulating a phone, not a phone): about 3 ms a frame on Standard against 2 on Low.
- **Not verified:** real iPhone frame rate, heat and battery. An iPhone in Low Power Mode draws 30 frames a second, so it will drop to Low.

## 0.28.1: a rig sample to judge; left-handers' shirts read right (Dec 27, 2026)
Roadmap F0. View only; no sim change. Engine v0.20.0.
- **`?rig=new`** puts your player (the near one) on the engine's smooth body: no visible joins, slimmer proportions, new head, hands and shoes. Without it nothing changes. It is a sample for Sego to judge.
- **Fix:** left-handed players had their chest mark printed backwards.
- **Frames:** `node tools/rigshots.cjs` takes the same moments with and without the sample.
- **In the match view the difference is small**; it shows close up and in replays.
- **Measured** (Apple M2): frame time is the same within the noise, laptop and phone settings. The new body takes under half a second to build, once.
- **Not verified:** real iPhone Safari; how it moves on a phone; knees can look lumpy in a deep bend.

## 0.28.0: kits that stand out; a crowd in silhouette (Dec 27, 2026)
Visual pass C. View and menu only; no sim change (fingerprints and determinism as before).
- **Second shirts:** 11 of the 16 players wore a colour close to the court or its surround somewhere (blue on blue, red on clay, green on grass). Each now changes there, and the opponent changes if the two shirts look alike. A test checks every pair at every venue. London's whites are unchanged.
- **Score bar and player cards** show the shirt actually worn at the venue.
- **Crowd and stands:** Sego chose silhouettes from frames. The crowd are flat dark shapes (no legs, faces or hair) and the stands are darker, more so higher up. As many people as before, and they still stand, wave and clap. The night venues are nearly black at the top.
- **In the match view the change is small:** little of the stands shows there. It shows in upright play, replays and the title screen.
- **Measured** (Apple M2): the crowd took 2.0 to 2.7 ms of a laptop frame and now takes about 0.6 to 1.4 ms; on the phone setting it was about 0.5 ms before and after.
- **Not verified:** real iPhone Safari; frame rate on a phone; whether the ball is harder to follow against the two players in yellow.

## 0.27.0: player cards (Dec 27, 2026)
Sego asked for cards like cricket's. Menu only; no sim change (fingerprints and determinism as before).
- **Match setup:** the player dropdowns are gone. A tab for each place on court (you and the opponent; in doubles also your partner and the second opponent), then a card for each of the sixteen players, men and women apart.
- **Cards** have a drawn portrait in the player's own skin, hair and kit, with country and ranking. Cards already taken say by whom; a player who cannot be picked for that place is greyed. Doubles partners show your own draw only.
- **One panel** for the player in the open place, with serve, forehand, backhand, return, volley and speed as they play on this venue's surface. It replaces the box per player.
- **320 px screens:** the venue filter row no longer runs off the side.
- The career and slam tour still choose their player from a list.
- **Not verified:** real iPhone Safari and a gamepad. The portraits are simple flat drawings, not the 3D figures.

## 0.26.0: a taller court on an upright phone (Dec 27, 2026)
Sego chose it from frames ("35° moved down"). View only; no sim change (fingerprints and determinism as before).
- **Upright screens** (narrower than 0.85 wide to tall): the Broadcast camera looks down at 35° (before, 23°) from the same distance, and the picture sits lower, just above the stick and shot buttons. At 390x844 the court fills about 42% of the height (before, 28%); your player is about a fifth smaller, the far player no smaller.
- **Tutorial and practice** on an upright screen: the same higher view, but not moved down, so the lesson card does not cover your player.
- **Screens held sideways and laptops** are framed exactly as before.
- **Trade-off:** on short screens (Safari with its toolbars, about 390x664) the far stand and scoreboard are mostly cut off at the top.
- **Not verified:** real iPhone Safari; frame rate; whether a very deep player ever goes under the buttons in real play.

## 0.25.1: the coach hint off the near player (Dec 27, 2026)
Sego asked. View only; no sim change.
- **Coach hint (Easy, laptop):** it sat across your player's body. It now sits on the left, under the win probability bar, in place of the key instructions while it is up. Phones are unchanged. The smoke run fails if it covers the near half of the court.
- **Not verified:** the hint appearing in real play at unusual window sizes.

## 0.25.0: each venue's own character (Dec 26, 2026)
Visual pass 4 of 4. View only; no sim change (fingerprints and determinism as before).
- **Side walls** differ by venue: ivy and blooms, flower planters, stone balustrades, potted palms or cypresses, red lanterns, or a sliding light ribbon with the event's name.
- **Rim of the bowl:** canopy, pennant awning, tensile sails, arches, gold-edged eaves or an open rail. **Lighting:** a ring of banks, four masts or a lit strip.
- **Banners** with the venue's short name in the corners.
- **Time of day:** day is brighter, dusk warmer with longer shadows, night a cooler floodlit white.
- **Title screen:** the point banner and serve-speed tag no longer print over it.
- **Commentary card at 1024x768** (and other screens 3:2 or squarer): it starts higher and is set smaller. With wider fonts (Linux) it reached the near half of the court, which also held back the 0.24.3 deploy.
- **Measured** (Apple M2, 1280x720, median frame, live 0.23.0 to this): low 3.8 to 3.6 ms, standard 6.4 to 6.4 ms, High 8.4 to 8.3 ms.
- **Not verified:** phone frame rate and real iPhone Safari; the sliding ribbon in motion.

## 0.24.3: the commentary card off the court; players no longer go missing (Dec 26, 2026)
View only; no sim change.
- **Commentary card:** it covered the near player's legs and feet. It now sits beside the court: top right on a laptop, under the score on a phone held sideways. Portrait is as before. The smoke run and the phone pass now fail if it covers any of the near half of the court.
- **Missing players:** starting a match within a fifth of a second of the menu opening hid the players, officials and ball for that match. Fixed, with a check in the smoke run.
- **Not verified:** real iPhone Safari with its side insets; the card beside the line-call picture on a small screen.

## 0.24.2: the Grand Slam tour has its own tile again (Dec 26, 2026)
Sego asked. No sim change.
- **Grand Slam tour** is on the home screen next to Career. Career's season picker is gone: a career season is eight tournaments.
- **Two saved seasons:** the tour and the career are kept apart, so starting one never touches the other. A Grand Slam tour saved before this moves to its new place. Save codes carry both, and older codes still load.
- **Not verified:** a real saved season from an earlier version on the iPhone.

## 0.24.1: the camera stays on the court (Dec 26, 2026)
From Sego's play: "the game camera seems to zoom out". View only; no sim change.
- **Broadcast camera** (the default) is framed on the court: the doubles court and a little run-off, where before it kept deep run-off behind both baselines. The court is noticeably larger.
- **Name card:** before the first serve it now sits below the net in landscape, where it covered the near player at the foot of the screen.
- **No zoom during a point.** Tall screens used to tighten for the serve and ease back out as the ball was struck; now one still frame serves both.
- **Trade-off:** a player more than about 15 m behind the net can drop to the screen edge (players are within 15 m 99.9% of the time in 24 computer matches). On a tall phone the far player is smaller at the serve than before.
- **Not verified:** real iPhone Safari; whether a deep lob ever takes your player out of view in real play.

## 0.24.0: the court and courtside (Dec 26, 2026)
Visual pass 3 of 4. View only; no sim change (fingerprints and determinism as before).
- **Lines** are their own geometry, a little wider than real (7 cm, baselines 12 cm). Painted on the ground they were under a pixel wide and came out soft.
- **Surfaces:** hard courts are two colours (the playing court and its run-off) with acrylic grain and soft ageing; clay has drag-mat bands; grass has stronger stripes and a cross cut.
- **Net:** a clean white tape (the mesh no longer draws through it), 4.5 cm mesh that stays steady far off, side and bottom bands, thicker posts with a winder, singles sticks.
- **Officials and furniture:** a rebuilt umpire's chair (splayed legs, ladder, armchair, desk), two-seat benches with towel, racket bag, bottles, fridge and striped umbrella, a table, towel boxes, cameras, better line judges' chairs. Judges and the umpire wear long sleeves, ball kids shorts.
- **Boards and screens:** sponsor panels are about four times wider and read as different brands; padded walls with the venue's name once at each end; serve-speed clocks in the corners; a taller score screen.
- **Measured** (Apple M2, 1280x720, median frame, live 0.23.0 to this): low 3.6 to 3.6 ms, standard 6.3 to 6.3 ms, High 8.4 to 8.6 ms.
- **Not verified:** phone frame rate and real iPhone Safari; whether the ball stands out against the boards in real play.

## 0.23.0: players up close (Dec 26, 2026)
Visual pass 2 of 4. View only; no sim change (fingerprints as before). Engine v0.19.2.
- **Players** have a shaped chest and waist, shorts and short sleeves that stand off the legs and arms, a jaw, fuller hair and rounded shoes (the engine's new `build: 'athletic'`). Officials and ball kids are as before.
- **Rackets** have a thicker frame and grip and clearer strings, so they read from the match camera.
- **Measured** (Apple M2, 1280x720, median frame): no change from 0.22.0 beyond 0.2 ms.
- **Not verified:** phone frame rate and real iPhone Safari; a skirted player close up; how the new kit moves in replays.

## 0.22.0: a title screen, a better crowd, stronger light, bigger players (Dec 26, 2026)
Visual pass 1 of 4 (`docs/Tennis roadmap.md`, "Visual passes"). View only; no sim change (fingerprints and determinism as before).
- **Title screen** over a match in play, with the camera sweeping the stadium. Any key, click, tap or pad button opens the menu. Not shown for shared-match links or with `?nosplash=1`.
- **Crowd:** rounded seated people in quieter clothes, with the two players' colours as accents, and stair gangways up every tier.
- **Light and court:** a lower, warmer sun with less fill, a soft shade along the boards, calmer seats, and a smaller venue name on the walls (none on the side of an end wall facing a camera behind it).
- **Players** are drawn about 10% taller and broader. The sim's reach is unchanged.
- **Measured** (Apple M2, 1280x720, median frame, 0.21.0 to this): low tier 3.3 to 3.6 ms, standard 4.6 to 6.6 ms, High 6.5 to 9.8 ms.
- **Not verified:** frame rate on a phone and on real iPhone Safari; whether the racket still looks to meet the ball in replays; the look by hand on any device.

## 0.21.0: a career season, challenges, records, a save code (Dec 26, 2026)
Slice 4.3. No sim change (`src/game.js` is not edited; fingerprints and determinism as before).
- **Career** replaces the Grand Slam tour tile: a full season of eight tournaments (a smaller event on the same surface before each slam, 300 points to its winner against 1300), or the Grand Slam tour of four as before. After a season, play the next year; its first draw is seeded by last year's table. A tour saved by an earlier version carries on.
- **Challenges:** six fixed matches with a goal. Two start part-way through (at 3-3, and 0-3 down). The hardest difficulty you passed each on is marked. They do not count toward match records.
- **Records:** wins and winning runs, fastest serve, most aces, longest rally, titles, past seasons, daily streak. Singles against the computer only.
- **Save code:** records and career as text, to move to another browser. Loading asks for a second press and replaces what is there.
- **Daily match:** Copy result (score, one square per game, streak), and a streak on the home screen.
- **Fixed:** on a phone the thumb stick stayed on the menu after quitting a match.
- **Not verified:** a season or a challenge played by a person, and how hard each challenge is (the browser checks hand your side to the computer); the clipboard and pasting a code on real iPhone Safari.

## 0.20.0: opponents that learn where you aim (Dec 26, 2026)
Slice 4.2, first part. **A sim change**, for singles against the computer on Standard and Pro only.
- **The computer remembers where you aim** from each side of the court and stands toward it (`src/learn.js`). Unaimed shots teach nothing. Change it up and it has nothing to lean on.
- **It is said on screen:** a commentary line when the opponent is leaning a long way (not with commentary off).
- **Unchanged:** Easy, two players, doubles, watched matches, the tutorial and practice. Fingerprints, balance and determinism baselines are as before (they are computer against computer).
- **Numbers** (Standard, scripted player, points / matches won): always crosscourt 64 / 99% to 55 / 75%; always one side 44 / 17% to 41 / 7%; never aiming unchanged; mixing 44 / 18% to 46 / 23%. Table in `docs/Slice 4.2 numbers.md`.
- **Not verified:** how it feels against a person; whether the line is noticed or too frequent in real play; how the leaning looks in motion.
- **Still open:** the six AI styles look almost the same on court (4.2b).

## Docs: a playtest guide; new backdrops dropped (Dec 26, 2026)
No game change, so no new version.
- **`docs/PLAYTEST.md`:** one page for friends: the tutorial first (how long, where they stopped), controls, things to try and what to send back.
- **New backdrops are dropped** (Sego): little of the backdrop shows with this camera.
- **Not verified:** no friend has used the guide yet.

## 0.19.0: the closer camera and fuller stadium are back (Dec 26, 2026)
View only; no sim change. From Sego's play of 0.17.0: the camera zoomed out to show the backdrop, which is not good for play, the earlier fuller stadium was better, and the venue graphics are poor.
- **0.17.0's stadium is undone:** the camera is back to 17 m high, the end stands and end screens are back, and the side stands are full height. The per-venue far-end scenery (`src/farside.js`) is removed. The crowd figures and the link preview picture are also as before 0.17.0.
- **The lesson card on a tall phone** moved under the court, above the thumb controls: at the top it covered the far player with this camera.
- **Next:** new backdrops at the level of cricket's and golf's, shown as frames first.
- **Not verified:** real iPhone Safari and frame rate (the fuller crowd costs more than 0.17.0's).

## 0.18.0: a tutorial, a ball machine, offline play (Dec 26, 2026)
Slice 4.1. Match play is unchanged (`src/game.js` is not edited; fingerprints, determinism, balance and habits as before).
- **Tutorial** (home screen; offered first to a new player): eight lessons, one at a time, each passed by doing it: move, hit it back, slice and lob, timing, hold for power, aim, serve, then serve and hold a five-shot rally. Skip a lesson or the whole thing. Nothing is scored. You swing yourself (Standard's help) with Easy's aids, and the coach feeds and returns softly.
- **Practice** (home screen): a ball machine with pace, side and ball (each can be Random), or serve practice. It counts balls, balls landed in and well-timed swings.
- **Offline and home screen:** a web app manifest, icons and a service worker (`src/sw.template.js`), so the built game loads and plays with no connection after one visit.
- **Vibration:** a short buzz as your racket meets the ball, off in Settings. Android only: iPhone Safari has none, so the setting is not shown there.
- **Measured** (a scripted new player with a random error on each press, 20 seeds each): every run finished all eight lessons; median 92 s at 40 ms error, 136 s at 180 ms, longest 202 s. It walks to the ball perfectly, so a person will take longer.
- **Not verified:** whether a real new player gets through it; touch feel; vibration on any phone; installing to a home screen and offline play on a real iPhone or Android (offline was checked only in headless Chromium); sound; how the coach's and the machine's feeds look in motion; frame rate.

## 0.17.0: an open stadium that shows the venue (Dec 26, 2026)
View only; no sim change. Sego's iPhone play ("stands look blocky and the backdrop barely shows"; "lower the stadium far side and thin out the stadium") and choice D from the prototype frames, with more polish.
- **Open ends.** No end seats or end screens; side stands a tier lower and shallower; the far wall is low.
- **The broadcast camera is lower** (12 m, was 17 m), with the top quarter of the frame for the view. On a tall phone the court sits lower and the venue fills the screen above it.
- **Every venue has its own far end** (`src/farside.js`): planting, buildings or land, flags and one landmark, all different; water and boats at the harbour venues; a hall with lanterns or painted domes for the two indoor venues. It glows a little after dark, and the end behind the camera is not drawn.
- **Rounder crowd figures**, in colours that lean to each venue's. Fewer of them (about 40% of before), on the sides only.
- Floodlights and camera flashes moved to the sides; roof masts no longer stand across the ends; a small scoreboard at the far right corner replaces the end screens.
- New README screenshots and link preview picture.
- **Not verified:** frame rate on a phone or a real laptop GPU, real iPhone Safari, how the far end reads on a real small screen, and whether the Gameplay and Classic cameras feel right with open ends (Gameplay cuts the tops off landmarks). Frames were taken headless on a Mac.

## 0.16.4: players move their feet (Dec 26, 2026)
View only; no sim change (fingerprints and determinism unmoved). Sego's iPhone play: "players look wooden".
- **A planted foot stays planted** (`src/gait.js`): it is picked up, carried ahead and put down, instead of being dragged with the body. Stride and step rate follow ground speed; a side step opens and closes.
- **Legs keep stepping under a swing.** The sim raises the swing pose up to 0.5 s early, so most swing time was spent gliding with locked feet.
- **Split step** as the opponent strikes, and a weight shift while waiting.
- **Swings:** the hips turn part of the way, weight goes back and then through the ball, and the forehand finish passes beside the head, not over the face.
- **Lean** into starts, stops and turns. The serve and the officials are unchanged.
- **Measured** (planted foot speed as a share of body speed): four AI matches through the real stage, running 104% to 21%, swinging 108% to 8%. Pose sheet: run 2.5 m/s 49% to 14%, run 5 m/s 59% to 4%, side step 98% to 8%.
- **Not verified:** how the motion looks in real play (judged on still frames only), on a real phone, or its frame cost there; doubles and left-handers were not looked at in frames.

## 0.16.3: link previews (Dec 26, 2026)
A shared link showed only the title. It now has a description and a 1280x640 preview picture (`public/og.jpg`), with the Open Graph and Twitter tags golf and cricket use.
- **Not verified:** how the preview looks in real apps (they fetch it only from the live site, and some keep an old, bare preview cached for a while).

## 0.16.2: the court view, no cutscenes (Dec 26, 2026)
View only; no sim change. Sego's iPhone play of 0.15.0, and "the cutscenes don't look good".
- **The page opens on the menu over a still court.** The splash flight and the menu's slow orbit are gone.
- **A match starts with a name card and the first serve.** No stadium intro. The card sits along the bottom, clear of the players and controls.
- **Cutscenes removed:** ends change at once with "Change of ends"; the result card comes straight up (no winner with the cup); the Cutscenes setting is gone. London's roof no longer rolls shut in front of you; it starts shut in rain. The line-call review stays.
- "Space to skip", which printed over the Sound and Menu buttons, is gone with the scenes it skipped.
- **Instructions on court are easier to read:** the controls text and the Easy hints are larger, bright, on a solid panel.
- **Not verified:** real iPhone Safari, the change of ends in real play (players jump to the other end with only the banner), how the text reads on a real screen.

## 0.16.1: buttons on a phone (Dec 26, 2026)
View only; no sim change. From Sego's iPhone Safari play of 0.15.0.
- **Buttons work while a thumb is on the stick.** A browser sends `click` only for the first finger down, so Camera, Replay, Sound, Menu, the replay bar and the pause and result buttons did nothing for the second finger (`src/tap.js`).
- **Every button and picker on touch is at least 44 px tall** (the four tools were 34, the result card's buttons on a short screen about 30).
- **The pause menu and the tour screen scroll from their top** on a short screen; centring had put the top out of reach.
- `tools/mobile.cjs` now taps with a second finger, measures button heights and checks the top of the pause menu.
- **Not verified:** real iPhone Safari (checked with an emulated phone in Chromium), how the taller tools feel, the result card on the smallest phone.

## 0.16.0: ponytails, buns and braids (Dec 25, 2026)
View only; fingerprints match. The women who had one of these three styles on paper all wore the same long hair; they now have the real shape, on phones too (one small mesh each). Engine pin v0.18.1.
- **Not verified:** how the hair looks in motion on a real screen, and at match distance on a phone.

## 0.15.0: High graphics for laptops (step H, 3.8, Dec 25, 2026)
View only; fingerprints match (90 of 90). Standard and the phone tier are unchanged.
- **Settings, Graphics: Standard or High** (not offered on a phone; saved; Standard until you choose).
- **High:** bloom and a colour grade by time of day, with the exposure lifted so stands and corners are not darker than on Standard; a sun shadow twice as fine each way with a softer edge; a shadow under the net; a glow round the floodlight banks and a faint cone under each when the lights are on (New York keeps the strongest glare); the 9,000 crowd and sharper court that `?quality=high` already had. The net tape is greyed a little under lights so it does not glow.
- **Speed (Apple M2, 1470x830, device ratio 2, headless):** Standard about 8 ms a frame, High about 12. High draws at 1.5 pixels per CSS pixel with FXAA; at 2 with 4x anti-aliasing it took 31 to 34 ms. The net mesh reads smoother than on Standard.
- Engine pin v0.17.1 (`createPost` takes `maxRatio`, `samples` and `fxaa`).
- **Seen on frames:** the glow and cones show in the wider shots (the splash above all), not from the match camera.
- **Not verified:** High in real play on a screen (motion, how the grade feels, full-screen or external-monitor frame rate), other graphics chips. One software-rendered test run lost the WebGL context twice on High and recovered; five runs on the M2 lost none.

## 0.14.1: fewer oohs, a tighter intro (Dec 25, 2026)
From Sego's play on a phone ("the sounds are good"; "too much oohs"; "the opening cutscene does not look good"). View and sound only; fingerprints match.
- **Oohs:** none on a first-serve fault or a close call (the gasp stays); in a long rally one at the 16th shot, not on every shot from the 14th. A net cord still draws one.
- **Intro:** the camera looks steeply down on the stadium, which fills the frame with only a little of what lies beyond; it sits above the title card and follows the screen's shape. An open roof's panels are hidden for it; a shut roof is still seen from underneath.
- **Not verified:** how the new intro and the quieter crowd feel on a phone.

## 0.14.0: crowd and venue signatures (step G, 3.7b, Dec 25, 2026)
View and sound only; fingerprints match (90 of 90).
- The crowd are now seated figures with a torso, lap, arms and head (the same number as before).
- They **stand** with arms up for a set, a match, a break of serve, a deciding point and any point of 13 shots or more (your side, or everyone); **clap** after points, longer after long rallies; and **sit still** and go quiet once the server has settled, with the recorded murmur dropping.
- A low-tier phone gets the same figures and standing, without the clapping motion.
- One signature for each slam: **Melbourne** twilight along the horizon on a clear night, **Paris** red dust from bounces and slides, **London** the roof rolls shut during the intro when it rains, **New York** glare round the floodlights.
- **Not done:** skylines showing above the far stand from the match camera (it would mean changing the camera). The other 16 venues keep their landmark as their signature.
- **Not verified:** motion by eye on a real screen, frame rate with the fuller figures (a phone especially), how the hush sounds, the London roof in play.

## 0.13.0: 20 venues (F3, Dec 25, 2026)
View and data only: the 66 earlier fingerprints are unchanged; 24 were added (90 in all).
- **Barcelona** (Catalan Open, clay), **Buenos Aires** (River Plate Open, clay, dusk), **Montreal** (Laurentian Open, grass), **Beijing** (Northern Capital Open, grass, night, retractable roof), **Belgrade** (Danube Open, grass) and **Rio de Janeiro** (Guanabara Open, grass). Arena names are invented.
- The mix is now 8 hard, 6 clay and 6 grass. The Grand Slam tour and the daily match stay on the four slams.
- Map: the Americas view is now **N. America** and **S. America**, so northern pins stay apart.
- **Not verified:** the new venues on a real GPU or phone, frame rate included; how close the pins are under a thumb on a phone's map.

## 0.12.0: six more venues, 14 in all (F2, Dec 25, 2026)
View and data only: the 42 earlier fingerprints are unchanged; 24 were added for the new venues (66 in all).
- **Miami** (Biscayne Open, hard), **Madrid** (Meseta Open, clay, retractable roof), **Rome** (Seven Hills Open, clay, dusk), **Dubai** (Gulf Tennis Championships, hard, night), **Shanghai** (Huangpu Masters, hard, night, retractable roof), **Moscow** (Winter Palace Cup, indoor hard). Arena names are invented.
- Each has its own backdrop, painted card, officials' clothes and map pin. The Grand Slam tour and the daily match stay on the four slams; Surprise me now picks from 14.
- Map: Dubai is in the Asia view; the world view moved up slightly for Moscow, and a pin near the top edge puts its name underneath.
- The determinism check and the backdrop sheet now take their venue list from `src/courts.js`.
- **Not verified:** the new venues on a real GPU or phone, frame rate included; how close the pins are under a thumb on a phone's map (the cards work without it).

## 0.11.1: Halle is now Leipzig (Dec 25, 2026)
No change to play: the four Leipzig match fingerprints equal Halle's old ones; only their keys and the venue-data hash (which includes the id) were re-recorded.
- The fourth tour event is in Leipzig: **Saxony Grass Open** (was Westfield Grass Open), short code LEI, new map pin. Same arena name, surface and season.
- The backdrop now shows flat fields, a lake, an old town with a church, a tall pointed tower and a massive stone monument (the hills and grain silo went).
- Old share links, `?venue=halle` and saved settings still open this venue (`venueId` in `src/courts.js`). The smoke run checks it.
- **Not verified:** the new backdrop on a real GPU or phone.

## 0.11.0: recorded sounds (step F, Dec 25, 2026)
Sound only; sim untouched (fingerprints match).
- 17 CC0 recordings from Freesound (164 KB): three racket hits and a serve, three bounces, shoe squeaks, a slide, a stadium murmur, applause, a cheer, a gasp, an "ooh" and a groan. Sources and cuts are in `public/assets/CREDITS.md`.
- A recording replaces the synth layer where it has loaded; the synth is still the fallback, and still does the net, calls, chimes, stings, rain and thunder.
- One bounce and one slide stand for three surfaces, filtered and levelled per surface (`SURFACE_TONE` in `src/audio.js`).
- New: you hear a squeak (hard) or a slide (clay, grass) on a hard stop or change of direction (`src/footwork.js`).
- The crowd murmur loops under the synth bed and follows match pressure and suspense.
- The smoke run now checks that every file in the pack loads and decodes.
- **Not verified:** nothing was listened to. The recordings were chosen from their waveforms and spectrograms, so the choice, the levels, the loop and the mix all need ears, on a phone and a laptop. Safari and iOS decoding.

## 0.10.0 (Dec 25, 2026)
The cutscenes (step E) and the phone setup screen (step D), both below, released together, with a docs pass.
- The game's build number now comes from `package.json`. It had stayed at 0.7.0, so share links and the daily match carried the wrong build. Today's daily match changes once with this.
- README lists all eight venues, the four slams and the four circuit events apart.
- Docs brought in line with the code; old "Unreleased" headings dropped (those changes shipped in 0.9.0).
- **Not verified:** the live site on a real browser.

## Cutscenes, "short and clean" (step E, slice 3.6, Dec 25, 2026)
View and menu only; sim untouched (fingerprints match).

| Scene | Now | Length |
| --- | --- | --- |
| Intro | An aerial of the venue with the title and matchup, then the Broadcast view with a name card at each end | 6 s (was 10.5) |
| Changeover | The wide view, one card with the games and one stat, then the ends swap behind a wipe | 3 s (was 5) |
| Set break | The wide view, one card with the set score and the match stats, then the wipe | 4 s (was 6.6) |
| Match end | The winner at mid-distance holds the cup in both hands, then one result card beside them | 4.5 s (was 13.5) |

- Nobody walks during a scene: the walk to the chairs and to the trophy are gone.
- The close-up shots are deleted, and the Classic camera no longer cuts to a player after a point. The line-call review camera stands further back. Every shot is now under the 260 px figure cap (`test/figuresize.test.js`) except the Gameplay and Classic serve views, which are cameras the player picks.
- One tap or Space skips. The skip hint is at the top, clear of the buttons; the score bug and touch controls step aside during a scene and behind the result card.
- Cutscenes "short" and "off" still work; reduced motion stills the aerial and turns the wipe into a fade.
- New: `src/scenes.js` (lengths, the wipe, the changeover's stat; `test/scenes.test.js`), `tools/cutshots.cjs` (frame sheet of every scene: phone, portrait or desktop). `tools/closeshots.cjs` and `venueshots.cjs` place their own camera (`free`).
- **Not verified:** how the scenes move (frames only: Melbourne, Paris doubles and Tokyo in software rendering), sound timing, a real phone, reduced motion by eye.

## Phone setup screen and portrait play (step D, Dec 25, 2026)
View and menu only; sim untouched (fingerprints match).
- On a phone, the venue cards come first and the world map opens from a **Map** button. At 844x390 no card was visible before; a whole row is now. A phone on its side gets a tighter header and shorter cards. A laptop keeps the map open above the cards.
- Portrait play: the crowd seats within 30 m of the camera are not drawn, so the large blocks behind the stick and buttons are gone (`nearSeatsHidden` in `src/broadcastcam.js`).
- Portrait: a one-line call ("Love all") sat under the shot buttons; it now sits above them.
- Near sidelines in portrait: they are out of frame only during the serve, by design (the far player is larger). The rally frame shows the whole court, and `tools/mobile.cjs` checks that the players and ball stay on screen.
- `tools/mobile.cjs` also checks for a venue card above the Play bar and that the Map button works.
- **Not verified:** a real phone; frames were checked in software rendering, Melbourne by day.

## 0.9.0 (Dec 25, 2026)
The first version number since the flagship upgrade began. It holds everything below down to 0.8.0: R1 (play and readability), R2 (looks), R3 slices 3.1 to 3.5 and 3.7, and the first fixes from the outside review of Dec 24. It does not close any release gate: hand play on a phone and a laptop is still owed.

## Shot balance: holding, flat shots and aiming (outside review, Dec 25, 2026)
**Sim change** (fingerprints and `tools/balance.baseline.json` re-recorded). Holding for power and hitting flat were close to automatic choices, and aiming was not worth much on Easy.
- A human's error rises more steeply with power (`TUNE.risk` 0.3 to 1.6) and with the time a shot is held (`TUNE.holdErr` 0.35).
- A human's flat shot has 1.65 times the error (`TUNE.flat`).
- The computer's contact suffers more when it is on the run (`TUNE.aiMove` 0.18 to 0.6).
- `tools/habits.mjs --check` (CI) now also fails if holding or flat-only beats plain topspin by more than 8 points, or if aiming at the open court is punished.

| Points won by the scripted player, before / after | Easy | Standard | Pro |
| --- | --- | --- | --- |
| Plain topspin | 59% / 61% | 47% / 48% | 28% / 30% |
| Flat only | 67% / 59% | 63% / 49% | 42% / 35% |
| Hold for power | 73% / 62% | 62% / 50% | 42% / 36% |
| Aim at the open court | 60% / 63% | 53% / 54% | 38% / 40% |
| Aim deep | 65% / 60% | 57% / 49% | 35% / 37% |
| Lob only | 49% / 51% | 26% / 28% | 17% / 19% |

Computer against computer at Pro, Melbourne: unforced errors 50.7% to 50.1%, forced 18.2% to 20.3%, winners 23.4% to 21.5% (the plan's target is 25%), first serves 67.6% to 68.2%.
- **Not verified:** hand play: whether holding now feels risky or just bad, and whether flat is worth using. Easy and Standard are 1 to 2 points kinder to the plain player than before.

## Replay side view shows the players and the ball (outside review, Dec 25, 2026)
View only; sim untouched. The side camera stood 9 m from the centre with a narrow lens, so it saw about 7 m of a 24 m court: the umpire's chair and the trail, no players.
- It now sits above the near stand (18 m out, 12.5 m up) and zooms to the ball and the contact points either side of it (`sideSpan`, `sideFrame` in `src/replaymode.js`).
- A tall screen gets the reverse angle from the other end instead.
- **Not verified:** how the zoom feels in motion; frames were checked at 1280x720 and 390x844 in software rendering, London only.

## Floating touch stick (Sego's phone test, Dec 25, 2026)
View and input only; sim untouched. The stick felt sticky: its centre was fixed, so a thumb that had slid off the ring had to travel back past the centre before the player turned.
- The stick now appears wherever the left thumb lands in the lower left (40% of the width, 55% of the height), and its centre follows a thumb that runs past the edge. A small dead zone (`src/touchstick.js`, 3 tests); it lets go if the touch is lost or the window loses focus.
- Help text, README and QUICKSTART say to use both thumbs; on Easy the game swings for you.
- `tools/mobile.cjs` checks the stick at every size.
- **Not verified:** the feel on a real phone.

## Lob defence (first fix from the outside review, Dec 24, 2026)
**Sim change** (fingerprints and `tools/balance.baseline.json` re-recorded). Lobbing every ball beat the computer at every level. The cause: it planned to meet a lob about 18 m from the net but cannot move past 16 m, so it swung 1.7 to 2.6 m short (251 misses in 655 lobs at Pro; now 0 in 691).
- The computer no longer plans a contact it cannot stand at, or one after the second bounce.
- It takes a bounced ball up to 2.5 m (was 1.75 m), and smashes only from inside 10 m.
- The human's movement help, reach and swing are unchanged.
- **`tools/habits.mjs`:** scripted players that keep one habit; `--check` (now in CI) fails unless lob-only wins less than plain topspin at all three levels. `test/lob.test.js` (2).

| Points won by the scripted player (60 matches each) | Easy | Standard | Pro |
| --- | --- | --- | --- |
| Plain topspin, before / after | 59% / 59% | 48% / 47% | 28% / 28% |
| Lob only, before / after | 80% / 49% | 88% / 26% | 75% / 17% |
| Lob only on clay, before / after | 74% / 46% | 78% / 27% | 65% / 17% |
| Lob only on grass, before / after | 65% / 51% | 58% / 28% | 40% / 19% |

Computer against computer barely moves (rallies 6.26 to 6.26 shots a point at Pro; Paris first serve 67.1% to 69.2%).
- **Not verified:** hand play. Lob may now be too weak: it wins about as little as drop shots only.

## Slice 3.5: crowd that follows the moment, umpire and line-judge calls, a place for recorded sounds
View and sound only; sim untouched (fingerprints 42 of 42, determinism clean, tests 111). Plan agreed with Sego (Dec 24, 2026). Also: the top-down replay screenshot is gone from the README (and `docs/screenshots/replay-paris.jpg`).
- **`src/crowdaudio.js` (pure):** `reaction(kind, ctx)` turns a moment (point by reason and rally length, game and break, set, match, a pressure point before the serve, fault, net cord, long rally, big serve, a close line call, a challenge verdict) into steps (cheer level, clap, groan, gasp, ooh, suspense swell, CrowdMood kind); `perform` plays them. Louder for the human's player (1), `AWAY_SCALE` 0.55 for the other side, `NEUTRAL_SCALE` 0.85 in watch mode; a tight match (`R.leverage`) lifts levels by up to 15%. The deciding point of a set or match is always big. The ad hoc `goodFor`, `mood.hit` and `sound.cheer/clap/groan` calls in `main.js` now go through one `crowd()` helper. New: an "ooh" on a net cord and a long rally, a gasp and ooh on a line call within 5 cm, a groan on a lost challenge, a suspense swell before break, set and match points.
- **`src/umpire.js` (pure):** `scoreCall`, `gameCall` ("Game, Moretti. Moretti leads three games to two"), `setCall` ("Game and first set, ..."), `matchCall`, `lineJudge` ("Out!", "Fault!", "Let!"). Spoken only with the Announcer voice setting on, in a separate umpire voice (higher, slower, queued so it does not cut the commentary); with the voice off nothing new plays. The game call replaces the old "Game X. 3-2" caption when commentary is Off or has no line; a game that ends a set is left to the set call.
- **Recorded sounds:** `SoundFX.loadPack()` and `SAMPLE_PACK` in `src/audio.js` layer recorded files (hit, serve, cheer, gasp, groan, in `public/assets/sfx/`) over the synth, and a file that fails to load leaves the synth in charge. **The pack is empty: no sound file is shipped yet** (no CC0 source could be read and heard in this session). To add one: put the file in `public/assets/sfx/`, add it to `SAMPLE_PACK`, and add rows in `ASSET_MANIFEST.md` and `public/assets/CREDITS.md` after reading the licence on the source's own page.
- **Tests:** `test/crowdaudio.test.js` (7): scaling by side, no random or clock, each moment's reaction, levels within 0 to 1, `perform` with fakes, umpire texts, `sampleFor`.
- **Not verified:** all of it by ear (crowd levels and balance, the new ooh, gasp and suspense, the umpire voice and its queueing with commentary, line-judge shouts, the layering when a pack is added); the sample loader with a real file (none exists); whether the away-side level feels right in a human match.

## Slice 3.4: commentary (a caller and an analyst, as text; Off, Key moments, Full; no repeat in a set)
View only; sim untouched (fingerprints 42 of 42, tests 104). The commentary reads the events, the score, `m.stats` and the point log; it uses no random number and no clock. Sego chose: both voices on screen as two labelled lines, every moment type (aces, winners, double faults, pressure points, breaks, sets, long rallies, changeover chatter, challenges), Key moments as the default and the browser voice setting kept (Dec 24, 2026).
- **`src/commentary.js` (pure):** `Commentator.say(kind, ctx)` returns `{ caller, analyst, tier }` or null for `point`, `ready` (break, set and match point), `fault`, `rally` (shot 8 in Full, shot 12 in both), `game`, `set`, `break` (changeover and set break) and `verdict`. The caller says what happened (names, the winning shot's kind from the point log, the call after the point); the analyst says why it matters from the match so far (aces, first-serve %, winners v unforced errors, break points converted, streak, rally length, top speed). Wording is chosen by a counter, so the same match gives the same words.
- **Modes (Settings, "Commentary"):** **Off** (no lines; the old umpire's call and "Game X" captions stay), **Key moments** (the default: aces, winners, double faults, errors only on break, set or match point, rallies of 12 or more, breaks of serve, sets, pressure points, challenge verdicts), **Full** (also every other point, first-serve faults, holds, mid-rally lines, changeover and set-break talk). Saved as `tennis-cfg` key `commentary`. The "Announcer voice" setting still reads whatever is on screen (caller, then analyst).
- **No repeat in a set:** every text shown is remembered until the set ends (`newSet`, on the `set` event); a line whose pool is used up goes quiet instead of repeating (in Full, about 2% of points over six best-of-three matches), and the next set starts fresh. Pools: 8 to 16 callers per kind and 4 to 9 analyst lines per kind, many of them filled with stats and scores, so they rarely run out.
- **Where it shows:** the old one-line caption slot (`#cap`) is now a card with a CALLER line over a dimmer ANALYST line (a gold underline); on a phone it shows the caller, then the analyst, one line at a time, sits between the thumb stick and the shot buttons in landscape and above them in portrait, and the Easy hint (`#coach`) moves up while it shows. The umpire's call ("fifteen-love") waits while a commentary card is up. `SAY` and `say()` in `broadcast.js` are gone (replaced). `PointLog` now keeps each swing's `kind` and has `lastHit` and `topKmh`.
- **Tests:** `test/commentary.test.js` (8): modes and the setting, Off silent, Key is a subset of Full and only key tiers, no repeat in a set on 6 whole seeded matches in both modes, every point reason (ace, winner, out, double) and every event kind has lines, no `{}`, `undefined` or `NaN` in any text, a verdict line, same match same words, a used-up pool goes quiet and a new set frees it.
- **Phone gate:** `mobile.cjs` now shows a long two-line card at the serve and in a rally (and a hint) at all four sizes, in both steps, and checks it is on screen and clear of the score, tools, stick, buttons, hint, lower third, meter, serve tag and challenge prompt (`capClear`). The check waits for each step to show (CI's software GL can stall a frame for seconds; a fixed wait failed there once). Zero findings; `smoke.cjs` clean. Desktop frame judged in Full mode on Easy.
- **Not verified:** how the words read over a long session (repeat across sets is allowed, so a long match will hear the same lines again in the next set); the browser voice reading two lines (not heard); frame rate (DOM only); the changeover talk's timing against the bench cut (shown when the bumper hides, about a second before play resumes); doubles wording (a pair reads "Ferrer/Holloway" with a singular verb); whether Key moments is the right amount by hand; the analyst's claims on a very short match (stats are small early); a real phone's safe-area insets under the card.

## Slice 3.7: venues, backdrops and venue selection (four new stops, terrain backdrops, map picker)
View and data only; sim untouched (existing fingerprints 26 of 26 unchanged, determinism clean on eight venues, tests 96). Sego chose four new venues, cards with filters and a world map, a light touch on the old four, and the new venues in the picker, Surprise me and share links (Dec 24, 2026).
- **Venues (`src/courts.js`):** `EVENTS` adds Palm Springs (hard, day: desert, snow peaks, palms), Monte Carlo (clay, day: sea, hillside villas, yachts), Tokyo (indoor hard, night: closed roof always, no weather) and Halle (grass, day: parkland, a small town, hills). Generic names: invented tournaments and arenas on real cities, no logos (`test/venues.test.js` also rejects a list of real tournament names). **`VENUES` is still the four slams** because the tour and the daily match index it; `ALL_VENUES` is both lists and feeds the picker, Surprise me, share links (`gameFromLink`), `venueById` and the tests. The daily match is unchanged, so existing daily seeds do not shift. Every venue now carries `lon`, `lat` and `backdrop` tags (`validateVenue` checks them).
- **Fingerprints:** the 26 old ones unchanged; 16 new keys (venue and match per event and level) recorded with `--update` (the diff is additions only). 42 of 42.
- **Backdrops (`src/skyline.js`):** the engine's terrain maker (`scenery/terrain.js`: snow range, desert ridge, sea strip, pine and rolling hills, patchwork fields) placed round the horizon, many buildings in one instanced draw call (villas on the hill slopes, palm trees, resort and town blocks), wind turbines, yachts, a domed hall, a lattice tower and a broadcast tower at Tokyo, a church and silo at Halle. **Light touch on the four slams:** far hills (Melbourne, Paris, London), boats (Melbourne, New York), a tethered balloon at Paris. **Sky life everywhere:** a drifting flock by day and an aeroplane with a blinking light (`group.userData.step`, called from the arena's `step`). The low tier halves the busy parts and drops the far hills.
- **Indoor (`view.js`, `look.js`, `main.js`):** `venue.indoor` keeps the roof shut in any weather (`roofShutFor`), forces clear weather (the menu's weather select is disabled and says so), and adds a drum wall (dark panels with a lit band in the venue's trim colour) from the stands' rim to the roof beam so no sky or city shows from inside; from outside (city cut, fly-over) the drum and the shut roof show.
- **Picker (`main.js` `venuePicker`, `src/venuemap.js`, `src/menuscreens.js`):** Setup's "Grand slam" row is now "Venue": surface chips (All, Hard, Clay, Grass, Indoor), a world map with a pin per venue (continent outlines from the engine's `worldmap.js` plus a few islands; the selected pin is gold and named; pins of a filtered-out venue dim), region buttons that zoom the map (World, Americas, Europe, Asia, Oceania) so pins that sit close stay tappable, and eight picture cards. A card's scene now paints the venue's backdrop (mountains, desert, hills, sea and yachts, palms, a tower, a town, a city; an indoor card gets a roof) and carries a Grand Slam or Indoor badge and its backdrop words. The phone's map is nearer square and starts zoomed on the selected venue's region; it is redrawn if the window changes shape. Pins and chips are 44 px; arrows and the gamepad reach them like any button. Not saved: the chips and region are view state only (`tennis-cfg` keys unchanged).
- **Tools:** `tools/venueshots.cjs` (the city cutaway at three angles and a fly-over frame for each venue; `TIME=`, `WEATHER=`, `QUALITY=low`). `lookshots.cjs` and `determinism.mjs` now take the new ids; `test/view.test.js`, `stage.test.js`, `sim.test.js` and `menuscreens.test.js` loop over all eight venues. New: `test/venues.test.js` (8 tests: the lists, generic names, surfaces and regions, indoor rules, daily and tour kept to the slams, link round trip, map pins and zoom, card scenes).
- **Left out on purpose:** the fly-down animation from the map to the city (engine `mapzoom.js`: needs per-country outlines for tennis and is skippable anyway), favourites, search, a live 3D preview per card; the tour stays the four slams.
- **Judged on:** `lookshots.cjs` (desktop, all eight venues, day; dusk rain for three; phone size, dusk, six venues), `venueshots.cjs` (backdrops, standard tier), picker frames on desktop and a 390x844 phone. Found and fixed while judging: long tournament names overlapped on the boards and the court surround (now shrunk to fit), Tokyo was dim (an indoor venue is now lit evenly from above), `smoke.cjs` still expected four cards (now eight, a pin each, and the Indoor chip filters). `smoke.cjs` clean, `mobile.cjs` zero findings.
- **Not verified:** frame rate on any GPU or phone (the backdrop adds up to three terrain meshes of about 24k triangles each on the standard tier, instanced buildings and trees, one aeroplane; the low tier skips the far hills); backdrops at night, dusk and in rain beyond the three dusk-rain frames (venueshots judged mostly in day and the default hour); the birds and the aeroplane in motion (still frames only); the world map on a real phone (pin taps, the redraw on rotation); keyboard and gamepad focus on the pins; screen readers; the Tokyo drum wall from the broadcast and replay cameras and from outside in the fly-over beyond one frame; the picker with `?quality=standard` frame rate; a shared link to a new venue opened on an older build (it falls back to Melbourne); the new venues' play balance (only the existing sim, no balance baseline for them); software GL only.


## Slice 3.3: the replay director (ball trace, bounce marks, rally chart, overhead angle, chooser)
View only; sim untouched (fingerprints 26 of 26, tests 86). Sego chose trace, placement marks, chart, reduced motion, an overhead angle, a replay chooser, the phone pass and a README screenshot (Dec 24, 2026).
- **Trace and marks:** a dotted trace follows the ball as the replay plays (beads along the recorded path, the last shot bright, earlier ones thinner and dimmer) and a ring drops where each shot bounced: yellow for the first player, blue for the second, red when it was out. One instanced mesh each (`src/replayfx.js`). Fed by `PointLog` (`src/pointlog.js`, pure) from the events and frames the replay recorder already sees.
- **Rally chart:** a top-down court card with the swings, the numbered bounces and the route between them, plus "N shots, top X km/h" and how the point ended (`src/replaychart.js`, one SVG string; your end is at the bottom). It shows when the camera goes overhead, and is held for 4 s at the end of the replay. The Chart button shows or hides it.
- **Camera:** side, then high after the swing (as before), then a new straight-down `replayTop` after the last bounce (in the figure-size test as an in-play shot).
- **Chooser (bottom bar):** Shot (the last shot, as before) or Point (the whole point from the serve, as far back as the 900-frame recorder holds); half or quarter speed; Chart; Skip. Keys 1 to 4 and Space; a tap on the picture still skips. The picker, stick and hints are hidden while a replay plays and their room is the bar's. **Pace changed:** slow motion is now only from 1 s before the final swing to 0.9 s after (the lead-in used to be slow too); it is in `src/replaymode.js` (pure).
- **Line-call review** replays are unchanged in look except for the trace; no bar, no chart.
- **Reduced motion** (`prefers-reduced-motion` or `?reduce=1`): the trace and marks are drawn whole from the first frame, no wipe between angles, no blinking tag, no fading chart card. The slow-motion replay itself still plays; it can be skipped.
- **Phone:** the bar sits at the bottom centre, the card top right next to the tools column; `mobile.cjs` now taps Replay, checks the bar, tag, tools and card are on screen and do not overlap, that each button is 40 px or more, and that Chart, Point and Skip do what they say (zero findings).
- **README:** the four screenshots are now 800 px wide JPEGs in a two-by-two table, and a Paris clay gameplay shot and a replay shot (overhead, trace, rings, chart) were added. The overhead camera's lens is now worked out from the screen shape (`topFov`), so the whole court fits in landscape and portrait.
- **Tools:** `tools/replayshots.cjs` (side, high, overhead with chart, whole-point quarter speed; checks it ends by itself; `DESK=1`, `PHONE=portrait`, `REDUCE=1`).
- **Not verified:** how the motion looks in real time (judged on frames, software GL); frame rate on a phone; the portrait phone and reduced-motion frames beyond the gate; a replay of a point longer than the recorder holds (it starts where the ring starts); a doubles point (the chart draws four players' swings in two colours); sound during the replay; keys 1 to 4 on a keyboard in two-player mode; the overhead angle on the other three venues.

## Slice 3.2: the menu (screens, quick start, picture venue cards, help, keyboard and gamepad)
View only; sim untouched (fingerprints 26 of 26, determinism clean, tests 78). Sego chose "your recommendations" (Dec 24, 2026).
- **Screens:** the one tall card of 14 dropdowns is now Home, Setup, Settings and Help (`src/menuscreens.js`, pure, `test/menuscreens.test.js`; the DOM is in `main.js`). Home: Quick match (gold; shows "FER v HOL · Melbourne · Easy"), Match setup, Grand Slam tour, Daily match, Watch a match, Settings, How to play. Over the same live venue flight as before. A shared link adds a "Play shared match" tile on top.
- **Quick match:** starts at once on your last choices, always singles. **A first-timer (no level ever saved) gets Easy**, saved so Setup shows it; anything chosen since stays. Standard stays the default for everyone who opens Setup first.
- **Setup:** match type, four **picture venue cards** (a painted scene from each venue's own colours and time of day: `venueSceneSvg`; the engine's `venuecard.js` needs cricket's skyline data tennis does not have, and the world-map fly-down was left out for four venues), two player selects with their cards, format and difficulty as buttons (the selected one explains itself underneath), time and weather behind "More". A sticky Play match and Surprise me bar. The saved `tennis-cfg` keys are unchanged.
- **Settings:** camera, cutscenes, hints, announcer voice, volume as buttons. **Help:** controls for the device in use first (touch or keys), gamepad, what the marker, ring and word mean; also a "How to play" button in the pause panel. The long controls note is gone from the menu.
- **Keyboard and gamepad:** arrows move focus to the nearest control in that direction (`pickNext`, tested), Enter or Space selects, Esc or Backspace goes back; selects keep their own arrows. The menu owns the keyboard, so C, R, M and P no longer act behind it. Gamepad: D-pad or stick moves, A or X selects, B goes back. Focus rings on every control; touch targets at least 44 px (the phone gate checks 40).
- **Bug found by the phone gate while building (3.1's splash):** the splash opened on `pointerdown`, and the same tap's click then hit the menu tile under it (it opened the tour). It now opens on `click`. 3.1's gate did not catch it because it tapped a fixed point and never looked at what opened.
- **Tools:** `smoke.cjs` drives the screens by keyboard (arrow, Enter, Esc) and opens Settings and Help; `mobile.cjs` checks all four screens at four sizes (card width, small controls, sideways scroll, a touch drag on Setup) and still has zero findings. `autostart` (look tools) still clicks the hidden `#play`.
- **Not verified:** a real gamepad (the D-pad and button mapping was written to the pad table, not run on hardware); a real phone's touch feel and safe-area insets on the sticky bar; screen readers (buttons carry `aria-pressed` and group labels, not tried); the daily match and tour screens after the menu change beyond a smoke pass; Quick match on a long-saved `cfg` with a doubles or versus mode (it forces singles); the menu with `?quality=standard` frame rate; the venue cards' look at the four venues (judged on desktop and portrait frames).

## Slice 3.1: splash (a slow flight round Melbourne at dusk)
View only; sim untouched (fingerprints 26 of 26, determinism clean, tests 73). Sego chose "your recommendations" (Dec 24, 2026).
- **What it is:** the page opens on a splash: "PRIME TIME / TENNIS" builds letter by letter (kicker "Broadcast edition", tagline "Melbourne · Summer under the lights", prompt "Tap to start" on touch or "Press any key or click") over a slow camera flight at Melbourne, dusk, clear: high and outside past the skyline, in over the stands, down to a view of the court. One way takes 16 s, then it flies back along the same path (a ping-pong), so it never stops or cuts while it waits.
- **Skip:** any tap, click, key or gamepad button, from the first frame (no wait for the prompt). The tap starts the audio and plays the `open` sting; a short wipe leads to the menu. Once per page load (`toMenu` does not show it again); `?nosplash` and `?autostart=` (the look tools) skip it. The splash's scene is the menu's preview when the menu's venue, time and weather match; otherwise the preview is rebuilt on skip.
- **Reduced motion** (`prefers-reduced-motion`, or `?reduce=1` to try it): the splash still shows; the flight is the same path at 0.35 speed (a leg takes about 46 s), the title is there at once and the prompt does not pulse.
- **Phone:** the title scales (`clamp`), safe-area insets are respected; upright, the lens is wider and the view tilted up so the venue sits under a top-aligned title.
- **Code:** `src/splash.js` (pure path, `test/splash.test.js`: loop closes, no jumps, reduced is slower, upright is wider, `splash` leads only to `menu`), a `splash` shot in `director.js` (exempt in `figuresize.test.js`: no players), a `splash` state in `states.js`, `startSplash` and `openMenuFromSplash` in `main.js`, `#splash` in `index.html`. `smoke.cjs` and `mobile.cjs` now go through it (title inside the screen at four sizes, a key or a tap skips it).
- Judged on frames along the path (desktop 960x540, 390x844 upright, 844x390), not on `lookshots.cjs` (that is in-play and skips the splash); `mobile.cjs` zero findings, smoke clean.
- **Docs and README (same day):** the README now has two screenshots (the splash and a London gameplay frame; the four near-duplicates were cut after Sego said they were weaker than golf's and cricket's and too many); the menu shot comes with 3.2. HANDOFF, PROJECT_STATE (73 tests), QUICKSTART and the roadmap brought in line. `BUILD` in `main.js` still reads 0.7.0 against app 0.8.0: left alone on purpose (it seeds the daily match and share links); set it at the v0.9.0 release.
- **Not verified:** frame rate of the flight on a phone (standard-tier exterior: the whole bowl, skyline and crowd are in view at once); how the motion looks (judged on still frames; the dt hook runs slow on software GL); sound (the `open` sting on skip); the gamepad skip; reduced motion on a real device; the wipe; the exterior is dark at dusk (the stand walls read near black) and a canopy pillar crosses the frame at about 8 s; the title colours over the court end of the flight.

## Slice 2.2: venues (sun shadows, court wear, fuller crowd, dusk light, CC0 grain)
Look only; sim untouched (fingerprints 26 of 26, determinism clean, tests 69). Sego chose all four looks and grass and clay textures (Dec 24, 2026).
- **Sun shadows (`main.js`, `stage.js`, `rigfigures.js` `setCasting`):** the four players cast a real shadow (PCF, one 1024x2048 map over the court, `?shadows=0` off, `?shadows=1` forces them on the low tier). Officials, judges and ball kids do not cast; parts under 4 cm and see-through ones do not either. The blob under a player stays, fainter. The ball casts and its blob is hidden. **Cost: the shadow pass adds 92 draw calls for the players (23 each) plus 1 for the ball; standard goes 723 to about 816 draw calls (over the 2.1e figure by 13%); triangles unchanged.** The low tier keeps blobs (533 stays); with shadows it would be about 625.
- **Dusk light (`look.js`, `main.js`):** found while judging dusk, which 2.1e had not: the low sun raked the court and left it almost black. A `flood` light (floodlights from above, dusk only) fills it; the long warm sun shadows stay. Night and rain frames looked right and were not changed.
- **Court wear (`view.js` `paintCourt`):** grass: a trodden strip and scuffs at the baselines and service lines; clay: slide marks with a pale ridge, dust patches, footprints in the boxes; hard court: a polished band and rubber scuffs behind the baselines. Painted, no draw calls.
- **Crowd (`view.js`):** hair colours (five), darker trousers, in the same instanced draw calls; camera flashes at dusk and night (one Points draw call, 90 flashes standard, 36 low).
- **CC0 grain:** `grass-court.jpg` (ambientCG Grass001) and `clay-court.jpg` (Ground054), 512 px, 167 KB in all, multiplied onto the painted ground in the shader (fades with distance). Rule 3 in `CLAUDE.md` changed; `ASSET_MANIFEST.md`, `public/assets/CREDITS.md` and `test/assets.test.js` added. Licence read on ambientCG's own licence page, Dec 24, 2026. Skies and skylines stay procedural (no HDRIs).
- Judged on `lookshots.cjs` (desktop: day, dusk, night, rain; phone size: dusk), `closeshots.cjs`; `mobile.cjs` and `smoke.cjs` clean.
- **Not verified:** frame rate on any GPU or phone (the 93 extra draw calls and the shadow map are the risk: if short, `?shadows=0` shows the gain and the default for phones is already off); the camera flashes were never seen in a frame; the ball's real shadow (small, about 2 texels); shadows at dusk in rain and under a shut roof; wear and grain on a real screen; hard-court wear (seen only in thumbnails); rim light at dusk and night on a phone; software GL only.

## Easy hints during play (view only)
Sim untouched (fingerprints 26 of 26; tests 65). `src/hints.js` (pure, tested in `test/hints.test.js`) decides; `main.js` `tickCoach` feeds it facts the sim already shows (a ball coming, the distance to the landing marker, an opponent at the net, the human's hits and holds) and shows one line in `#coach`.
- **Which hints (Sego chose "your recommendations", Dec 24, 2026):** serve (toss, then tap again at the top; shown at the first serve of a match), move to the gold marker (when the ball is coming and the marker is more than 3 m away), lob (an opponent is within 5 m of the net after your first two shots), hold for power (after six shots with no hold), aim (after ten shots). Text differs for touch and keys.
- **Not nagging:** Easy only; one at a time, 4.5 s on screen; at least 14 s between hints; at most 6 a match; each hint stops for good after its lifetime count (serve 3, move 3, lob 3, power 2, aim 2; saved in `tennis-hints`).
- **Setting:** "Hints (Easy only)": On or Hints off (`cfg.hints`, saved in `tennis-cfg`). Standard and Pro never show hints.
- Phone gate (`tools/mobile.cjs`) and smoke clean; seen on a desktop Easy frame.
- **Not verified:** that the thresholds feel right in play (3 m, 6 and 10 shots, 14 s); the line on a real phone in portrait; two-player and doubles (hints are off in versus; doubles uses the same facts, unchecked); that a first-timer finds it enough (Sego found Easy a little hard on a first play, Dec 24, 2026: not changed, it is a sim question and waits for more play).

## Slice 2.1e: cricket's players compared, and the gaps closed (engine v0.15.0)
Look only; sim untouched (fingerprints 26 of 26, tests 61). Comparison and frames: `docs/Slice 2.1e cricket comparison.md`, `docs/figures-2.1e-compare.jpg`. Finding: the engine rig is already ahead of cricket's copy; cricket looks better because of its light (tone mapping, warm rim light, sun shadows), saturated kit art, gloves and a farther camera.
- **Light (tennis `main.js`):** Khronos neutral tone mapping and a soft warm rim light that sits behind the court as the camera sees it. `?rim=0` and `?tone=0` switch them off for comparing. This changes the colour of the whole scene a little (the court rolls off at the bright end): look at it on the four venues.
- **Kit (`rigfigures.js`):** wristbands and a chest mark in the colours of the ad boards (white on a dark shirt, dark on a light one) on players.
- **Hands (`rigfigures.js` and engine):** `hands: 'fist'`: palm, four curled fingers, a thumb. A lite figure draws a mitt.
- **Engine v0.15.0** (pin bumped from v0.14.0): the fist, lite figures with 10-sided limbs, elbow and knee seam fixes. See the engine CHANGELOG.
- Triangles on court: standard 162k to 129.8k, low 123k to 92.4k (`node tools/numbers/nodes.mjs`); nodes and draw calls unchanged (1,077 and 723 standard; 805 and 533 low).
- Judged on `tools/closeshots.cjs`, `lookshots.cjs` (four venues) and `motionshots.cjs` (serve, forehand and backhand strips). Not ported on purpose: `?toon`, `?flatlight`.
- **Not verified:** frame rate on a phone (the rim light is one more light on every lit pixel; tone mapping is cheap); how the rim light looks at dusk, night and in rain (only day frames judged); the chest mark and fingers at the Gameplay distance on a phone; sun shadows and headwear (left for 2.2 or later); software GL only.

## Slice 2.1d, the figures up close (engine v0.14.0)
Sego, after hand play on desktop (Dec 24, 2026): "the players don't look very good yet, especially up close". Look only; the sim is untouched (fingerprints 26 of 26, determinism clean, tests 61).
- **What was wrong** (seen on locked close shots, `isoA`, `isoB`, `isoServe`, 400 to 700 px tall): two torus hoops standing off the shirt like belts; a black V-neck placket; ragged seams where the sleeve meets the shoulder, elbow and knee (low-poly shapes crossing); lumpy elbow and knee balls; a pale pelvis wedge under the shirt hem; shorts that ran to the knee and read as trousers; googly eyes.
- **Engine v0.14.0** (opt-in `setKit` options, so other games do not change until they bump; engine CHANGELOG has the detail): `shirtTrim: 'plain'` (no hoops or V-neck, a longer wider hem), `sleeves: 'short'` (the sleeve ends mid upper arm in a clean ring), shorts that end mid thigh (the limb has a shirt or trouser zone and a skin zone, so the join is a ring); and for every kit: 16-sided limbs, rounder joint, shoulder and hand balls, elbow and knee balls no wider than the limb, smaller eye whites with larger pupils.
- **Tennis (`src/rigfigures.js`):** players and officials use `sleeves: 'short'`, `shirtTrim: 'plain'`. New `tools/closeshots.cjs` (a close-up sheet; `YOU=vasquez OPP=thornton` for the women's draw) so the next look change is judged close up as well as at play distance.
- **Judged:** close-ups before and after (men, and a woman in a dress), and in play with `tools/lookshots.cjs` (Gameplay on desktop, Broadcast at phone size, four venues): the figures read as before or a little cleaner; nothing is over the size cap.
- **Cost, on court (19 figures, `tools/numbers/nodes.mjs`):** nodes unchanged (standard 1,077, low 805); draw calls standard 735 to 711, low 533 (unchanged); **triangles up: standard 122k to 162k, low 96k to 123k** (the smoother limbs and balls). A phone's frame rate is the thing to check by hand; if it is short, the cheapest cut is 12-sided limbs at lod 1 and 2 (a second geometry per limb in the engine).
- **Not verified:** frame rate on any GPU or phone (the triangle rise is the risk); hands are still plain mitts (no fingers or thumb) and the face and skin shading were not redone (a bigger redesign: say if you want it); women with a ponytail or long hair close up, long sleeves, a cap close up; cricket, baseball and golf with the new rig (they keep their pins; the round limbs and eyes change them on a bump); the strokes with the new limbs (frames in play only, no `motionshots` re-run).

## Slice 2.1c, the low-node tier and the moves in motion (engine v0.13.0)
- **Measured first** (`node tools/numbers/nodes.mjs`, `parts.mjs`; software count of scene nodes, visible meshes = draw calls, and meshes that cast a shadow = shadow-pass calls). One figure was 79 nodes, 68 meshes, 49 draw calls, about 7,200 triangles. On court (4 players, umpire, 8 line judges, 6 ball kids = 19 figures): **1,501 nodes, 945 draw calls, 451 shadow-pass calls, 138k triangles.** `setCharacterDetail(false)` only hid the whites of the eyes, the mouth and the hair shapes: nodes unchanged, 57 draw calls fewer. About 17 meshes a figure were small trim (shirt hoops, V-neck, collar, sleeve cuffs, wristbands, four trouser stripes, shirt back, sponsor, pattern, ears, nose, catchlights, turban) and four were elbow and knee balls.
- **Engine v0.13.0: `figure.setLod(0 | 1 | 2)`** (per figure; engine CHANGELOG has the detail). Parts are taken out of the scene graph, not hidden, so they cost no matrix update and no draw call. Rig nodes 74, 51 (lite: no trim) and 39 (minimal: also no face and no joint balls, and no shadow).
- **Tennis (`src/stage.js` `figureLods`, `rigfigures.js`):** the four players are full detail (lite on the low tier); the umpire, line judges and ball kids are lite on every tier and minimal on the low tier. A figure carries no racket meshes unless it holds one, and a skirt is on the hips only while worn. **On court, nodes / draw calls / shadow calls / triangles:** before 1,501 / 945 / 451 / 138k; standard tier 1,077 / 735 / 451 / 122k; low tier **805 / 533 / 92 / 96k** (nodes 46% fewer, draw calls 44% fewer, shadow-pass calls 80% fewer). The sim is untouched: fingerprints 26 of 26, determinism clean. Tests 61 (new: a receiver does not hold a half backswing after a fault; the levels by role and tier, a lite player and a minimal official still pose and reach, no racket and no skirt meshes unless used).
- **Judged in play:** `tools/lookshots.cjs` for Broadcast and Gameplay, desktop (standard tier) and phone size (low tier, 844x390), four venues each: players, judges and ball kids read the same as before at every in-play distance (no figure over the size cap). New `tools/motionshots.cjs` watches a match and crops each stroke as it happens into a strip (mode, swing phase, time on every frame), with the real ball, camera and neighbours. Strips of serve, forehand and two-handed backhand on Gameplay and Broadcast: the moves read as strokes (serve: toss, trophy, racket drop, contact, finish; forehand: unit turn, racket back, contact out in front, wrap; backhand loads low and finishes high), no pops at the cross-fade, no limb or racket flicker. **One thing was wrong and is fixed (view only, `stage.js`):** after a fault (and at the end of a point) the receiver froze in a half backswing for over a second, because the sim clears the backswing prep only while a ball is incoming and waits in `result` for 1.3 s; the stage now shows `ready` in `result` unless a swing is in progress. The sim is untouched (the held pose is display data).
- **Close-ups look poor, as Sego saw by hand (desktop, Dec 24, 2026): not fixed here.** On a close shot (`isoA`, `isoB`, `isoServe` at about 600 px tall) the cause is the shared rig's art, built for a camera 15 to 20 m away: two torus hoops that stand off the shirt like belts; a black V-neck placket in the trim colour; jagged intersections where the sleeve meets the elbow ball and the forearm; mitten hands with no fingers; a pelvis sphere that shows as a pale wedge under the shirt; googly eyes; shorts that read as long trousers; hard dark skin shading. Left for the next slice (an engine art pass, then a pin bump), which should also add a close-up contact sheet to the checks.
- **Not verified:** frame rate on any GPU or a phone (software GL; the counts above are the evidence, not a measurement of speed); that the half-backswing fix looks right in play (tested by a unit test, not re-run through `motionshots`); the strokes' feel by hand; left-handers in play; the volley, smash and slide were not seen in the sampled rallies (the watch match produced serve, forehand and backhand only); how a lite figure looks close up (never shown close: officials are 40 to 90 px tall in play); `tools/mobile.cjs` and `tools/smoke.cjs` were not re-run locally (CI runs them).

## Slice 2.1b, the other moves judged and tuned
- Judged on pose strips (software GL, still frames from several sides): backhand (two hands, left hand leads), forehand and backhand volley, smash, run (side view), shuffle, walk, ready, idle, celebrate, dejected, trophy, sit, sitTowel, point, crouch, throw, wave, bow, stand; a left-hander's serve; a woman's skirt in a forehand. Changed after looking: the run stride was a lunge (shorter, higher heel kick) and the volley racket pointed straight up like an antenna from behind (now angled forward). Nothing else needed changing.
- **Not verified:** how any of it moves (only still frames); the trophy pose has no trophy in the hands (the stage's cup is separate); frame rate and the node count (79 a figure, roughly 1,500 on court; the low-node tier is still to do); a left-hander in play; `tools/lookshots.cjs` was not re-run on these changes.

## Slice 2.1, tennis figures on the engine rig (serve and forehand judged; the rest first pass)
- **Engine pin v0.12.1.** Two small engine releases were made for this slice: v0.12.0 (`setKit({ legwear: 'long' | 'shorts' | 'bare' })`, `headwear: 'none'`) and v0.12.1 (hair shows on a bare head). Defaults are unchanged, so golf is not affected.
- **`src/rigfigures.js` replaces `src/figures.js`** (the ball moved to `src/ball.js` unchanged). Same calls (`buildFigure`, `dress`, `uniform`, `pose`, same mode names), but `buildFigure(opts, scene)` now adds the figure to a scene and `dress` takes `left` for a left-hander (the rig mirrors; the stage no longer sets `root.scale`). Written like cricket's `animation.js`: a pose is a set of numbers (hips height, torso turn, grip point, racket direction and face, feet), moves are key frames sampled by the swing phase `p` with a cubic Hermite curve, a mode change cross-fades over 0.18 s, and each mode sets a face (focus on a stroke, joy on a celebration, sad when dejected). The racket is placed on the hand the rig reached; a two-handed backhand is led by the left hand.
- **Serve and forehand were judged first** on close-up frames (software GL, key frames from the front, behind and the side) and in the real game on the Melbourne and Paris contact sheets. Serve: stance side-on, rock, toss, trophy, racket drop, contact with the arm up, follow-through, settle. Forehand: unit turn, backswing, contact, follow-through, finish; slice and drop swing high to low, a lob scoops. The backhand (mirrored forehand, two hands), volley, smash, run, shuffle, walk, idle, celebrate, dejected, sit, point, crouch, throw, bow, wave and trophy are first-pass poses so the game runs; they are not yet judged.
- Players wear shorts (bare shins), women a skirt over bare legs, `dress` players a dress colour; hair styles map to the rig's (`short` crop, `swept` parted, long, ponytail, bun and braids all `long`, `bald` shaved); a cap or visor is the rig's cap (in the shirt colour).
- **Low tier and motion:** `main.js` calls `setCharacterDetail(tier !== 'low')` (the fine face is skipped on a phone) and `setSecondaryMotion` off with Reduced motion.
- Sim untouched: fingerprints 26 of 26 and determinism clean. Tests 59 (`test/view.test.js` now builds rig figures, checks every mode is finite, that the racket hand reaches serve and forehand contact within 8 cm, and that a figure is under 140 nodes; it is 79).
- **Not verified:** frame rate on a phone or any GPU (a figure is 79 nodes, about twice the old model; the stage has four players, an umpire, line judges and ball kids, so roughly 1,500 nodes; the low tier cuts only the face, not nodes: a low-node tier is still to do, and the plan's step); how the motion looks (only still frames); every move except the serve and forehand; left-handers (mirrored, only the mirror maths is checked); women's skirt and dress look at play distance (a plain cone); the `uniform` cap colour (the rig's cap takes the shirt colour, so an official's cap matches the top); shorts run to the knee; `tools/shoot.mjs` and `tools/preview.js` (updated, not run); figure-size cap (`test/figuresize.test.js` passes, but the new figure is the same height).

## Engine pin v0.10.0 to v0.11.0 (Dec 24, 2026), the new figure face
- `package.json` and the lock now pin engine v0.11.0 (a better face on the shared figure rig: hair off the brows, a cap peak on the rim, rounded brows, a soft mouth, nose, sideburns, catchlights). Look only; no tennis code changed. `npm test` 58 pass. Not verified: how the face looks at tennis camera distances, with tennis hats, headbands and hair (checked only in a golfer close-up in the engine).

## README parity (slice 1.6 follow-up, R1)
- `README.md` rewritten to golf's shape: Highlights (Play, Modes, Venues, Presentation, Made from code), Controls (keys, two players, gamepad, phone), Run it from source, Code map, Docs, Not yet checked, Repo and licence. The old stale controls and aids text is replaced by the one-choice difficulty table. The version line reads v0.8.0 until the release.
- **No screenshots yet, on purpose** (Sego, Dec 24, 2026): the figures and the look change in R2, so images taken now would go stale. Add them when the look settles.
- **Not verified:** every sentence was checked against the code or the docs by reading, not by playing; the venue table, controls and URL options come from the source, `QUICKSTART.md` and the menu text.

## Grass skid (aces on grass, Dec 24, 2026)
The open item from slice 1.6: aces on grass 10.7% of points. A sim change, done on Sego's "you recommend" after the numbers.
- **Measured** (`tools/numbers/bal/aces.mjs`, AI v AI at Pro, whole sets, 30 to 60 per cell, error bar about 0.8 points; aces as a share of all points): Moretti v Petrovic hard 6.5, clay 7.1, grass 10.2 (about 20% of serve points); Holloway v Whitaker (big servers) 13.8, 14.4, 16.5; Nakagawa v Marchetti (returners) 4.7, 5.6, 7.8; Ferrer v Vasquez 6.4, 5.4, 8.4. Grass was 2 to 3.7 points above hard for every pair; first-serve percentage and double faults hardly moved. Rookie and Champion show the same pattern.
- **Driver** (`tools/numbers/bal/grass.mjs`, one surface value at a time): the grass skid `mu` (0.30), not the bounce `e` (0.66 to 0.70 changed nothing). `mu` 0.34 / 0.38 / 0.42 gave Moretti v Petrovic 9.3 / 8.6 / 9.5, Holloway v Whitaker 13.8 / 15.0 / 15.1, Nakagawa v Marchetti 6.8 / 6.7 / 6.2 (noisy; the trend is down).
- **Changed:** `SURFACES.grass.mu` 0.30 to 0.38 (`src/courts.js`). Hard and clay are untouched.
- **Result** (baseline cell, London, Standard AI, 24 quick matches): aces 10.7 to 8.5% of points, winners 24.5 to 20.5, unforced errors 47.0 to 52.6, so grass now sits with hard and clay (aces 6.4 / 6.6, unforced 50.2 / 52.2). Re-recorded: the 5 London and grass fingerprints (`flight/grass`, `match/london/{rookie,pro,champion}`, `doubles/london`) and `london/pro` in `tools/balance.baseline.json`. The other 21 fingerprints and 4 baseline cells did not move. Tests 58 pass, determinism clean.
- **Not verified:** how grass feels by hand (a shade less skid; rallies a little longer); that aces are still higher on grass than hard for big servers (they are: 15 against 13.8); real-tour ace rates (my figures for those are from memory); the winners on grass dropped 4 points, which is a side effect to look at in play. Hard-court aces (about 13% of serve points) are also a little high; not touched.

## Portrait serve camera (phone note, Dec 24, 2026)
Sego, playing on a phone: "when I tried to serve, could not see opponent in portrait mode". Camera and look only; the sim is untouched.
- **Cause** (measured, `src/broadcastcam.js`): on a tall screen the width limits the Broadcast frame (the whole court width, 12.8 m, must fit), so the court is a thin strip and the far player is about 3.3% of the screen height (about 28 px at 390x844). Moving the camera nearer, farther or higher does not help (best 4.4%).
- **Fix:** a `broadcastServe` shot for screens narrower than 0.85 (width / height): the same still camera with a tighter box for the toss and the serve (`SEE_SERVE`: 3.4 m each side, both players stand within 1.5 m of the centre mark then). The far player is about 1.9 times as tall (lens 27 to 14 degrees at the usual phone shape). When the ball is struck the lens eases back out to the full frame in about half a second (`glide`), and eases in again at the next serve. Landscape and desktop are unchanged.
- Tests 58 pass (2 new: the tight box fits the safe frame at 0.46, 0.56 and 0.75 and shows the far player at least 1.4 times as tall; the shot choice and the glide); fingerprints 26 of 26, determinism clean, `tools/mobile.cjs` zero findings (all four sizes). Checked on frames at 390x844 (toss, then a rally ball).
- **Not verified:** on a real phone (feel of the glide, whether the opponent is big enough on a small screen, safe-area insets); the other venues and night and rain in portrait; a tablet in portrait (0.75: only 1.6 times tighter); the human's own serve view from the Gameplay and Classic cameras (unchanged: Gameplay keeps its serve shot, Classic its own).

## Easy aids against Champion (slice 1.6 follow-up)
Asked for by the roadmap (Easy must not beat Champion by a wide margin); a sim change, done after Sego said yes on the numbers (Dec 24, 2026).
- **Changed** (`TUNE.easyReach`, `TUNE.easyHelp` in `src/game.js`): Easy's extra reach 0.45 m to 0.3 m, its help toward the ball 0.7 to 0.5, and the Easy quality boost (`Q x 1.12 + 0.06`) removed. Standard and Pro are unchanged.
- **Numbers** (`tools/numbers/bal/easyaids.mjs`; scripted human with reaction delay, lag and press error; 40 sets per cell, points won, error bar about 2 points): against Champion a good player 66 to 55% (matches won 24 of 24 to 30 of 40) and a casual one 49 to 34% (10 of 24 to 0 of 40). Against the Easy level's own opponent (Rookie) good 75 to 65%, casual 61 to 50% (matches 23 of 40).
- **Grid** (reach / help, 24 sets: good v Champion, casual v Rookie): 0.2/0.3 43, 40; 0.3/0.3 49, 44; 0.2/0.5 53, 46; 0.3/0.5 56, 50 (chosen); 0.3/0.7 59, 54; today 66, 61. **No cell hits both aims** (a good player at most 53% against Champion, a casual one 55 to 60% against Rookie): the aids cannot tell the two players apart. Chosen as the middle: a good player still wins a modest majority against Champion; a casual player on Easy is level with Rookie rather than ahead of it (was 61%).
- Fingerprints (26 of 26), determinism and the balance baseline do not move: none of them run a human on Easy. Tests 56 pass.
- **Not verified:** how Easy feels by hand (a casual player's 50% against Rookie may feel flat: if so raise `easyHelp` to 0.7, which gives 54% and 59% against Champion for a good player); a real human's reaction and press error; doubles; the marker and ring are unchanged.

## Slice 1.6, balance (flagship upgrade, R1)
Decided by Sego (Dec 23, 2026): "go with your recommendation: dials A, pressure x6" (`docs/Slice 1.6 numbers.md`). The rest of that recommendation (looser forced rule, hold reward R4, re-tuned levels) was built as written; say if any should change.
- **Dials** (`TUNE` in `src/game.js`): `err` 3.0 to 2.2, `aiAgg` 2.2 to 5, `vb` 3.0 to 3.1, `vs` 2.4 to 2.5, `serveErr` 5.6 to 4.9. The first three are candidate A; `vb`, `vs` and `serveErr` were re-solved after the level table moved (a negative skill and speed at Standard changes the AI-v-AI mix, so A's `vb` 2.6 no longer held).
- **Pressure counts** (`PRESSURE_GAIN` 6): the sim's `pressure` is the plain leverage times 6, used only in the nerve of `strike()` and the serve's focus and toss. Per shot, error 11.7% at a normal point, about 12.8% on a break point and 13.9% on a set or match point (measured before the other changes). The crowd and the graphics still read the plain `R.leverage`.
- **Forced errors:** an error counts as forced when the hitter was stretched over 0.45 or the quality was under 0.5 (was 0.62 and 0.34). A change of definition, not of play.
- **The hold's reward:** `riskErr` is gentler, `(0.9 + 0.3 p^2)` over its value at a tap (full power about 1.2, was 1.4), and **the AI is worse against pace** (`paceErr`, its error up to 1.4 times as the ball it meets goes from 24 to 54 m/s). On the built sim, scripted human, points won at hold 0 / 150 / 300 ms: Standard good timing 48 / 57 / 66, exact 73 / 82 / 84; Pro good 31 / 34 / 40, exact 67 / 72 / 75; Easy 76 / 79 / 82 (bars +-3 to +-5).
- **AI levels re-tuned** (`DIFFICULTY` in `src/roster.js`): rookie skill -0.10, speed -0.06 (was -0.16, -0.10); pro -0.05, -0.03 (was 0, 0); champion 0.05, -0.03 (was 0.10, 0.06). The mix is very sensitive to the speed offset, so Champion's speed was lowered to keep its AI-v-AI mix closer to the others. The scripted human (good profile; `tools/numbers/bal/human.mjs`) now wins about 48% of points on Standard and 31% on Pro; a casual one wins 61% on Easy against the rookie and 49% against Champion.
- **Result, AI v AI at Standard** (the baseline cells, 24 quick matches each, hard / clay / grass): first serve 67 / 67 / 67%, aces 6.4 / 6.6 / 10.7% of points, double faults 2.1 / 2.8 / 2.4%, winners 24 / 25 / 25%, unforced 50 / 52 / 47%, forced 17 / 14 / 16% (targets: first serve near 66, winners at least 25, unforced at most 50, forced at least 20). From 66 / 3.9 / 2.0 / 16 / 74 / 4 (first, aces, double faults, winners, unforced, forced). Shots per point 5.6 to 6.3 (was 8.75).
- **Baselines:** `tools/balance.baseline.json` (5 cells of 24 quick matches: Standard AI on hard, clay and grass, Easy and Pro AIs on hard) and `node tools/balance.mjs --check` (a drift band: serve numbers within 2 points, winners, unforced and forced within 3, shots per point within 10%), run in the CI `sim` job; `--update` re-records. Fingerprints re-recorded (14 of 26 moved: the AI plays differently; the venue, flight, solve and rules prints did not). Determinism clean.
- Tests: 56 pass (4 new in `test/balance.test.js`, the risk-curve test updated).
- **Not verified:** how any of this feels by hand (the hold's ladder is a scripted player's, perfect at choosing nothing but timing; real press error and movement are unknown); that the points are fun at 5.6 to 6.3 shots (shorter than before; the mix targets drove it); winners 24 to 25% and forced 14 to 17% are just under their targets (25 and 20); aces on grass are 10.7%; the Champion AI's own AI-v-AI mix (winners 16%, unforced 59%) is still off the targets; **a good scripted player with Easy aids still beats a Champion AI** (67% of points; the sim's auto-swing times every Easy shot), a casual one is level with it (49 to 52%); doubles, two-player, the tour and rain, night and roof venues were not sampled; the net-margin option for the hold was not tried; the surface differences in `TUNE` were not swept; the whole of the phone and the gamepad.

## Slice 1.5, hold for power and the serve target (flagship upgrade, R1)
Decided by Sego (Dec 23, 2026), from the numbers in `docs/Slice 1.5 numbers.md`: the in-between risk curve and a 300 ms hold. The rest follows that note's recommendations (swing on release, serve target shown by level, Easy keeps its auto-swing); say if any should change.
- **Hold to add power** (`src/game.js`, `HOLD_MAX` 0.30 s): a shot key or button held charges; **the swing starts on release**, with the power held so far. Power is the stick's `0.55 + 0.25 * up/down` plus up to 0.45 for a full 300 ms hold, so a plain tap with the stick at rest is the same power as before. A hold past 300 ms stays at full. New `Match.hold`, `release` and `cancelHold`; `press` still swings at once (scripts and the debug hook). A hold is dropped when the ball dies or the point ends.
- **Risk:** for the human only, the strike's error is multiplied by `riskErr(power) = (0.85 + 0.65 p^2) / (0.85 + 0.65 * 0.55^2)`: 1.00 for a tap, 1.2 at power 0.8, about 1.4 at full. The AI's shots are unchanged. This also makes the stick's up-aim cost accuracy (it raised power for free before).
- **Easy:** the sim still swings at the best moment, now with the power charged so far (a hold you have not released is taken over). An earlier release still swings first.
- **Keyboard, gamepad and touch:** key down charges, key up swings; the pad goes through the same path. On touch, lifting over the same button swings; **sliding off the button, or a cancelled touch, drops the shot** (the slide-off cancel deferred from 1.3). Losing window focus drops a held shot. The serve is unchanged (tap, tap). The serve meter's bar shows the charge while holding.
- **Serve target** (display only, no random draw, serve physics unchanged): `Match.serveTarget()` gives where the stick is aiming and the scatter. Easy shows a dot, Standard the dot and an ellipse (1.6 spreads, about 7 serves in 10 land inside), Pro nothing. `serveContact` now reads the human's aim and depth through `humanServeAim`, `humanServeDepth` and `serveSig` (same arithmetic, same draws).
- **`hit` events** from the human carry `hold` (0 to 1) and `power`.
- **Checked on the built hold** (`tools/numbers/holdplay.mjs`, scripted human, perfect movement, Pro AI, Melbourne, 12 matches per cell, aimY 0.3 so a tap is power 0.63): points won at hold 0 / 150 / 300 ms: Pro 63 / 61 / 59% (errors per shot 0.4 / 1.3 / 2.5%), Standard 70 / 66 / 63%, Easy 76 / 78 / 75% (exact press); with 40 ms of press error Standard 66 / 63 / 57%, Easy 76 / 80 / 67%. Bars are about +-5 points. **So at this curve a hold does not pay for the scripted player: a middle hold is level with a tap, a full hold costs about 3 to 4 points on Pro and Standard.** Today's rules gave full power +7 to +10 points; the AI does not yet lose points to pace beyond the net margin. If you want a hold that wins when timed well, the curve is one line (`riskErr`), or the hold could also lower the ball's net margin or add pace the AI struggles with. That is a decision for you, with numbers, in 1.6.
- **Not a change:** the timing window, the AI, the scoring. **Fingerprints 26 of 26, determinism clean** (neither runs a human). Tests: 52 pass (7 new in `test/hold.test.js`). Smoke clean three times in a row, phone tool zero findings.
- **Smoke fix:** the run failed after merging PR #10 (docs only; "the serve did not register"): when the AI serves first the script's presses are returns that can whiff every try. `tools/smoke.cjs` now plays on until it is the human's serve.
- **Not verified:** how a hold feels in the hand (the charge meter, release timing on a phone, thumb slide-off, the keyboard and the pad); the tap's new delay (the swing now starts when you let go, a tap's length, about 60 to 120 ms, after the press); whether 300 ms is right by hand; the hold with the auto-swing on a real phone; doubles and two-player on touch; the serve target on rain, night and clay, on a tall phone, and on Pro (nothing drawn); the hold pose (a small backswing, not a drawn charge); that the hold does not pay for the scripted player at this curve (see above).

## Slice 1.4, timing you can read (flagship upgrade, R1)
Decided by Sego (Dec 23, 2026), from the numbers brought first: keep Easy's auto-swing, leave the timing window as it is, merge Difficulty and Assist into one setting.
- **One difficulty setting** (`src/level.js`, pure and tested): Easy (rookie opponent, strong help moving, landing marker for the whole flight, contact ring), Standard (the old defaults: even opponent, light help, a brief marker after the opponent hits, ring), Pro (champion opponent, no help, no marker, no ring). The menu's two selects are one; `?level=easy|standard|pro` works and the old `?difficulty=rookie|pro|champion` still maps. A saved pair of old settings carries over (the harder reading wins: champion or pro assist gives Pro, rookie or easy assist gives Easy), and a shared link's difficulty picks the level that plays it. The share link format is unchanged.
- **Landing marker** (`src/aids.js`): a gold disc and a ring that closes on the spot where the ball will first bounce on your side, read from the sim's own flight path. Easy shows it until the bounce, Standard for the first 0.45 s after the opponent's shot, Pro never. After the bounce it fades.
- **Contact ring:** a ring closes on the ball over the last 0.45 s before the best moment to swing and turns gold within 25 ms of it (Easy and Standard). On Easy the sim still swings for you at that moment unless you press earlier.
- **Early/late word** after each of your own swings, on every level: Perfect (within 25 ms and 0.25 m of ideal), Good (within 45 ms), Early or Late (to 100 ms), Very early or late, Stretched or Cramped (the ball out toward the racket hand, or jammed in), and for a miss Too early, Too late or Out of reach. Not shown when the sim swung for you on Easy, in two-player mode, or in a replay. The cut-offs come from 1420 swings of a scripted player: quality is about 0.77 within 25 ms, 0.70 within 45 ms, 0.5 to 0.6 out to 100 ms, and past 100 ms swings often miss.
- Sim side: the `hit` and `whiff` events carry `tms` (milliseconds early, +, or late, -, from the ideal contact point), `dlat` (sideways error, m) and `auto` (the sim swung). Display only: no random draw, no change to any shot. **The fingerprints match (26 of 26), determinism is clean.**
- Numbers behind the decisions (scripted player with perfect movement against the Pro AI, Melbourne, 4 quick matches per cell): the ball is reachable from about -100 to +90 ms (190 ms wide); good contact (Q 0.6 or more) spans about -60 to +35 ms; with 60 ms of press error on Pro you win 44% of points against 64% when exact. On a phone the ball is 1 to 2 px at the Broadcast camera, which is why the ring is drawn around it.
- Tests: 45 pass (5 new in `test/level.test.js`: the aids table, the migration, the word cut-offs, the landing point). Smoke, phone tool (zero findings at all four sizes), look frames at 1280x720 and 844x390 for all three levels.
- **Not verified:** how it feels in the hand (the ring and word timing, whether the marker helps or flatters, on a real phone and a laptop); the human's real press error from this camera (the plan's biggest risk; log of press offsets not built yet); whether Easy still feels like a game with the auto-swing; the marker on rain, night and clay (frames checked: Melbourne, day, clear); the marker on serves and lobs and volleys (checked on rally balls); the word on a gamepad; doubles (the partner's swings show no word); whether the Standard marker is too brief or too long by hand. The scripted player's movement is perfect, so a marker's real effect on a human's winning rate is not measured; that belongs in slice 1.6's scripted player.

## Slice 1.3, the phone layout (flagship upgrade, R1)
- **Phone layout** (`body.touch`: a coarse pointer, or a window under 640 px; a laptop is unchanged): compact score bug (two rows: name, sets, games, point; no header, win-probability bar or challenge dots), the thumb stick bottom left, big shot buttons (64x56) bottom right (three for the serve, five in a rally, wrapped in a fixed box), Camera, Replay, Sound and Menu as a column at the top right. Serve speed and the line-call graphic sit left of that column. No keyboard hints on touch: the key letters on the buttons, the hint text and the win bar are hidden, and the menu note describes the touch controls.
- **Challenging a line call on touch:** the "Challenge" banner is now a tap target (before, only X or Enter could challenge).
- **Gamepad** through the engine's `core/pad.js`: a pad press becomes a real key event, so it takes the same path as the keyboard. A topspin or serve flat, X flat or slice, B slice or kick, Y lob, right bumper drop, left bumper challenge, Start pause, Select camera, stick and D-pad move. Pad navigation of the menus waits for slice 3.2.
- Page: `touch-action: none` on the canvas, `overscroll-behavior: none` on the body, `pan-y` and `overscroll-behavior: contain` on the menu panels.
- **Phone tool: 33 findings to 0** at 844x390, 932x430, 667x375 and portrait 390x844 (the 34 reported in CI had one more, the menu scroll). The CI phone job is now a gate: `continue-on-error` and the "warnings only" wording are gone, and the job also runs in the deploy gate.
- **Menu scroll by touch in CI:** the layout checks passed in CI on the first run, but "the menu does not scroll by touch" failed at all four sizes, even with a 45 s wait, so it was not a short wait. The menu scrolls locally (old and new CSS). The tool now checks the structure (overflow-y and touch-action of the menu) and then drags with raw `Input.dispatchTouchEvent` events instead of `synthesizeScrollGesture`, which did not move the menu on the runner. Whether the old gesture failed because of the runner or the page is not established; I added `touch-action: pan-y` to the panels either way.
- **Slide-off cancel is not built.** Every shot button acts on the press (the sim starts the swing at once, and timing needs that), so there is nothing to cancel. It becomes meaningful with hold-to-power in slice 1.5, where release commits the shot and sliding off cancels it. The buttons already track the pointer per touch.
- **No sim change; the fingerprints match** (26 of 26), determinism is clean, 40 tests pass, the smoke run is clean, desktop look frame unchanged.
- **Not verified:** a real phone (safe-area insets, the browser's own chrome and gestures, thumb reach, button size by feel, two-thumb play); frame rate; the gamepad (no pad was available: the mapping is by the standard layout, untested on hardware); the stick's feel and dead zone; the tap-to-challenge banner (not exercised by a script); doubles and two-player mode on touch (the picker is hidden in two-player mode, as before); the menu scroll in CI (see above; confirmed only if the PR's phone job passes); other venues and the roof-closed and night looks at phone sizes (frames checked: Melbourne, day).

## Slice 1.2, the Broadcast camera (flagship upgrade, R1)
- **New default camera, Broadcast:** one still, high camera behind the human's baseline that keeps both players, the net and both baselines in frame (`src/broadcastcam.js`, pure maths). It never follows the ball and never cuts to a close-up mid-point or after one. The position is fixed (17 m up, 40 m back); for each screen shape the lens and tilt are solved so a must-see box (the court, room behind each baseline, a racket reaching up) fits inside safe margins, from a tall phone (aspect 0.46) to ultra-wide (2.4). On a 1080p 16:9 screen the near player is about 150 px tall and the far one about 85 px (cricket's Broadcast figure is 110 to 130 px).
- **Three cameras (C or the Camera button cycles them):** Broadcast, Gameplay (unchanged, close behind you) and **Classic**, the earlier broadcast camera with the low serve shot and the reaction close-ups after a point. A saved "broadcast" setting now means the new camera. The menu option lists all three; `?camera=classic` works.
- **Figure-size cap set: 260 px at 1080p** (twice cricket's upper figure size), chosen by eye on look-sheet frames. `test/figuresize.test.js` now fails for any in-play shot over it (Broadcast 149, Gameplay 200, Classic rally 185 px); every other shot is listed as exempt with a reason (cutscene close-ups wait for 3.6, replay angles for 3.3, several unused shots). A shot added without a class fails the test. Classic's low serve shot (595 px) and Gameplay's serve view (434 px) are exempt and listed.
- New `test/broadcastcam.test.js`: the must-see box fits at nine screen shapes, the lens stays sane, the camera stands in one place for every screen.
- Fix found while framing: from behind the near end the video board showed only its black back, a dark slab over the lower fifth of the picture. A board is now hidden while the camera is behind it.
- The phone tool's "player off screen" findings are gone (45 to 34 findings); what is left is HUD overlap, for slice 1.3. Smoke now cycles all three cameras.
- **No sim change; the fingerprints match.**
- **Not verified:** how it feels to hit from a distant camera (the plan's biggest risk: the ball is a few pixels at the far end; the landing marker of slice 1.4 is meant to help, and Classic and Gameplay stay as fallbacks); real phone sizes and the far player's legibility on a 390 px wide portrait phone (about 25 px tall); frame rate; the black-board fix at venues other than the four checked (Melbourne, Paris, London, New York); the roof-closed and night looks from this camera.

## Slice 1.1, check tools, CI and starter docs (flagship upgrade, R1)
- New pure-node checks: `tools/determinism.mjs` (42 AI-vs-AI matches over every venue and difficulty, singles, doubles and a full set, each played three times and once more in reverse order) and `tools/fingerprints.mjs` (26 hashes of venue data, ball flight per surface, the shot solver, scripted matches, win model and tour, with `tools/fingerprints.baseline.json`). Both share `tools/lib/scripted.mjs`.
- New browser tools (Playwright, not a dependency): `tools/smoke.cjs` (menu, match, serve, points, both cameras, replay, lost WebGL context), `tools/mobile.cjs` (four phone sizes: controls on screen and not overlapping, players clear of the HUD, a touch on a shot button) and `tools/lookshots.cjs` (one frame per venue, weather and time, tiled into a contact sheet).
- CI: `checks.yml` now has test, sim, browser and phone jobs (the phone job warns only until slice 1.3 fixes the layout it already reports); `pages.yml` calls it with `gate: true`. `.gitignore` covers `test-output`.
- New docs: `QUICKSTART.md`, `HANDOFF.md`, `PROJECT_STATE.md`, `docs/Tennis roadmap.md`; the outside upgrade plan is in `docs/`. `README.md` and `CLAUDE.md` list the new tools.
- Engine pin moved from v0.9.0 to v0.10.0 (adds the shared figure rig, which tennis does not use yet). 38 tests still pass. **No game change; the fingerprints were recorded on the unchanged sim.**
- The phone tool reports today's layout problems (picker over the tools bar, hint over the stick, players off screen or under the score bug at phone sizes, no `touch-action: none`), as the outside plan found; they are fixed in 1.2 and 1.3.
- **Not verified:** the new CI jobs on GitHub's runners (Linux fonts and slower software GL may need longer waits: `SLOW`); the phone tool against a real phone; frame rate and touch feel; the sim fingerprints on Node 24 (run on the local Node only); balance numbers (baseline arrives in 1.6).

## Figure-size report (camera standard, phase 1)
- New `test/figuresize.test.js`: lists every shot in `src/director.js` and prints the tallest a player appears (px at 1080p, 16:9 and portrait) against cricket's Broadcast figure (110 to 130 px). Report only; it does not fail on size yet (`CAP` is `Infinity` until set by eye). **No game change, no shot edited.**
- Pinned to engine v0.9.0 (`camera/figuresize.js`); the test now runs.
- **Not verified:** the table was produced against the tagged engine v0.9.0; the numbers are maths from the shot definitions (worst case over sample player and ball positions), not measured from a rendered frame.

## 0.8.0: own repo
- Tennis moved out of the monorepo into this repo. It depends on `@prime-time/engine` v0.8.0 (git tag) and publishes alone to GitHub Pages. **No game change.**
- **Not verified:** the live site on a real browser, audio, a real GPU and touch devices.

# Earlier history (shared monorepo changelog; entries for other games included)


## 0.8.0: cricket brought up to v9.7.0
- `games/cricket` moves from v9.2.0 to v9.7.0 (polish parts one to three: ball look, whites and kits, floodlight shadows, secondary motion, screen finish, flags and bunting, tower lights, city glow, light beams, ball-tracking line, colour-blind cues, simguard, non-striker side). Done as a three-way merge (v9.2.0 base, this fork, v9.7.0) so the engine binders were kept; the standalone cricket repo was only read, never changed.
- **Engine changes (ports of upstream display changes):** `render/fxclock.js` `scaleProfile` (Reduced motion now turns hit-stop, slow motion, shake and punch fully off); `render/fxrender.js`, `render/glguard.js` (`createRenderer`), `render/post.js` (split-tone grade, depth of field); `scenery/backdrop.js`, `cities.js`, `skylife.js` (warm windows, floodlit landmarks, tower lights, city glow); `stadium/grounddress.js` and `stadium/stadium.js` (rim flags, light beams). The cricket binder `render/connect.js` gained `grassProfile` and `SIX_NUDGE`.
- Tests: engine 23, cricket 742 (the upstream suite is 755; 13 of its tests are the engine-owned `frame_pacing`, `layout`, `safe` and `turf` files that already live in `packages/engine/test`), template 2, golf 27, baseball 19, tennis 37. `npm run site` builds.
- **Not verified:** the cricket smoke, determinism and fingerprint tools (browser, not run); how the new looks render here (the engine ports are text merges, so a stadium or backdrop frame should be compared by eye with the standalone build); the engine test count was not raised for the new engine code.

## 0.7.1: one GitHub Pages site for every game
- `npm run site` builds every game and `scripts/assemble-site.mjs` puts them in `site/<game>/` with a landing page; `pages.yml` now publishes `site/` instead of the cricket build. The result is `https://<user>.github.io/<repo>/` with `/tennis/`, `/baseball/`, `/golf/` beside it.
- New games are one line in the `GAMES` list of the script. Cricket is only linked from the landing page (it keeps its own repo and site); remove its `url` and add a build to publish a copy here instead.
- `checks.yml` runs the tests and `npm run build:all`, so a game that does not build fails the check before deploy. The cricket-only browser jobs (smoke run, determinism, balance) and the "skip the browser checks" option are removed from the workflows; the cricket tools stay in `games/cricket/tools` and can be run by hand. Cricket's unit tests still run.
- New: `DEPLOY.md`, the deployment plan, and `CLAUDE.md`, the repo rules and commands for Claude Code sessions.
- Games already use relative asset paths and per-game storage keys (`tennis-*`, `baseball-*`, `cricket-*`), so they do not clash on one site. New games must prefix their keys.
- **No engine or game change.**

## 0.7.0: Tennis doubles, Grand Slam tour, two players, challenges
- **Doubles:** you and an AI partner against two AI players. Exactly one human; the partner and both opponents are AI. Four figures on court, wide doubles alleys, serve rotation across all four players, the server's partner at the net, partners kept apart, partner kit matches the team leader, names merged on the score bug (e.g. FER/MOR). You can take a ball off your partner by getting to it before they swing.
- **Two human players** on one keyboard (singles only): P1 WASD with F G H T Y and X, P2 arrows with J K L I O and Enter, one shared camera, gold and cyan rings under the players.
- **Line-call challenges:** 3 per set. Close calls (within 0.3 m of a line) can be wrong. Press X (Enter for P2) after a call to review it: slow-motion replay, a ball-mark graphic with millimetres and an IN or OUT verdict. An overturn is free, a wrong challenge costs one. Overturned faults replay the serve, overturned out calls give the point or a replay, overturned aces and winners are handled. The AI challenges too. A CHALLENGES row sits on the score bug.
- **Grand Slam tour** (`src/tour.js`, pure and tested): a calendar year of four slams, each an 8-player draw (quarter-final, semi-final, final) in your draw, seeded by points. You play your own matches, the rest are settled from ratings with a seeded RNG. Points 180 / 360 / 720 / 1300 carry over, losing plays out the slam, season table and summary (calendar slam, year-end No. 1). Progress is saved in localStorage.
- Menu: match type select (singles, doubles, two players) with partner and second opponent pickers, and a Grand Slam tour button. Tests: tennis 37.
- **No engine change.**
- **Not verified:** audio, a real GPU, how any of it feels to a person (play was driven by scripts through key events), touch devices, the browser announcer voice. Share links do not carry the doubles line-up. The challenge rate is a little high (about 2 per match) and has not been tuned by play.

## 0.6.0: Prime Time Tennis
- New game `games/tennis` on the engine: singles against an AI opponent, one set, a quick set or best of 3, at four Grand Slam venues in real cities with generic names and no real logos: Melbourne (hard, retractable roof), Paris (clay), London (grass, roof) and New York (hard, roof). Each has its own court surface and painted markings, a stadium bowl with crowd, umpire chair, line judges, ball kids, player chairs and parasols, a retractable roof that closes in rain, and a procedural city skyline in the right style.
- 16 fictional players (8 men, 8 women) with distinct styles and ratings per surface (baseline grinder, big server, serve and volley and so on). Easy, standard and pro assist and rookie, pro and champion difficulty.
- Controls: arrows or WASD move you and aim the shot; J topspin, K flat, L slice, I lob, O drop shot. Serving is a two-press toss and timing meter (J flat, K slice, L kick). Touch stick and buttons are included but untested on a device.
- Sim: fixed-step (120 Hz) seeded physics with spin, bounce by surface, net tape, line calls, a shot solver, a human-error model and an AI that plans intercepts. Full scoring (deuce, tie-breaks, sets), serve rotation and ends swapping, and a win-probability model. Tuned with `tools/balance.mjs` to tennis-like numbers (about 70% first serves in, 3 to 7% aces, 8 shots a point).
- TV presentation: fly-over and city shots, venue and matchup bumpers, player cards, a score bug with serve marker and a win-probability bar, serve speed tag, break and set point banners, a line-call close-up, commentary captions (optional browser voice), changeover and set-break scenes with stat cards, instant replays (automatic for aces, winners and long rallies) from the side and from above, and a trophy ceremony with confetti and final stat card.
- Sound is synthesised: racket and bounce by surface, net cord, line calls, rain, roof motor, fanfare.
- Daily match and share links (`#tennis=...`). Uses engine rng, states, esc, quality, glguard, fxclock, crowd mood and sides, replay, replayrig, audio and share. **No engine change.**
- Also fixed in baseball: the banner, bumper, replay tag and wipe lost their `position: fixed` when the script reset their class, so they could draw in the page flow instead of over the screen. The CSS now sets the position on those elements.
- Tests: tennis 17 (rules, win probability, full seeded matches at every venue, determinism, tennis-like statistics, view construction for every venue, camera shots, stage and broadcast). Whole workspace adds `npm test -w games/tennis`.
- **Not in the first cut:** player-chosen serve direction beyond holding a direction key. (Doubles, the tour, two players and challenges arrived in 0.7.0.)
- **Not verified:** audio (never heard, headless only), the look and speed on a real GPU (checked with headless software rendering, so the frame rate was never measured), real touch devices, how the controls feel to a person (play was only driven by a scripted bot through key events), the browser announcer voice.

## 0.5.0: Prime Time Baseball
- New game `games/baseball` on the engine. Full 3 or 9 inning game: you pitch and bat, an AI opponent does the other half, fielders and baserunners are all AI. Balls, strikes, outs, walks, errors, force and tag plays, runs scoring, extra innings, walk-off, a result screen.
- 14 ballparks in real US cities with generic names and no real stadium brands or logos: 8 major league (San Francisco, Chicago, St. Louis, New York, Atlanta, Denver, Phoenix, Houston) and 6 minor league (Raleigh and Omaha and Salt Lake City at Triple-A, Chattanooga at Double-A, Eugene and Dayton at Single-A). Each has its own fence shape, turf colours, crowd size and procedural city skyline (metropolis, lakefront, arch, bay, peaks, mesa, sunbelt, small town, grain, river bridge, pines, steeple). 14 clubs with real cities and fictional nicknames.
- Day, dusk and night with clear, overcast, rain and fog; stadium lights come on, rain streaks and thunder, fog and sky change with the choice. Menu has "auto" for time and weather (seeded).
- TV broadcast presentation: centre-field camera with named shots and cuts, score bug with count and bases, win-probability bar, strike-zone pitch tracker, pitch speed and type, batter and pitcher lower-thirds, line score, bumper cards, instant replay with tag and wipe, optional browser-speech announcer.
- Cutscenes: opening fly-over with LIVE, venue and matchup bumpers; half-inning orbit with line score; home-run sequence (bleachers then crowd, horn, organ); final card with Rematch, New game, Copy link. All skippable and switchable in the menu.
- Sound, all synthesised: bat crack, mitt pop, umpire calls, organ riffs, crowd (reacts to pressure), rain, thunder, chimes. Touch controls and portrait layout.
- Daily game and share links (`?a=&h=&i=&p=&t=&w=`). Uses engine rng, states, esc, quality, glguard, fxclock, crowd, replay, replayrig, audio and share. **No engine change.**
- Tests: baseball 19 (park data, geometry, flight, rules, win probability, determinism, 30 seeded full games, view construction for every park, time and weather, camera shots). Whole workspace: engine 23, cricket 714, template 2, golf 27, baseball 19. Seeded-sim balance over 30 nine-inning games: about 2.9 runs per team, 17% strikeouts, 6% walks, 2% home runs.
- **Not in the first cut:** stealing, bunting, pitching changes, pinch hitters, fielding or baserunning control, Home Run Derby.
- **Not verified:** audio (never heard; headless only), the look on a real GPU (checked with headless software rendering at low quality), real touch devices, the browser announcer, the home-run cutscene, replay, rain and human pitching and batting flows were only exercised in part. Cricket smoke, determinism and fingerprint tools were not run.

## 0.4.0: realistic golf courses
- Golf courses rebuilt. The ground has real elevation (a height function with fall, rolling hills, mounds, plateaus, bunker bowls, carved lakes, tilted and humped greens). The ball now follows it: bounces use the surface normal, rolling accelerates down slopes, putts break.
- Natural hole shapes: curved fairway ribbons with first cut, dogleg paths, irregular greens, fringe, kidney bunkers, ponds, creeks, island greens. A hole designer (`design.js`) turns a short spec into the shapes, a 2 m surface grid, trees and a validator (slopes, surfaces, length).
- Three courses of six holes, each with its own look and wind: Meridian Links (links), Cedar Ridge (parkland), Mesa Verde (desert). Tree kinds are pine, oak, palm, cactus, rock and shrub; trees are solid and stop low shots.
- New view: a 3D terrain mesh with a baked texture (mown stripes, fringe, bunker edges, shallow-water rings), water planes, instanced trees with shadow blobs, a sky dome with clouds, theme lighting and fog, a minimap, and a predicted-shot line.
- New HUD and controls: pin height above or below the ball, lie and slope, surface, a caddie on C (suggests a club, aim and power), course choice in the menu, best score per course, share links carry the course.
- Tests: golf 27 (was 16): terrain, slopes, trees, predicted shots, a caddie playing every hole of every course, view construction. Whole workspace: engine 23, cricket 714, template 2, golf 27. No engine change.
- Not run here: the game in a real browser (none available), so the look in 3D and the feel of the controls are unchecked. The painted ground textures and top-down layouts were rendered to images and checked by eye. Cricket smoke, determinism and fingerprint tools were not run.

## 0.3.0: Prime Time Golf
- New game `games/golf` on the engine: six holes (Meridian Links), four clubs, seeded wind, sand, water and out-of-bounds, sloped greens, a scorecard, a daily round and share links. Playable with keyboard, mouse drag or touch.
- Pure sim in `src/sim.js` (ball flight with drag and wind, bounce and roll by surface, cup capture, strokes and penalties, a flat-ground distance guide) and course data in `src/course.js`.
- Browser layer in `src/main.js` and `src/view.js`: the ground is painted from the hole's shapes onto one canvas texture, nothing is a file.
- Uses engine `rng`, `states`, `esc`, `quality`, `glguard`, `lens`, `audio` and `share`. No engine change was needed.
- Tests: golf 16 (physics, determinism, every hole finished by a computer player over 40 seeds, water, slope, putting, scoring, course data, view construction). Whole workspace: engine 23, cricket 714, template 2, golf 16.
- Not run here: the game in a real browser (none available), so the look and the feel of the controls are unchecked. The six holes were painted to an image and the layout checked by eye.

## 0.2.0: more extraction, a thinner game layer
- Engine grows from 26 to 48 modules. Game files that mixed generic code and cricket data now keep a thin binder with the same exports, so callers and tests are unchanged.
- Venues and stadium: `venueregistry`, `stadium` (scoreboard, celebration and sight-screen options), `groundprofile` generator, `grounddress`, `rural`, `crowd` base, `mapzoom`.
- Core: `eventlog`, `states`, `input`, `pad`, `touchlog`, `bugreport`.
- Presentation: `audio` synth base, `fxclock`, `replay`, `replayrig`, `lens`.
- Modes: `competition`, `series`, `savecode`, `share`.
- Tests: engine 23 (was 16), cricket 714, template 2; no cricket test edited.
- Differential checks against the original repo are identical except the order of validation messages for a broken venue entry (details in ENGINE.md).
- Not run here: smoke, determinism and fingerprint tools (no browser available).

## 0.1.0: engine extraction
- Forked from prime-time-cricket v9.2.0 (the original repo is untouched).
- npm workspaces: `packages/engine` (26 modules), `games/cricket` (the game, version unchanged at 9.2.0), `games/_template`.
- 119 imports rewritten to `@prime-time/engine/...`; no behavior change intended or made.
- Added `packages/engine/test/boundary.test.js` (the engine may not import a game), the template game and ENGINE.md.
- Tests: 727 before the split (714 + 13 moved to the engine), 732 now with the new boundary and template tests. Three tests changed paths only (esc, landmarks, release/version).
- CI: workflows run the browser tools from `games/cricket` and publish `games/cricket/dist`.
- Not run here: smoke, determinism and fingerprint tools (no browser available).
