# Slice 1.6 numbers (balance), brought before building

Dec 23, 2026. Measured with no change to the sim (`git diff src` is empty). Scripts: `tools/numbers/bal/` (read-only, report only, not in CI); the older `tools/balance.mjs` agrees with them. AI versus AI unless it says "scripted human". Matches take about 0.2 s, so every cell is 12 to 60 matches; error bars are 95% where shown. **Nothing here is decided: Sego decides the dials, the target values and the hold reward.**

## 1. Where the 74% unforced errors come from
30 set matches, Moretti v Petrovic, Melbourne, Pro AI (2054 points, 80% of points end in an error of any kind):
- **By quality `Q` at the hit:** 61% of errors come from shots with Q at least 0.7, 27% from 0.5 to 0.7, 9% from 0.34 to 0.5, 3% below 0.34. **By stretch:** 80% had stretch under 0.3. So the errors are not stretched or rushed shots: they are well-placed shots that still miss.
- **Why:** in `strike()` the error `sig` has a floor of `0.22 * (1.22 - 0.72 * skill) * K.err * TUNE.err` even at Q = 1 and no stretch, and `TUNE.err` is 3.0. At skill 0.85 that floor alone is about 0.4 m of scatter on every shot. A player misses about 11.7% of shots at any moment, which over a 8.5-shot point makes a point end in an error about 80% of the time.
- **By kind:** topspin 57%, flat 23%, slice 20% (about the mix of shots played). **By rally length:** 28% of errors on shots 2 to 3, 25% on 4 to 6, 47% on 7 or more.
- **Classification:** `endPoint()` calls an error "forced" only if stretch is over 0.62 or Q under 0.34. That rule, not only play, sets "forced 4%". Counted with looser rules the same matches give forced 12% (stretch over 0.45 or Q under 0.5) and 19% (stretch over 0.35 or Q under 0.6). With candidate A below: 11%, 17%, 23%.
- **Pressure today:** `nerve = 1 + (1 - focus) * pressure * 0.35` and the serve's `focus` term. Per-shot error rate by situation (60 matches, about 19,800 shots at normal points): **normal 11.7%, game point 11.7%, break point 12.0%, set or match point 12.0%.** Pressure moves errors by about 0.3 points. The share of points ending in an error is 80 to 83% in every situation, so that share cannot show pressure (it is saturated). The leverage values are 0.15 normal, 0.35 game point, 0.5 tie-break, 0.65 break point, 0.8 set point, 1.0 match point.
- **A stronger link** (pressure multiplied in scratch, nothing built), error per shot at normal / break point / set or match point: x1 11.7 / 12.0 / 12.0; x3 11.7 / 12.3 / 13.0; x6 11.6 / 12.8 / 13.9; **x10 12.1 / 13.8 / 19.2**. The rest of the match is unchanged (unforced 76%, winners 13 to 14%, favourite 28 to 32 of 60 matches). Because only about 5% of points are set or match points, a link strong enough to be felt (x6 to x10) costs nothing in the overall mix. Only `nerve` and the serve's `focus` use pressure; nothing uses it for the AI's choices (risk, power) or for the human.

## 2. Which dial moves the mix
Single dials (20 matches per cell, Moretti v Petrovic, Melbourne, Pro AI; the first-serve column wobbles by about +-3):

| Dial | first serve | aces % | double faults % | winners % | unforced % | forced % | shots/point | points/match |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| today | 66 | 3.8 | 2.2 | 14 | 76 | 4 | 8.5 | 68 |
| `err` 2.5 | 68 | 5.1 | 1.8 | 18 | 72 | 3 | 10.1 | 76 |
| `err` 2.0 | 71 | 3.6 | 1.6 | 27 | 66 | 2 | 13.2 | 62 |
| `err` 1.5 | 65 | 4.2 | 1.3 | 39 | 54 | 2 | **19.6** | 61 |
| `err` 1.0 | 68 | 4.4 | 1.4 | 63 | 29 | 2 | **30.5** | 61 |
| `aiAgg` 3 | 67 | 4.5 | 2.1 | 16 | 73 | 4 | 7.3 | 62 |
| `aiAgg` 4 | 70 | 4.4 | 1.4 | 14 | 72 | 8 | 6.9 | 69 |
| `vb` 2.4 (runner speed) | 68 | 6.4 | 2.0 | 22 | 63 | 6 | 7.1 | 66 |
| `vb` 2.0 | 70 | 7.8 | 1.5 | 35 | 52 | 4 | 6.4 | 72 |
| `vs` 1.6 | 69 | 5.9 | 1.7 | 29 | 58 | 5 | 7.4 | 68 |
| `react` 0.3 | 69 | 13.4 | 1.1 | 40 | 42 | 3 | 5.6 | 61 |
| `react` 0.45 | 67 | 26.3 | 2.2 | 43 | 25 | 3 | 3.6 | 71 |
| `slack` 0.2 or 0, `run` 0.7 | 65 to 67 | 4.0 to 4.7 | 1.4 to 1.8 | 13 to 14 | 75 to 77 | 4 to 5 | 8.6 to 9.1 | 57 to 64 |

- `err` converts unforced errors into **long rallies** (shots per point 8.5 to 19.6) before it makes winners; the targets want winners, so `err` alone fails.
- The movement dials (`vb`, `vs`, `react`) make winners but also **aces** (the return is a movement test): 6 to 26%. They break "the serve statistics stay put".
- `aiAgg` (wider placement) is the only dial that moves forced errors (4 to 8%) and costs nothing in aces.
- `slack` and `run` do nothing useful. `serveErr` and `second` move the serve only.
- `aiShot`'s own risk, power and depth were not swept (they are code, not `TUNE`); see "Not measured".

Pairs (24 to 30 matches per cell, same setup):

| Dials | first serve | aces % | double faults % | winners % | unforced % | forced % | shots/point | points/match |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| today | 66 | 3.9 | 2.0 | 16 | 74 | 4 | 8.75 | 73 |
| `err` 2.2, `aiAgg` 4 | 69 | 4.3 | 2.1 | 22 | 64 | 8 | 9.2 | 64 |
| **A: `err` 2.2, `aiAgg` 5, `vb` 2.6** (30 matches) | 66 | 5.4 | 1.5 | 30 | 52 | 11 | 7.1 | 62 |
| A with `serveErr` 6.6 | 61 | 4.8 | 1.6 | 32 | 52 | 10 | 7.5 | 64 |
| `err` 2.4, `aiAgg` 4, `vs` 1.8 | 69 | 5.5 | 1.4 | 30 | 55 | 9 | 7.1 | 68 |
| **B: `err` 2.0, `aiAgg` 4, `vb` 2.4, `vs` 2.0** | 68 | 7.2 | 1.2 | 48 | 36 | 8 | 6.5 | 57 |
| `err` 1.8, `aiAgg` 5, `vb` 2.4, `vs` 2.0, `react` 0.2 | 68 | 10.9 | 1.4 | 56 | 25 | 6 | 5.4 | 65 |

**What the dials can and cannot reach:** unforced 50 and winners 30 are reachable (A: 52 and 30) with rallies a little shorter (7.1 shots) and aces up from 3.9 to 5.4% (still in a tennis range). **Forced 20% is not reachable by any dial** (best 11%); with the looser classification it is 17 to 23% on A with no play change. First serve stays near 66 on A with `serveErr` untouched (the extra cell with `serveErr` 6.6 only lowers it to 61, so leave it). First serve moves by about +-3 between runs of the same dials.

**What A costs elsewhere** (30 matches per cell, Melbourne and New York are the same surface and give identical results):

| Pair (A v B) | today: A wins | candidate A: A wins |
| --- | --- | --- |
| Moretti v Whitaker (strong v weak) | 89% | 93% |
| Petrovic v Lindgren (clearly ahead) | 72% | 61% |
| Moretti v Petrovic (level) | 43% | 37% |

(120 matches per pair, bars about +-9.) The strong player still wins nearly always; a modest favourite loses 11 points of match win rate under A (within about 1.5 bars, not settled). Hard, clay and grass differ by a few points: unforced 47%, winners 32 to 34% on A on all three. Candidate B (winners 48, unforced 36, aces 7.2) is too far the other way: the strong v weak pair falls to 83%, the clearly-ahead pair to 54%.

## 3. The scripted human (new: `tools/numbers/bal/human.mjs`)
Earlier scripts used perfect movement. This one reacts after a delay, steers with a lagged stick, aims at the plan's contact point with a position error, and presses with timing error; hold policy is a parameter. **Profiles** (my assumptions, not measured on a person): *good* = react 0.20 s, stick lag 0.08 s, position sd 0.25 m, press sd 40 ms; *casual* = 0.30 s, 0.12 s, 0.45 m, 70 ms; *perfect* = none. The human is Moretti (taps, aim straight, topspin) against Petrovic, Melbourne, quick format, 12 to 16 matches per cell. Points won by the human, %:

Today's sim (levels are Easy = rookie AI with Easy aids, Standard = pro with standard aids, Pro = champion with no aids; the off-diagonal cells test crossing aids and AI):

| Human profile, aids | v rookie AI | v pro AI | v champion AI |
| --- | --- | --- | --- |
| perfect, Easy | 79 | 77 | 74 |
| perfect, Standard | 78 | 73 | 66 |
| perfect, Pro | 78 | 65 | 62 |
| good, Easy | **73** | 66 | **66** (11 of 12 matches won) |
| good, Standard | 55 | **45** | 40 |
| good, Pro | 45 | 35 | **30** |
| casual, Easy | **59** | 47 | **44** |
| casual, Standard | 34 | **26** | 24 |
| casual, Pro | 28 | 23 | **17** |

(Bold = the three levels as shipped. Bars about +-5.) With candidate A (12 matches, bars +-5):

| Human profile, aids | v rookie AI | v pro AI | v champion AI |
| --- | --- | --- | --- |
| good, Easy | **55** | 46 | **35** |
| good, Standard | 38 | **28** | 25 |
| good, Pro | 28 | 27 | **21** |
| casual, Easy | **45** | 35 | **31** |
| casual, Standard | 27 | **22** | 19 |
| casual, Pro | 22 | 16 | **14** |

- **Today Easy aids beat a Champion AI** (good: 66% of points, 11 of 12 matches; casual 44%). That breaks the roadmap's "Easy must not beat Champion". Candidate A fixes it (good 35%, 0 of 12), but at the shipped Standard level a good scripted player then wins 28% of points and no matches, so the three levels must be re-tuned together (the `DIFFICULTY` table: skill, speed) after the dials. This is a choice of target, below.
- The scripted human is cruder than a person (taps only, never chooses shots, no lobs, no net play, no aim). Read it as a floor for a level's winning rate, not a prediction.

## 4. The hold's reward
In scratch (the error scale of `strike` rescaled around the built call; the sim is untouched), scripted human, hold 0 / 150 / 300 ms, 16 matches per cell, points won %, bars about +-5. "AI vs pace" raises the AI's error by `pace * clamp((ball speed - 24) / 30, 0, 1)` on shots it hits back.

| Option | Standard, exact | Standard, good | Pro, exact | Pro, good |
| --- | --- | --- | --- | --- |
| R0 as built | 73 / 65 / 66 | 45 / 55 / 43 | 62 / 61 / 60 | 29 / 33 / 31 |
| R1 gentler risk, `(0.9 + 0.3p^2)` | 70 / 69 / 74 | 46 / 46 / 53 | 62 / 66 / 65 | 27 / 29 / 37 |
| R2 no risk | 69 / 77 / 74 | 45 / 54 / 56 | 63 / 73 / 76 | 24 / 31 / 38 |
| R3 AI vs pace 0.6 | 77 / 79 / 74 | 59 / 59 / 57 | 70 / 69 / 70 | 34 / 39 / 44 |
| **R4 R1 + AI vs pace 0.4** | 74 / 75 / 81 | 53 / 59 / 64 | 66 / 69 / 73 | 36 / 38 / 41 |
| R5 as built + AI vs pace 1.0 | 81 / 81 / 80 | 57 / 63 / 63 | 74 / 77 / 71 | 44 / 44 / 54 |

- As built (R0) the three hold times are within noise of each other in this run (Standard exact 73 / 65 / 66, good 45 / 55 / 43), which agrees with 1.5's finding that a hold does not pay; this scripted player differs a little from `holdplay.mjs` (reaction delay and lagged stick).
- R1 and R2 give a reward for a full hold of +5 to +10 and no reward at 150 ms. R4 gives a steady ladder (Standard good 53 / 59 / 64) and a tap that still works. R3 and R5 lift the human's whole level by 10 to 14 points, including the tap, so they need the levels re-tuned.
- **Not emulated:** lowering the net margin for a hold (it is physics inside the shot solver, not an error scale), and any change to the serve.
- Not run on top of candidate A; the options and A interact (A makes the AI better at pace already).

## 5. Baselines and gates (a plan; nothing recorded)
- **`balance.baseline.json`** (new, in `tools/`): per level (Easy, Standard, Pro) times three surfaces (hard, clay, grass), 24 seeded quick matches AI v AI plus 12 scripted-human matches at `good`: first serve %, aces, double faults, winners, unforced and forced %, shots per point, points per match, scripted human's points won. `--update` rewrites it, with the reason in the commit, as `fingerprints.mjs` does.
- **Drift tolerance (proposal):** serve statistics (first serve, aces, double faults) within +-2 points; winners, unforced and forced within +-3 points; shots per point within 10%; the scripted human's points within +-8 (its own bar). A run that leaves the band fails, a run inside it only prints the drift. The cells are exact and deterministic given a seed, so this is about guarding future edits, not noise.
- **Which fingerprints move:** all `match/<venue>/<diff>` entries (the AI plays differently with new dials) and `doubles/<venue>`, plus `tour/<seed>` if the tour's settled rounds read the AI's ratings; `venue/*`, `flight/*`, `solve`, `rules/win` do not move unless `physics.js` or `rules.js` changes. Re-record with `node tools/fingerprints.mjs --update` once, last, with the reason in the commit. The determinism check does not change.
- **Serve statistics that must stay put:** first serve in 66 +-3%, aces 3.9 to about 5.5%, double faults near 2%, serve speeds unchanged (serve physics is not touched).
- CI: add the balance check to the `sim` job after the baseline exists (matches are 0.2 s, so 24 per cell is a few seconds).

## What was built (Dec 23, 2026)
Sego chose the recommendation. See the CHANGELOG's 1.6 entry for the built numbers; they differ from this note in three ways: the level table was re-tuned, so `vb` 3.1, `vs` 2.5 and `serveErr` 4.9 replaced A's `vb` 2.6; Champion's speed was lowered; and the built hold ladder is steeper than R4's emulation (Standard good 48 / 57 / 66).

## Recommendation
1. **Dials: A** (`err` 2.2, `aiAgg` 5, `vb` 2.6): unforced 52, winners 30, forced 11, aces 5.4, first serve 66, 7.1 shots per point.
2. **Pressure:** build a link of about x6 on `nerve` and the serve's `focus` (break point 12.8, set and match point 13.9 error per shot, from 11.7), and say it on the break-point graphic. It costs nothing overall and makes the points that matter a little more likely to break.
3. **Forced errors:** keep the target but change the rule, not the play: stretch over 0.45 or Q under 0.5 (a shot that was hurried), which reads 17% on A. A shot that is late is not an error at leisure.
4. **Hold reward: R4** (gentler risk, `0.9 + 0.3p^2`, plus a modest AI penalty for pace, 0.4), because a middle hold then ties and a full hold wins when timed well, without moving the tap much.
5. **Levels:** after 1 to 4, re-tune the `DIFFICULTY` table so the *good* scripted player wins about 55 to 60% of points on Easy, 45 to 50% on Standard, and 30 to 35% on Pro, and Easy aids do not beat Champion.

## Decisions Sego must make
1. **Dials and targets:** accept A, or choose a different point between "long rallies" (`err` alone) and "aces and fast winners" (`vb`, `react`). Are 52 / 30 / 11 with the looser rule acceptable for unforced / winners / forced, or must forced reach 20% on play alone (a bigger change; not shown reachable)?
2. **How much the favourite may lose:** under A the clearly-ahead pair drops from 72 to 61% (within error). Is that acceptable, or must the favourite not lose ground (then compensate in the rating terms)?
3. **How strong the pressure link is** (x3, x6, x10) and whether the AI's choices (risk, power) also change under pressure.
4. **Forced-error rule:** keep it, or loosen it as above.
5. **Hold reward:** R1, R2, R4 or another; whether the AI is allowed to struggle with pace (it changes all levels).
6. **Levels:** target winning rates for the scripted human per level, and whether Easy aids may beat a Champion AI.
7. **Baseline tolerances** and the sample sizes above.

## Not measured
- Real people: the scripted profiles are my guesses; no press error, no movement from hands. The scripted human never chooses a shot, never aims, never lobs or comes to the net.
- The hold options are emulated by rescaling `TUNE.err` around `strike`; nothing was built, and the net-margin option was not tried. R1 to R5 were not run on top of A.
- `aiShot`'s risk, power and depth, and the surface-specific `TUNE` values; doubles; two-player; the tour, and rain, night and roof venues (the same sim, but not sampled).
- Whether 52 / 30 / 11 *feels* like tennis; match length in minutes of play (only the sim clock); frame rate and anything visual.
- 12 to 30 matches per cell: bars are +-4 to +-9, so differences under about 8 points between cells are not settled. The first-serve percentage moves by about +-3 between runs of identical dials.
- `endPoint()` reports every error as `out` here, including balls into the net: I did not check how a net error is labelled.
