# Prime Time Tennis: independent review

Dec 24, 2026 · @Swagatam Sarkar

**Do not start release 4 yet.** The game has come a long way and its checks pass, but lobbing every ball beats the computer at every level.

| Priority | Problem |
| --- | --- |
| 1 | Lob only wins 82% of points on Pro, against 29% for ordinary topspin |
| 2 | The replay’s side view misses the players and ball |
| 3 | Aiming is punished on Easy and Standard; holding for power is nearly always right |
| 4 | No hand play on a phone or laptop yet |

## How it plays

A player who only lobs beats the computer on every difficulty, so this is the first thing to fix. Scripted players with human-like delays and errors each kept one habit for 60 to 100 short matches.

Share of points won by the scripted player:

| Habit | Easy | Standard | Pro |
| --- | --- | --- | --- |
| Topspin, no aiming (reference) | 65% | 49% | 29% |
| **Lob only** | **83%** | **90%** | **82%** |
| Lob only, clay | 79% | 86% | 74% |
| Lob only, grass | 71% | 66% | 50% |
| Flat only | 67% | 62% | 38% |
| Hold for power on every shot | 74% | 63% | 41% |
| Aim at the open court | 55% | 46% | 36% |
| Aim deep | 66% | 58% | 35% |
| Drop shots only | 55% | 33% | 23% |
| Never move | 29% | 21% | 11% |

**1. Lobs break the game.** On Pro, the lob player wins nearly every match. In a 20-match probe, the computer swung and missed on most of the lobs that beat it. At those misses it stood about 16 m from the net, the furthest the code allows, with the ball about 18 m out.

The cause is in `planFor` in `src/game.js`. After a bounce it only plans to hit balls below 1.75 m, so it waits for a high lob to drop, and by then the ball is past its reach. Let it take the ball higher or earlier, allow a smash after the bounce, and give the human lob more error.

**2. Aiming is punished on Easy and Standard.** Not aiming beats aiming at the open court (65% against 55%, and 49% against 46%). Aiming helps only on Pro. Cut the error added by wide targets, or make the computer suffer more when it is moved.

**3. Two choices are nearly automatic.** Holding for power beats tapping by 9 to 14 points at every level. Flat beats topspin by 13 points on Standard. The scripted player pays no timing cost for holding, so check this one by hand.

**Smaller points:** kick, slice and wide serves change results by only a few points. Movement matters, as it should.

The balance check passes because it only plays computer against computer, which never tries these habits. Add the lob-only and reference players to CI, and require lob-only to win less than the reference.

## Phone experience

The phone layout works: the layout check passes at four screen sizes with no overlaps, and the smoke run is clean. What it does not check is whether you can see and choose comfortably.

| Issue | Where | Suggested fix |
| --- | --- | --- |
| The replay’s side view shows the umpire chair and the ball trail, with the players and ball out of frame | Landscape and portrait | Pull the side camera back, or aim it at the hitter and ball |
| Venue cards are hidden behind the map and the Play bar on the first screen | Setup, 844×390 | Cards first, map behind a button |
| Players are very small, and the ball was hard to find in still frames | Landscape play | Judge by hand; consider a tighter lens or larger ball on phones |
| Near sidelines are outside the frame | Portrait play, 390×844 | Check that a wide ball and a running player stay visible |
| Two large courtside figures sit behind the stick and buttons | Portrait play | Hide or move them for the portrait camera |

## Looks and broadcast

The game now reads as a televised match: a clear court view, a score bug, serve speeds and two-voice commentary. These gaps remain, in order of how often a player would notice.

- **Replays miss the action.** The side view frames the umpire chair while the ball and hitter are elsewhere. The high and overhead views work well.
- **Venues look alike in play.** Melbourne, Paris, London and New York differ mainly in court colour and lettering. The new backdrops are hardly visible from the match camera.
- **The crowd reads as coloured blocks** from the match camera.
- **Close-ups look like jointed mannequins.** They appear in the intro and player reactions. Faces are reasonable; elbows, hands and legs are not.
- **Cutscenes need rebuilding.** Players walk into the lens, the changeover holds on an empty chair and close-ups look stiff. The upgrade plan has the new version. Recorded sounds are also still missing.

## What to do next

Fix the lob first, then play it yourself on a phone, then continue with new slices.

1. Fix the computer’s handling of lobs, and add lob-only and reference players to CI.
2. Fix the replay side view.
3. Rebalance aiming, hold-for-power and flat shots. These change the simulation, so approve the numbers first.
4. Play a set on your phone and one on your laptop.
5. Tidy the phone setup screen, then build 3.6 and release 4.

On your own play test, check:

- [ ] Does holding for power feel risky or hard to time?
- [ ] Can you follow the ball on the phone?
- [ ] Does aiming feel worth it?
- [ ] Is the frame rate smooth?
- [ ] Do umpire calls, crowd and effects sound right?

Paste this into a Claude Code session:

```text
One slice, one branch. A scripted player that only lobs wins 82% of points
at Pro (reference player 29%). In src/game.js, planFor ignores bounced balls
above 1.75 m, so the AI is driven to its 16 m depth limit and misses.
Let the AI take lobs higher or earlier (including a smash after the bounce),
and consider more error on the human lob. Add lob-only and reference bots
to CI; lob-only must win less than the reference at all three levels.
Bring before and after numbers to me before merging.
```

**Limits of this review.** It was run on commit `3bf4065` with scripted players and software rendering. Nobody has played it by hand, and sound, frame rate, touch, gamepad, doubles, two players and the tour were not tested. The scripted players know where the computer expects the ball to arrive, and holding costs them no timing. The reviewer also wrote the upgrade plan, so it is not fully independent.
