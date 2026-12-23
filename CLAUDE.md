# Prime Time Tennis: notes for Claude Code
A game on the shared engine (`@prime-time/engine`, repo prime-time-engine, pinned by tag in `package.json`). Read `HANDOFF.md`, `README.md`, `CHANGELOG.md`, then `docs/Tennis roadmap.md` (current slices) and `docs/Prime Time finer output plan.md` (engine and camera rules). One slice per session.

## Hard rules
1. Import the engine by package name; never copy engine files in. If the engine needs a change, make it in the engine repo, tag a release, then bump the pin here.
2. Sims are pure (no three.js, no DOM), fixed-step and seeded through the engine's `core/rng.js`: the same seed and inputs give the same match.
3. No third-party assets yet: everything is drawn or synthesised in code. (Slice 2.2 changes this to CC0 only, with an asset manifest, a test and `public/assets/CREDITS.md`.)
4. localStorage keys are prefixed `tennis-`.
5. `base: './'` in `vite.config.js`; the build is published to GitHub Pages from `dist/`.
6. Generic names and no real logos for clubs, venues and players.
7. Never push a `file:` engine dependency (it is only for trying an engine change locally with `npm install ../prime-time-engine`; switch back to a tag before pushing).
8. The cricket repo (`prime-time-cricket`) is never touched from here.

## Commands
```
npm install   npm run dev   npm test   npm run build
node tools/determinism.mjs   node tools/fingerprints.mjs      # pure node sim checks
node tools/smoke.cjs   node tools/mobile.cjs   node tools/lookshots.cjs   # browser checks (see QUICKSTART.md)
```

## Working style
- Run `npm test` and `npm run build` before finishing. Say plainly what could not be verified (audio, real-GPU speed, touch, how motion looks). Add a CHANGELOG entry per change with a "Not verified" line.
- A visual change must not move `tools/fingerprints.mjs`. Change the sim first, record baselines after, looks last. Ask before any change to the sim's rules.
- Feature branch, PR, wait for all CI checks, merge with `gh pr merge N --merge`. Never push to `main`. Golf is frozen: do not edit it.
