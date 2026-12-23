# Handoff: Prime Time Tennis, flagship upgrade (fresh context)

Last updated Dec 23, 2026 (after slice 1.4; the next session starts at slice 1.5, which moves the sim: bring it to Sego with numbers first). Read this first, then `PROJECT_STATE.md`, `QUICKSTART.md`, `CLAUDE.md`, `docs/Tennis roadmap.md`, the outside plan `docs/Prime Time Tennis flagship upgrade plan.md`, and golf's `docs/Lessons learnt (golf).md` (in the golf repo, read only).

## Where things stand
- Slice **1.1 (check tools, CI, starter docs, engine pin v0.10.0)** is merged (PR #3, Dec 23, 2026): smoke, determinism and sim checks pass in CI; the phone job fails by design (45 layout findings) until 1.3. No gameplay change.
- Slice **1.2 (Broadcast camera, figure cap 260 px)** is merged (PR #5, Dec 23, 2026). Three cameras now: Broadcast (still, high), Gameplay, Classic.
- Slice **1.3 (phone layout)** is done on its branch (PR to follow: see the roadmap for the number): the phone tool reports no findings at all four sizes and the phone CI job is a gate. Details and "Not verified" in the CHANGELOG. Slide-off cancel is deferred to 1.5 (nothing to cancel until a shot has a hold); the gamepad maps in `src/main.js` (`PAD_BUTTONS`) and is untested on hardware.
- Slice **1.4 (timing you can read)** is built on its branch (PR to follow; see the roadmap): one difficulty setting (`src/level.js`), landing marker, contact ring and early/late word (`src/aids.js`). Sego decided: keep Easy's auto-swing, leave the window, merge the settings. No play changed; the hit and whiff events gained `tms`, `dlat` and `auto`. The cut-offs and numbers are in the CHANGELOG.
- **Next: slice 1.5 (hold to add power with more risk; serve placement target)**, then 1.6 (balance, baselines, outside review). Both change the sim: bring each to Sego with numbers before building. 1.6's scripted player must follow the marker with realistic movement and timing error (1.4 only measured a perfect one) and check that Easy does not beat Champion. Still open for hand play: the human's real press error from the Broadcast camera (consider logging press offsets with the touch log), and whether the Standard marker is too brief.
- If the phone CI job still reports "the menu does not scroll by touch", the cause was not the wait: look at `touch-action` on `.panel` and the card.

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
