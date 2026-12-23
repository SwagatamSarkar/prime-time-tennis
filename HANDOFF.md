# Handoff: Prime Time Tennis, flagship upgrade (fresh context)

Last updated Dec 23, 2026 (after slice 1.4; the next session prepares the slice 1.5 numbers and stops: slice 1.5 moves the sim). Read this first, then `PROJECT_STATE.md`, `QUICKSTART.md`, `CLAUDE.md`, `docs/Tennis roadmap.md`, the outside plan `docs/Prime Time Tennis flagship upgrade plan.md`, and golf's `docs/Lessons learnt (golf).md` (in the golf repo, read only).

## Where things stand
- **R1 so far:** slices 1.1 (check tools, CI, PR #3), 1.2 (Broadcast camera, PR #5), 1.3 (phone layout, gamepad, phone CI gate, PR #7) and 1.4 (timing aids, one difficulty setting, PR #8) are merged. `main` is at the merge of PR #8. No sim change in 1.1 to 1.3; 1.4 only added display fields to events. Tests 45, fingerprints 26 of 26.
- **The next session's job is to PREPARE THE NUMBERS FOR SLICE 1.5, not to build it** (Sego's rule: each sim change is brought with numbers first, then he decides). Slice 1.5 = hold to add power (more risk), and a serve placement target. Read `CHANGELOG.md` (the 1.4 entry) first: it shows how the 1.4 numbers were produced and what Sego decided. Then stop and bring the numbers to Sego, as in 1.4: a short report with a table, a recommendation, the decisions he must make, and the limits of the measurements.

## Preparing the 1.5 numbers (a fresh session starts here)
Work read-only on a scratch basis; change no sim code until Sego decides. The harness from 1.4 is in `tools/numbers/` (run `node tools/numbers/<file>`; they report and never fail): `win.mjs` (a scripted human with perfect movement and a chosen press error against the AI; modes `sweep` and `jitter`; `N=` matches per cell), `cal.mjs` (quality by timing and spacing, from the `tms`, `dlat` and `auto` fields on `hit` and `whiff` events), `flight.mjs` and `sv.mjs` (flight and serve times), `px.mjs` (ball size on screen). Copy `win.mjs` as the base for a power or serve-target scripted player.
What the sim does today (the code to read, in `src/game.js`):
- **Power now:** `humanShot()` gives `power = clamp(0.55 + 0.25 * aimY, 0.2, 1)` (so only up/down on the stick changes it) and a constant `risk: 0.5` that nothing reads. `strike()` uses power in `margin = K.margin * (1.55 - 0.95 * power)` (less clearance over the net with more power) and in `sMax` (`0.7 + 0.3 * power + 0.1`, faster ball). Error comes from `sig` (quality, skill, nerve), not from power. So today more power is nearly free of risk except through the lower net margin: the thing to quantify.
- **Serve now:** `serveKey()` starts the toss, a second press hits (`SERVE_LAG` 0.10 s, apex `TOSS_APEX_T`); `serveContact()` takes direction from `aimX` (stick) and error `sig` from toss timing quality `q`, `TUNE.serveErr` and `TUNE.second`. There is no visible target. First serve in is about 66% in AI-vs-AI play, and the plan wants it kept near that.
- **The 1.4 decisions that bind 1.5:** Easy keeps its auto-swing on groundstrokes (so hold-to-power must say what it does when the sim swings for you: the answer is probably that early presses take over, as now); the timing window (about -100 to +90 ms reachable, good contact -60 to +35 ms) is unchanged; one Easy/Standard/Pro setting sets the aids (`src/level.js`); the aids table in the roadmap says the serve target is shown on Easy, shown with scatter on Standard, and direction only on Pro.
- **Slide-off cancel** was deferred from 1.3 to here: with a hold, release commits the shot and sliding off the button cancels. Decide with Sego how the hold works on a phone (release to hit adds the hold time to the timing: measure how much a hold of 150 to 400 ms shifts the contact point, and whether the swing starts on press with power charging, or on release).
Measure and report, per level where it matters:
1. A power curve: for power 0.2 to 1.0, ball speed, share of shots in court, winners, forced and unforced errors, and points won for the scripted human against the Pro AI (use the same Melbourne, quick format, 4 or more matches per cell, and say the error bars).
2. What "more risk" should cost: today's curve versus a proposed one (e.g. a larger `sig` and a lower net margin with hold time), chosen so a middle hold beats no hold and a full hold beats it only when the timing is good. Show where the best power sits for press errors of 0, 40 and 80 ms.
3. Hold time versus the timing window: how a hold of 0, 150, 300 and 450 ms changes the swing timing and the human's chances to judge it on a phone.
4. The serve: first-serve percentage, aces and double faults by target position and by toss timing quality, for a scripted server aiming at the lines, the body and the middle; how much scatter on Standard and what "direction only" on Pro means in metres. Keep the AI's serve statistics unchanged (they must not move the fingerprints for AI serves, or re-record baselines in 1.6 with the reason).
5. How these interact with the 1.4 aids and with Easy.
End with a recommendation, the decisions Sego must make (hold mechanics on touch and keyboard, risk curve, serve target scatter per level), the things not measured, and ask before building. After Sego decides: build 1.5 on a feature branch, re-record nothing until 1.6, run all checks, PR, wait for all CI checks, `gh pr merge N --merge`.

## Later in R1 and open items
- **1.6 (balance):** pressure causes errors, then record baselines (`balance.baseline.json`), the outside review, the hand-play list. Its scripted player must follow the marker with realistic movement and timing error (1.4 only measured a perfect one) and check that Easy does not beat Champion. Targets are in the roadmap.
- **README parity** with golf's (Highlights, Modes, Controls, Run, Code map, Docs, Not yet checked, Repo and licence): planned for the R1 release (v0.9.0) with screenshots; the 31-line README is stale on controls and aids. **Repo About section** is still blank: description, site and topics were offered to Sego, not applied (public setting: ask first).
- **R2 (after the R1 gate):** fix the golfer's face in the engine first (decided), then slice 2.1, the shared figure rig (engine pin is already v0.10.0, which has it).
- **Hand play still owed by Sego:** a set on a real phone (marker, ring, word, thumb reach, safe-area insets, frame rate), the gamepad, and the human's real press error from the Broadcast camera (consider logging press offsets with the engine touch log).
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
