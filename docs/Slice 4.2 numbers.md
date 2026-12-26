# Slice 4.2 numbers: opponents that learn

Dec 26, 2026. Sego asked for numbers while friends play, then to go ahead with the recommendation. Built in 0.20.0.

**How measured:** `node tools/numbers/learn/sweep.mjs 150` (scripted human, Ferrer's opponent is Petrovic as AI, human plays Moretti, Melbourne, quick format, 150 matches a cell). The script walks to the ball better than a person, so read the differences, not the levels. Cells are points won % / matches won %.

## What was built
The computer remembers where you aim from each side of the court (about the last eight shots) and stands toward it when it recovers. Unaimed shots teach nothing. Singles against the computer only. Strength: Rookie (Easy) 0, Pro (Standard) 1, Champion (Pro) 1.5. When it leans 0.9 m or more, a commentary line says so, at most once in ten points.

## Standard: before and after
| Habit of the scripted player | before | after |
| --- | --- | --- |
| never aims | 48.0 / 38 | 48.0 / 38 |
| mixes left and right | 44.2 / 18 | 45.9 / 23 |
| always one side | 44.4 / 17 | 40.6 / 7 |
| always crosscourt | 64.2 / 99 | 54.6 / 75 |
| always down the line | 34.2 / 2 | 32.0 / 1 |
| always to the open court | 45.1 / 21 | 46.5 / 20 |

On Pro (strength 1.5), always crosscourt goes from 46.5 / 29 to 37.1 / 1, and mixing from 31.9 to 35.2. Easy is unchanged.

## Found on the way
- **Aiming crosscourt is much the strongest habit** (64% of points on Standard against 48% for not aiming), and down the line much the weakest (34%). Learning narrows this but does not remove it: a balance question for later.
- **Tried and left out** (in a prototype, strength 1): a returner that leans to your usual serve, and standing closer against frequent drop shots. Neither changed the result at any size tried (serve about 43% for the scripted player, or worse for the AI when it leaned away; drop about 38 to 39%).
- **Standing further over (0.6 to 1.2 of the way)** made the AI worse against a player who mixes (43.5 to 47.6), so it stays at 0.6.

## Not done: visible styles
The six AI styles barely differ today. Computer against computer, the same opponent for all, 40 matches each (`node tools/numbers/learn/styles.mjs 40`):

| Style | topspin | flat | slice | lob | drop | net points |
| --- | --- | --- | --- | --- | --- | --- |
| baseline grinder | 62% | 17% | 21% | 0% | 0% | 0% |
| power | 64% | 20% | 16% | 0% | 0% | 0% |
| big server | 59% | 16% | 25% | 0% | 0% | 0% |
| all-court | 58% | 15% | 27% | 0% | 0% | 0% |
| counter-puncher | 55% | 11% | 34% | 0% | 0% | 0% |
| serve and volley | 56% | 12% | 31% | 0% | 0% | 11% |

The AI's approach and drop shot need a ball met within 5.2 m of the net, which almost never happens (it meets the ball about 12.6 m back). Making the styles show changes computer-against-computer play, so the fingerprint and balance baselines would be re-recorded. It is its own step (4.2b), with numbers first.
