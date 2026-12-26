# Handoff: Prime Time Tennis (start here in a fresh context)

Last updated Dec 26, 2026, after 0.19.0 (slice 4.1, then the closer camera and fuller stadium restored). Read this, then `CLAUDE.md`, `docs/Tennis roadmap.md` ("Order from Dec 26, 2026") and the top of `CHANGELOG.md`. Earlier handoff notes are in git history.

## Where things stand
The outside review (Dec 24) said not to start release 4. Done since: lob defence (PR #40), floating touch stick (PR #41), replay side view (PR #42), shot balance and v0.9.0 (PR #43), phone setup screen (PR #44, step D), cutscenes (PR #45, step E), 0.10.0 with a docs pass (PR #46), recorded sounds (PR #47, step F, 0.11.0), Halle renamed to Leipzig (PR #48, 0.11.1), six venues (PR #49, F2, 0.12.0), six more (PR #50, F3, 0.13.0), the crowd with slam signatures (PR #51, step G, 0.14.0), fewer oohs with a new intro framing (PR #52, 0.14.1) High graphics (PR #53, step H, 0.15.0) ponytails, buns and braids (0.16.0, engine v0.18.1), the four iPhone fixes (0.16.1 to 0.17.0) slice 4.1 (0.18.0) and the restored stadium (0.19.0).

**Venues:** 20, the four slams in `VENUES` and sixteen events in `EVENTS` (`src/courts.js`): 8 hard, 6 clay, 6 grass (a test holds the mix). Sego's choices: Belgrade is grass, not clay; Rio de Janeiro stands in place of Munich ("we already have one german city"), on grass to keep the mix. The slam tour and the daily match stay on the four slams. A renamed venue goes in `RENAMED` (`src/courts.js`) so old links and saved settings still work.

## Next, in this order (Sego, Dec 26, 2026)
Done: fix 1, buttons (PR #56, 0.16.1); fix 2, court view only (PR #57, 0.16.2); link previews (PR #58, 0.16.3); fix 3, players move their feet (PR #59, 0.16.4, `src/gait.js`); fix 4, the open stadium, Sego's choice D (0.17.0, since undone in 0.19.0). No sim changes in any of them. The `proto/stadium` branch is spent and can be deleted.

Done: 4.1 (0.18.0): the tutorial and practice (`src/drill.js`, a `Match` subclass, so `game.js` is untouched), offline play and the home-screen manifest, Android vibration.

1. **New backdrops (start here).** Sego, Dec 26, 2026, after playing 0.17.0: "the earlier fuller court stadium was better"; zooming out to show the backdrop "is not good for gameplay"; "the venue graphics is really bad"; "the cricket or golf backdrops are much much more mature looking". The camera and stands are already put back (0.19.0): **do not move the camera or thin the stands again.** Compare cricket's and golf's backdrops with tennis's (cricket is not on this machine: read it with `gh api`, never change it; golf is in `../prime-time-golf`, frozen; the engine has `src/scenery/`), then show Sego frames before merging. With this camera little backdrop shows in play: it is seen on the menu, in portrait and in replays.
2. **A one-page playtest guide**, like cricket's (read it from GitHub with `gh api`; the cricket repo is not on this machine), then the friends' playtest. The guide should ask a new player to run the tutorial first and say where they stopped and how long it took.
3. 4.2 (**numbers first**), then 4.3 with a copy-result for the daily match (like golf's).

Before more visuals after these: a phone frame-time budget, tested on Sego's phone. After release 4 the next visual effort goes on swings, footwork and player styles. No new venues; online play stays off. The older R4a to R4d items (net tape flicker, map pins, skylines, polish, balance) have no place in this order yet.

**A design idea for 4.1, not tried:** a pure `src/drill.js` that subclasses `Match` (own feed and point flow, a soft returning partner), so `game.js` is not edited and the fingerprints cannot move. Test it in node with a scripted new player (timing noise) for the five-shot rally. On Easy the sim swings by itself, so the tutorial should use `assist: 'standard'` to teach timing.

## How Sego wants it done (Dec 25, 2026)
- Work through the phases, merge each PR yourself once every CI check is green, delete the merged branch, update the docs, and ping only when a fresh context is needed. End a phase with a handoff prompt.
- Sim changes are covered by that: record before and after numbers in the PR and CHANGELOG.
- Never push to `main`. Golf is frozen (bug fixes only; the shared plan's Status paragraph is the exception). Never touch the cricket repo.

## Sego's hand play so far
**Phone, Dec 25 (before 0.14.1):** the recorded sounds are good. Too many oohs (fixed in 0.14.1). The opening cutscene did not look good: "only show the stadium with little of the backdrop" (read as the match intro, not the splash; changed in 0.14.1). **Ask Sego whether both are right now.**

**Laptop, new in 0.15.0:** Settings, Graphics, High: does it look better, and does play stay smooth?

**iPhone Safari, v0.15.0 (reported Dec 26):** the four fixes above; "Space to skip" printed over Sound and Menu; the flyover filled the screen with dark stadium structure; cutscenes don't look good; the on-court instructions were small and faint; no venue backdrops visible.

**Check with Sego on the phone after 0.18.0:** can a new player finish the tutorial, and which lesson is hardest (timing and aim are the likely ones); is the lesson card in the way; does the home-screen icon work and does the game open with no signal; vibration needs an Android phone. **Still from 0.17.0:** do the players still look wooden; is the court big enough now, in landscape and portrait; frame rate with the fuller crowd back. And still from 0.16.2: do buttons work with a thumb on the stick (not verified on real Safari); is the line-call review worth keeping now the other scenes are gone; is the change of ends clear with only a banner.

**Still owed (phone and laptop):** does the stick feel right; does holding feel risky or just bad; is flat worth using; is lob still useful; does aiming pay; can you follow the ball; replay motion; frame rate (`?shadows=0` against `?shadows=1`, and the fuller crowd); how the crowd stands, claps and hushes; umpire calls by ear; portrait serve view; gamepad.

## Known gaps
- Far skylines (`skyline.js`) barely show from the match camera.
- On a phone the map pins sit closer than a thumb (Europe above all); the venue cards are the main way to choose.
- The newer venues have been seen only on software rendering: frame rate with their backdrops is unmeasured.
- The shared plan file (identical in all four repos) still says recorded sound and short cutscenes are left; it was not edited, since cricket is never touched from here.
- Computer-v-computer winners are about 21% at Pro (plan target 25%).
- Lob may be weak: about as good as drop shots only.
- Figures' hands and faces are simple; the crowd reads as blocks from the match camera.
- The Gameplay and Classic serve views are still close (434 and 595 px against the 260 px cap).

## Working notes that cost time before
- `tools/mobile.cjs` leaves another camera chosen after its two-thumbs check; set `cfg.camera` before measuring anything after it.
- A figure is hidden with `f.show(false)`, not `f.root.visible`: the arms are outside the root.
- The home-screen Tutorial tile is first only for someone who has never played; `tools/smoke.cjs` sets `tennis-tutorial` so its keyboard walk starts on Quick match.
- A portrait frame is limited by width, so changing tilt barely changes size: `broadcastFrame` picks the lowest court that costs under 4% (`TALL_BOTTOM`).
- CI's phone pass took 14 minutes on Dec 26, not 10.
- Frame time can be measured on the real GPU: headless Chromium with `--use-angle=metal --disable-gpu-vsync --disable-frame-rate-limit`, one `readPixels` a frame. Software GL (the tools' default) says nothing about speed.
- Upgrading the engine needs `npm install --allow-git=all github:...#vX.Y.Z` (npm 12 treats the upgrade as a nested git dependency), then `npm ci` to confirm.
- The engine tag `v0.17.0` is incomplete; use 0.17.1 or later. After an engine merge, check the content on `main` before tagging.
- Judge a backdrop with `VENUES=<id> node tools/venueshots.cjs` (dev server on 5199): landmarks hide behind the city ring or the score bug at top left.
- Order: sim changes, then baselines, then looks. A view change must not move `tools/fingerprints.mjs`.
- Browser tools: `npm run build && npx vite preview --port 5199`, stop it afterwards, and give `replayshots.cjs` and `mobile.cjs` up to 10 minutes. CI's phone job takes about 10 minutes.
- A shot name the director does not have stops the frame loop (black screen); `test/stage.test.js` now checks the names.
- `tools/habits.mjs` with 100 matches takes several minutes; sweeps run faster split into parallel processes with `TUNE` set in each.
- A pushed commit cancels in-progress runs on the same PR: batch pushes.
- CDP `Input.dispatchTouchEvent`: a `touchEnd` lists the finger that **lifts**. Getting this backwards lifted the thumb and made a check pass for the wrong reason.
- `gh pr checks N` exits 8 while anything is pending. Read its exit code, not a filtered listing, before merging; delete a branch only after `gh pr view` says MERGED (deleting the branch of an open PR closes it).
- The phone pass does not cover a laptop layout: take a 1280x720 frame for anything placed along the bottom (the shot buttons are there too).
- CI's Linux fonts are wider than a Mac's: a card that fits one or two lines here can wrap there and cover a player. Try it with `font-family: Verdana` before pushing.
- The check tools pass `?cuts=off` so a line-call review resolves at once; without it an AI challenge can hide the controls just as a check taps (a failure that shows only now and then).
- A CI phone failure has its own frames: `gh run download <run id>`.
