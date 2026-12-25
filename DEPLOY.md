# Deployment

Published by GitHub Pages from this repo: https://swagatamsarkar.github.io/prime-time-tennis/

## One-time setup
1. Settings > Pages > Build and deployment > Source: **GitHub Actions**.
2. Actions > "Deploy to GitHub Pages" > Run workflow. The first push fails at the deploy step until step 1 is done; that is expected.

## How it works
`.github/workflows/pages.yml` runs on every push to `main` (or by hand): `npm ci`, `npm test`, `npm run build`, then publishes `dist/`. `checks.yml` runs the tests and build, the sim checks, the smoke run and the phone pass on pull requests, and `pages.yml` runs it again before publishing.

## Releasing a version
Set `version` in `package.json` and `package-lock.json` (the game reads it at build time), update the version in `README.md`, `QUICKSTART.md` and `PROJECT_STATE.md`, head the `CHANGELOG.md` entry with it, and tag the merge commit `vX.Y.Z`.

## Upgrading the engine
`npm install github:SwagatamSarkar/prime-time-engine#vX.Y.Z`, then `npm test` and `npm run build`, then push.

## Rollback
Revert the bad commit on `main` and push, or Actions > open an older successful run > Re-run all jobs.

## Note: `.npmrc`
npm 12 refuses git dependencies unless allowed. `.npmrc` sets `allow-git=root`, which allows only the engine dependency this project lists itself. Keep that file.
