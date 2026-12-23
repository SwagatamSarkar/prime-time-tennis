# Handoff: Prime Time Tennis, flagship upgrade (fresh context)

Last updated Dec 23, 2026 (after slice 1.5; the next session is slice 1.6, balance, which moves the sim: bring numbers and ask first). Read this first, then `PROJECT_STATE.md`, `QUICKSTART.md`, `CLAUDE.md`, `docs/Tennis roadmap.md`, the outside plan `docs/Prime Time Tennis flagship upgrade plan.md`, and golf's `docs/Lessons learnt (golf).md` (in the golf repo, read only).

## Where things stand
- **R1 so far:** slices 1.1 (check tools, CI, PR #3), 1.2 (Broadcast camera, PR #5), 1.3 (phone layout, gamepad, phone CI gate, PR #7), 1.4 (timing aids, one difficulty setting, PR #8) and 1.5 (hold to add power, serve target; numbers in PR #10, build in the 1.5 PR) are merged. 1.5 changed the sim for the human's shots only (risk on power); the fingerprints and determinism are unchanged because they run no human. Tests 52, fingerprints 26 of 26.
- **The next session's job is slice 1.6 (balance)**: pressure causes errors, then record baselines (`balance.baseline.json`), the outside review and the hand-play list. Bring numbers first and ask Sego (sim change). Read `CHANGELOG.md` (the 1.5 entry) first, especially its finding that at the decided curve a hold does not pay for a scripted player (a middle hold ties a tap, a full hold costs 3 to 4 points on Pro and Standard): 1.6 must decide whether to re-tune `riskErr` or give the hold a reward (lower net margin, pace the AI struggles with). `tools/numbers/holdplay.mjs` checks the built hold; `power.mjs`, `serve.mjs`, `hold.mjs` and `docs/Slice 1.5 numbers.md` hold the measurements.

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
