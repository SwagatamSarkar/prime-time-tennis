# Slice 1.5 numbers: hold to add power, serve placement (measured, nothing built)
Scripted human with perfect movement against the Pro AI, Melbourne, quick format, 12 matches per cell (seeds 500 to 511), press error as a normal spread on the shot press. "±" is a 95% bar on the mean points-won share over matches (about ±5 points). No sim file was changed; the scripts wrap methods at run time. Fingerprints: 26 of 26. Scripts: `tools/numbers/power.mjs` (`curve`, `risk`, `risk2`), `serve.mjs` (`grid`, `types`), `hold.mjs`. Raw output is reproduced by `N=12 node tools/numbers/<file> <mode>`.

## 1. Power today (forced power, standard level)
| power | ball speed m/s | pts won, press sd 0 | sd 40 ms | sd 80 ms | human errors per shot |
|---|---|---|---|---|---|
| 0.2 | 31.1 | 61% | 48% | 36% | 0.2 to 0.3% |
| 0.5 | 33.7 | 68% | 62% | 38% | 0.1 to 0.4% |
| 0.7 | 35.8 | 70% | 63% | 41% | 0.2 to 0.5% |
| 1.0 | 39.9 | 75% | 76% | 50% | 0.2% |
Full power is the best choice at every press error and on all three levels (Pro: 77/69/41; Easy: 83/79/73). The human's errors per shot never rise (0.1 to 0.8%). **Power is free today.** Winners are not counted for the human (stat stays near 0): use errors per shot.

## 2. What "more risk" costs (standard level; error scale multiplies `TUNE.err` for the human's strike)
| curve | power 0.3 / 0.5 / 0.7 / 0.85 / 1.0, pts won at press sd 0 | sd 40 | sd 80 | err/shot at 1.0 |
|---|---|---|---|---|
| today | 64 / 68 / 70 / 76 / 75 | 56 / 62 / 63 / 69 / 76 | 36 / 38 / 41 / 41 / 50 | 0.2% |
| A: x(0.8+0.8p²) | 64 / 68 / 68 / 66 / **59** | 57 / 62 / **67** / 59 / 56 | 37 / 38 / 37 / 36 / 39 | 4.2% (sd 0), 4.6% (40) |
| C: x(0.6+1.4p²) | 62 / 69 / 65 / 58 / 51 | 59 / 55 / 57 / 51 / 37 | 40 / 38 / 39 / 36 / 28 | 7.3% to 8.5% |
| D: x(0.9+0.5p²) | 64 / 66 / 66 / 65 / 68 | 56 / 63 / 68 / 62 / 62 | 34 / 36 / 38 / 44 / 42 | 1.9% to 3.0% |
| E: D-like x(0.8+0.5p²) and net margin x(1.1-0.2p) | 59 / 69 / 76 / 71 / 72 | 56 / 61 / 62 / 69 / 65 | 36 / 42 / 42 / 42 / 47 | 1.2% to 1.7% |
A pro-level check of D and E gave the same shape (full hold 61 to 66% at sd 0 to 40). A "B" run (error x(0.8+0.8p²) plus a lower net margin) is not a trade: its margin factor is below 1 at every power, so it lowers the net clearance for all shots; ignore its higher numbers.
- Best power: under A, 0.5 to 0.7 for press error 0 and 40 ms, and no power matters at 80 ms (whiffs 14 to 23% swamp it). Under D and E the curve is flat inside the bars (about ±5), so I cannot say where its best power sits.
- The wanted property ("a middle hold beats none; a full hold beats it only with good timing") is met by A for the first half only: full hold loses to a middle hold at every press error, including exact (59 vs 68). D and E leave full hold level with a middle hold. **A curve between A and D, about x(0.85+0.65p²), is the likely target; not run.**

## 3. Hold time against the timing window
- If the swing starts on **release** and the release is timed like today's press (the contact point is unchanged, the racket is on the ball 0.11 s after release), a hold of h only means the player must start pressing h earlier. Nothing about the ±100/+90 ms window changes; what changes is that the human must track the ball while holding.
- If the swing starts on **press** with power charging, the contact is fixed 0.11 s after the press: a hold has no room (it would delay the ball by h). Not a viable mapping.
- Time available (shot to the human's contact, AI-vs-AI play, 3 venues): rally p5/p50/p90 1.00 / 1.20 / 1.60 s; serve to return contact 0.72 / 0.92 / 1.18 s. Taking 0.25 s to react, the share of balls too fast to finish a hold: rally 0% up to 450 ms and 2% at 600 ms; returns 0% at 150, 1% at 300, **27% at 450**, 62% at 600. So holds of 150 to 300 ms fit everywhere, 450 ms does not fit returns of serve.
- What I could not measure: how much a person's press error grows with a longer hold (no human data).

## 4. Serve placement (flat unless stated, human server scripted, `aim` = stick left/right, depth stick 0)
| aim | 1st serve in | 2nd serve fault | aces per serve | landing from centre line (m) | sd x, sd z (m) |
|---|---|---|---|---|---|
| ±1.0 (line) | 53 to 58% | 12 to 19% | 8 to 17% | 0.6 / 3.7 | 0.45 to 0.7, 0.8 to 1.0 |
| ±0.8 | 66 to 73% | 0 to 7% | 6 to 12% | 0.7 / 3.3 | 0.5 to 0.7, 0.75 to 0.85 |
| ±0.5 | 72 to 79% | 0% | 1 to 5% | 1.2 / 2.9 | 0.6 to 0.75, 0.8 |
| 0 (middle) | 81 to 82% | 0% | 1 to 2% | 2.1 | 0.65 to 0.8, 0.85 |
- Slice at aim 0 / 0.8: in 91% / 75%, aces 0 / 4%; kick: in 94% / 86%, aces 0 / 1%; speeds flat 167 to 172, slice 140 to 143, kick 131 km/h. Depth stick: shallow -1 gives in 79% (aces 13%), deep +1 in 69% with 6% second-serve faults.
- **The scatter is the same size as the stick's reach**: sd of landing about 0.5 to 0.8 m across and 0.8 m in depth, with only the stick choosing the mean. Aiming at a line puts first serves in 53 to 55% against about 66 to 70% for aiming 0.5 m from it (aim 0.8). The AI's first serve in play is about 66%.
- **Toss timing does not matter inside about ±230 ms**: quality `q` stayed 1.00 and in-percentage, speed and landing did not move for presses from -150 to +100 ms early/late, or with an error spread up to 80 ms. The ball only drops out of the quality band (height within 0.17 m of 3.0 m) beyond about ±0.23 s. Standard and Pro scatter cannot come from timing today; it would have to be added.
- "Direction only on Pro" in metres: the stick today is already direction only: from aim 0 to ±1 it moves the landing by 1.5 to 1.6 m each way (0.6 m to 3.7 m from the centre line in a 4.1 m half-court). A shown target on Easy/Standard needs the stick to map to the same ±1.6 m, plus today's 0.5 to 0.8 m of scatter.
- AI serve statistics are unchanged by anything above (nothing of the AI's code path was touched, fingerprints 26/26).

## 5. Interaction with 1.4 and Easy
Easy (auto-swing, helping hand): the power curve is flat from 0.3 to 1.0 in points won at sd 0 to 80 (64/71/54 up to 83/79/73), because the sim makes the contact. Under today's rules Easy rewards full power most. If risk is added, an early press that takes over from the auto-swing is the only place a hold can matter. With Easy's auto-swing a hold is not required: the sim swings at the best moment with the power the stick already sets. Not measured: a hold combined with the auto-swing; Easy under A, D or E.

## What was not measured
Real human press error and hold timing on a phone or a pad; how a hold feels (charge meter, release to hit, slide-off cancel); any curve other than A, C, D, E, and the in-between curve recommended above; the AI hitting harder or riskier against a stronger hit (AI power unchanged); doubles; other venues, surfaces, weather; Easy and Pro under the proposed curves except the pro check of D and E; serve scatter on second serves with a different aim; serves by the human against a receiving human; the effect of serve placement on the AI's return (only points won, which includes rallies).
