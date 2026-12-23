# Handoff: Prime Time Tennis, flagship upgrade (fresh context)

Last updated Dec 23, 2026 (after slice 1.2; the next session starts at slice 1.3). Read this first, then `PROJECT_STATE.md`, `QUICKSTART.md`, `CLAUDE.md`, `docs/Tennis roadmap.md`, the outside plan `docs/Prime Time Tennis flagship upgrade plan.md`, and golf's `docs/Lessons learnt (golf).md` (in the golf repo, read only).

## Where things stand
- Slice **1.1 (check tools, CI, starter docs, engine pin v0.10.0)** is merged (PR #3, Dec 23, 2026): smoke, determinism and sim checks pass in CI; the phone job fails by design (45 layout findings) until 1.3. No gameplay change.
- Slice **1.2 (Broadcast camera, figure cap 260 px)** is merged (PR #5, Dec 23, 2026). Three cameras now: Broadcast (still, high), Gameplay, Classic.
- **Next: slice 1.3**, the phone layout (see below). Then 1.4 to 1.6 change the sim: bring each to Sego with numbers before building. Judge the distant camera's hit feel with the timing aids in 1.4: it is the biggest risk, and Classic and Gameplay are the fallbacks.
- The phone tool (`tools/mobile.cjs`) already reports the layout problems 1.3 must fix (34 left after 1.2 stopped players going off screen): picker overlaps the tools bar, hint overlaps the stick, players under the score bug or hint, portrait picker partly off screen so a tap lands on the Menu bar, no `overscroll-behavior` or `touch-action: none`. The CI phone job warns only until 1.3 makes it a gate; it also reports that the menu does not scroll by touch on phone sizes in CI (not seen locally: check in 1.3).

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
