# Handoff: Prime Time Tennis, flagship upgrade (fresh context)

Last updated Dec 24, 2026 (after slice 1.6 and its three follow-ups; the R1 release work is next). Read this first, then `PROJECT_STATE.md`, `QUICKSTART.md`, `CLAUDE.md`, `docs/Tennis roadmap.md`, the outside plan `docs/Prime Time Tennis flagship upgrade plan.md`, and golf's `docs/Lessons learnt (golf).md` (in the golf repo, read only).

## Where things stand
- **R1 so far:** slices 1.1 (check tools, CI, PR #3), 1.2 (Broadcast camera, PR #5), 1.3 (phone layout, gamepad, phone CI gate, PR #7), 1.4 (timing aids, one difficulty setting, PR #8) and 1.5 (hold to add power, serve target; numbers in PR #10, build in the 1.5 PR) are merged. 1.5 changed the sim for the human's shots only (risk on power); the fingerprints and determinism are unchanged because they run no human. Tests 52, fingerprints 26 of 26.
- **The next session's job is to PREPARE THE NUMBERS FOR SLICE 1.6 (balance), not to build it**: pressure causes errors, then record baselines (`balance.baseline.json`), the outside review and the hand-play list. Bring numbers first and ask Sego (sim change). Read `CHANGELOG.md` (the 1.5 entry) first, especially its finding that at the decided curve a hold does not pay for a scripted player (a middle hold ties a tap, a full hold costs 3 to 4 points on Pro and Standard): 1.6 must decide whether to re-tune `riskErr` or give the hold a reward (lower net margin, pace the AI struggles with). `tools/numbers/holdplay.mjs` checks the built hold; `power.mjs`, `serve.mjs`, `hold.mjs` and `docs/Slice 1.5 numbers.md` hold the measurements.

## 1.6 follow-ups, all merged Dec 24, 2026 (details in `CHANGELOG.md`, newest three entries)
- **Easy v Champion (PR #15):** `TUNE.easyReach` 0.45 to 0.3, `TUNE.easyHelp` 0.7 to 0.5, quality boost removed. A good scripted player v Champion 66 to 55% of points, a casual one v Rookie 61 to 50%. **The aim of 55 to 60% for casual v Rookie was not reachable together with the Champion aim** (grid in the CHANGELOG); if Easy feels flat by hand, raise `easyHelp` to 0.7 (casual 54%, good v Champion 59%). Fingerprints and baseline did not move (no human on Easy in them).
- **Portrait serve camera (PR #16):** screens narrower than 0.85 get a `broadcastServe` shot (tighter box, far player about 1.9 times taller) for the toss and serve; the lens glides back out when the ball is struck. Landscape and desktop unchanged. `tools/mobile.cjs` still zero findings.
- **Grass skid (PR #17):** `SURFACES.grass.mu` 0.30 to 0.38; grass aces 10.7 to 8.5% of points. Re-recorded the 5 London and grass fingerprints and `london/pro` in the balance baseline. Winners on grass fell 4 points: watch it in play. Hard-court aces (about 13% of serve points) are a little high; untouched.
- Scratch scripts for these: `tools/numbers/bal/easyaids.mjs`, `aces.mjs`, `grass.mjs`.

## Slice 1.6 is built (Dec 23, 2026); what is left of R1
Sego chose the recommendation. Built: dials, pressure x6, forced rule, hold reward R4, re-tuned levels, `tools/balance.baseline.json` and the `--check` CI step; read `CHANGELOG.md` (the 1.6 entry, its Not verified list). Left for R1: the outside review, the hand-play list (a set on a real phone; the hold's feel; whether 5.6 to 6.3 shots a point is fun; Easy against a Champion) and the v0.9.0 release (README parity is done). R1 is NOT closed until the gate in the roadmap is passed. Open numbers: winners and forced just under target, Pro level's own mix (Easy aids against Champion and grass aces are done: see above).

## (history) the 1.6 numbers were prepared first (Dec 23, 2026)
`docs/Slice 1.6 numbers.md` has the table, recommendation (dials A: `err` 2.2, `aiAgg` 5, `vb` 2.6; pressure link about x6; looser forced rule; hold reward R4; re-tune levels), the decisions Sego must make and what was not measured. Scripts: `tools/numbers/bal/`. No sim code changed. **Do not build 1.6 until Sego decides.** The original brief follows.

## Preparing the 1.6 numbers (brief, done)
Work read-only on a scratch basis; change no sim code until Sego decides. Slice 1.6 moves the sim and records baselines, so bring numbers first, stop, and ask. Do NOT build 1.6.
Where it starts (measured Dec 23, 2026, `node tools/balance.mjs 6`, AI vs AI, Melbourne, set format): first serve in 66%, aces 3.9% of points, double faults 2.0%, **winners 16%, unforced errors 74%, forced errors 4%** of points, 8.75 shots per point. Targets (roadmap, the outside plan's estimates, to be tuned by play): unforced at most 50%, winners at least 25%, forced at least 20%, first serve near 66%.
What to measure and report, per level (Easy, Standard, Pro) where it matters:
1. **Where the unforced errors come from.** Break the 74% down by shot kind, by quality `Q`, by stretch/distance, by rally length, by net/baseline, by rating. Today an error is `sig` from quality, skill and nerve (`strike()` in `src/game.js`); `pressure` (`R.leverage`) only scales `nerve` by `(1 - focus) * pressure * 0.35`. The slice's title is "pressure causes errors": quantify how much pressure moves errors today and what a stronger link (break points, set points, tie-breaks) would do. Check `R.pressureFlags` and `rules.js` for what counts.
2. **Which dial moves the mix.** Try the existing `TUNE` (`err`, `serveErr`, `aiAgg`, `slack`, `vb`, `vs`, `react`, `second`; `TUNE='{"err":2.5}' node tools/balance.mjs 12` overrides it) and the AI's choices (`aiShot`: risk, power, depth, aggression) one at a time and in pairs, to reach the three targets without moving the first-serve percentage (about 66%) or the serve statistics. Report the table: dial, value, winners, unforced, forced, aces, double faults, shots per point, and how many points a match lasts. Say what each costs elsewhere (rally length, game and set scores of the stronger player: the favourite should still win most matches; check a strong against a weak roster pair, and every venue and surface).
3. **The scripted human.** 1.4 and 1.5 only measured a perfect-movement player (`tools/numbers/win.mjs`, `power.mjs`, `holdplay.mjs`). Design a human-like one for 1.6: follows the landing marker with realistic movement (delay and speed limits) and timing error, with a hold policy; report Easy against Standard against Pro (Easy must not beat Champion by a wide margin or lose to it; the roadmap asks that Easy does not beat Champion).
4. **The hold's reward.** 1.5's check (`holdplay.mjs`, CHANGELOG 1.5) found a hold does not pay at the decided curve: a middle hold ties a tap, a full hold costs 3 to 4 points on Pro and Standard. Bring options with numbers (re-tune `riskErr`, lower the net margin or add pace with hold, make the AI worse against pace) so a middle hold beats a tap and a full hold beats it only with good timing. Sego decides.
5. **Baselines and gates (plan only, do not record yet):** `balance.baseline.json` format and drift tolerance, which fingerprints move (`tools/fingerprints.mjs` will report changes; re-record with `--update`, reason in the commit), the AI serve statistics that must stay put.
End with a table, a recommendation, the decisions Sego must make (which dials, target values, how much the favourite may lose, the hold reward), what was not measured, and ask before building. After Sego decides: build 1.6 on a feature branch, record baselines last, run all checks, PR, wait for all CI checks, `gh pr merge N --merge`.
Tools that exist: `tools/balance.mjs` (AI vs AI point statistics), `tools/numbers/` (scripted human: `win.mjs` sweep and jitter, `power.mjs`, `serve.mjs`, `hold.mjs`, `holdplay.mjs`, `cal.mjs`, `flight.mjs`, `sv.mjs`, `px.mjs`), `tools/determinism.mjs`, `tools/fingerprints.mjs`. Matches take about 0.3 s each, so 12 to 40 per cell is cheap; give error bars. Browser tools are not needed for the numbers (do not start a dev server).

## Later in R1 and open items
- **1.6 (balance):** pressure causes errors, then record baselines (`balance.baseline.json`), the outside review, the hand-play list. Its scripted player must follow the marker with realistic movement and timing error (1.4 only measured a perfect one) and check that Easy does not beat Champion. Targets are in the roadmap.
- **README parity** with golf's: done Dec 24, 2026 (PR #19). It has **no screenshots on purpose** (the look changes in R2): add them when the look settles. The version line reads v0.8.0 until the release. **Repo About section** was applied Dec 23, 2026 (description, Pages site, ten topics).
- **R2 (after the R1 gate):** fix the golfer's face in the engine first (decided), then slice 2.1, the shared figure rig (engine pin is already v0.10.0, which has it).
- **Hand play still owed by Sego:** a set on a real phone (marker, ring, word, thumb reach, safe-area insets, frame rate, the portrait serve glide), Easy's new feel, grass, the gamepad, and the human's real press error from the Broadcast camera (consider logging press offsets with the engine touch log).
- The phone CI job is a gate and runs in the deploy gate. Any HUD change must keep `tools/mobile.cjs` at zero findings.

## What Sego decided
- Tennis is next; golf is frozen at v0.21.0. Full parity with cricket, phone and laptop equally, CC0 assets allowed. Four releases (R1 to R4), gates between them (roadmap).
- Sim and scoring changes (slices 1.4 to 1.6, and 4.2) are asked first, with numbers. Everything else follows the roadmap.

## Open (see the roadmap's questions)
Golfer's face (engine change) before R2; figure-size cap; cricket extraction and golf's season code in the engine; golf hand play; independent review at the end of R1.

## Working rules that cost time before
- Order: sim changes, then baselines, then looks. Judge a look on contact-sheet frames (and with `?post=0`). Software GL frames say nothing about frame rate or touch feel.
- Validate workflow YAML before pushing: `npx -y @action-validator/cli .github/workflows/checks.yml`. CI is Linux with slow software GL: make browser-tool waits generous.
- Start a dev server only when needed, do not edit files while a browser tool runs against it, and stop it after.
- A pushed commit cancels in-progress runs on the same PR: batch pushes. Wait for all checks before `gh pr merge N --merge`.
- Update CHANGELOG (with "Not verified"), README, roadmap, this file and `PROJECT_STATE.md` before the version commit.
