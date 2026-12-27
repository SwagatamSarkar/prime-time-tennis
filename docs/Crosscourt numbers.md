# Crosscourt numbers

Dec 27, 2026. The last change before the freeze. Built in 0.31.0.

## Why crosscourt paid
The computer's reply goes to the far side from where you stand about 98% of the time. When you hit crosscourt it is on the diagonal from you, so that reply is a straight ball, which you can reach. When you hit down the line it is on your side, so the same rule gives it a crosscourt ball that keeps running away from you. Per rally shot on Standard, it won the point with its next shot 5.7% of the time against crosscourt, 17.1% against no aim and 41.4% against down the line.

The old test player never moves back toward the middle. With one that does, crosscourt was already not the best habit.

## The change
When the computer's open court is straight ahead (you are on the diagonal, it is more than 2.2 m from the middle, it is not stretched, singles), it hits wider and a bit harder (`TUNE.wide` 0.85, `TUNE.pace` 0.2 in `src/game.js`). It applies to computer-against-computer play too, so the fingerprint and balance baselines were re-recorded.

## Before and after
`node tools/numbers/learn/sweep.mjs 200`, one level a run (`LV`), learning at that level's strength (`L` 0, 1, 1.5). "Moves back" adds `REC=1 PROF='{"react":0.3,"posSd":0.6,"press":65}'`: a slower, sloppier player that returns toward the middle. Cells are points won % / matches won %. Read differences, not levels: the script knows where the ball is going better than a person does.

### Easy
| Habit | stays: before | after | moves back: before | after |
| --- | --- | --- | --- | --- |
| no aim | 60.0 / 96 | 57.7 / 89 | 92.8 / 100 | 92.5 / 100 |
| mixes left and right | 52.9 / 65 | 51.7 / 59 | 68.2 / 99 | 67.7 / 100 |
| always one side | 55.7 / 81 | 53.7 / 72 | 68.4 / 99 | 66.8 / 99 |
| always crosscourt | 76.9 / 100 | 71.5 / 100 | 73.1 / 100 | 71.8 / 100 |
| always down the line | 38.5 / 6 | 39.0 / 8 | 60.2 / 92 | 58.6 / 90 |
| always to the open court | 51.4 / 60 | 51.0 / 56 | 67.3 / 100 | 67.4 / 99 |

### Standard
| Habit | stays: before | after | moves back: before | after |
| --- | --- | --- | --- | --- |
| no aim | 47.8 / 38 | 45.2 / 24 | 66.8 / 99 | 66.4 / 100 |
| mixes left and right | 45.8 / 22 | 45.6 / 27 | 53.2 / 66 | 52.2 / 62 |
| always one side | 40.5 / 7 | 38.6 / 2 | 46.9 / 30 | 45.4 / 26 |
| always crosscourt | 54.5 / 76 | 50.7 / 52 | 48.7 / 43 | 47.3 / 33 |
| always down the line | 32.0 / 1 | 32.7 / 1 | 43.8 / 16 | 41.7 / 10 |
| always to the open court | 46.7 / 22 | 46.3 / 21 | 56.4 / 79 | 54.9 / 75 |

### Pro
| Habit | stays: before | after | moves back: before | after |
| --- | --- | --- | --- | --- |
| no aim | 29.8 / 0 | 29.3 / 0 | 38.9 / 3 | 38.8 / 3 |
| mixes left and right | 35.4 / 1 | 33.4 / 0 | 36.5 / 1 | 35.9 / 2 |
| always one side | 28.0 / 0 | 27.4 / 0 | 31.2 / 0 | 29.8 / 0 |
| always crosscourt | 36.7 / 2 | 33.0 / 0 | 30.9 / 0 | 30.5 / 0 |
| always down the line | 22.2 / 0 | 22.6 / 0 | 29.4 / 0 | 28.3 / 0 |
| always to the open court | 36.7 / 2 | 36.2 / 2 | 40.2 / 5 | 38.8 / 4 |

## Tried and left out (Standard)
- A short crosscourt angle from the diagonal, half the time: closer still for the player who stays, but it cost no-aim 34% to 18% of matches.
- Both together: 28% crosscourt against 13% for no aim, much harder for a player who does not move back.
- More error on an aimed crosscourt: crosscourt 74% to 14% of matches, and punished players who move back (35% to 8%).
- A narrower crosscourt aim: worse (93%).

## Still true
- A scripted player that moves back and does not aim wins almost every Standard match. Whether a person does is not known; it needs play, not a script.
- On Easy, crosscourt is still strong for the player who stays. Easy is meant to be winnable.
