# Handoff: Prime Time Tennis (start here in a fresh context)

Last updated Dec 25, 2026, after step F (recorded sounds). Read this, then `CLAUDE.md`, `docs/Tennis roadmap.md` ("Current order"), `docs/Prime Time Tennis independent review.md`, `docs/Prime Time Tennis flagship upgrade plan.md` and the top of `CHANGELOG.md`. Earlier handoff notes are in git history.

## Where things stand
The outside review (Dec 24) said not to start release 4. Done since: lob defence (PR #40), floating touch stick (PR #41), replay side view (PR #42), shot balance and v0.9.0 (PR #43), phone setup screen (PR #44, step D), cutscenes (PR #45, step E), 0.10.0 with a docs pass (PR #46), and recorded sounds (step F, 0.11.0).

## Next, in order (one branch, PR and minor version each)
1. **F3** (**F2** shipped as 0.12.0): 20 venues in all (Sego, Dec 25: "some more popular venues", then "20 for parity"), six per release, as `EVENTS` in `src/courts.js`; each needs a backdrop, a look, a map pin (check Europe's crowding and the phone picker), README rows and new fingerprints (existing ones must not move). Names are invented. Sego swapped Turin, Mallorca and Newport for Moscow, Belgrade and Munich; then asked for more grass and fewer hard courts, so Montreal, Beijing and Munich are grass. Later the same day: Rio de Janeiro replaces Munich ("we already have one german city"), taking its grass slot: Belgrade is **grass, not clay** (Sego, Dec 25), so the final mix is **8 hard, 6 clay, 6 grass**. Halle became Leipzig (Saxony Grass Open) in 0.11.1.

| Release | City | Tournament, arena | Surface, month, session, roof | Backdrop |
|---|---|---|---|---|
| F2 | Miami | Biscayne Open, Palmetto Park Stadium | hard, March, day, open | ocean, white towers, palms |
| F2 | Madrid | Meseta Open, Caja del Sol | clay, May, day, retractable | towers, plateau, far mountains |
| F2 | Rome | Seven Hills Open, Campo dei Pini | clay, May, dusk, open | umbrella pines, domes, low hills |
| F2 | Dubai | Gulf Tennis Championships, Creekside Stadium | hard, February, night, open | desert edge, tall spire, water |
| F2 | Shanghai | Huangpu Masters, Magnolia Court | hard, October, night, retractable | river, lit skyscrapers |
| F2 | Moscow | Winter Palace Cup, Sparrow Hills Arena | hard, October, night, indoor | onion domes, tiered towers, river, snow |
| F3 | Barcelona | Catalan Open, Tibidabo Club | clay, April, day, open | spired skyline, hills, sea |
| F3 | Buenos Aires | River Plate Open, Parque Palermo | clay, February, dusk, open | towers, obelisk, parkland |
| F3 | Montreal | Laurentian Open, Mount Royal Stadium | grass, August, day, open | wooded hill, downtown, river |
| F3 | Beijing | Northern Capital Open, Jade Court | grass, October, night, retractable | tiled roofs, towers, mountains |
| F3 | Belgrade | Danube Open, Kalemegdan Courts | grass, April, day, open | hilltop fortress, two rivers |
| F3 | Rio de Janeiro | Guanabara Open, Jardim Atlantico | grass, November, day, open | rounded peak, statue on a mountain, bay, beach |

2. **G** 3.7b venue signatures and crowd. **H** 3.8 laptop light and grade.

Release 4 waits for Sego's hand play.

## How Sego wants it done (Dec 25, 2026)
- Work through the phases, merge each PR yourself once every CI check is green, delete the merged branch, update the docs, and ping only when a fresh context is needed. End a phase with a handoff prompt.
- Sim changes are covered by that: record before and after numbers in the PR and CHANGELOG.
- Never push to `main`. Golf is frozen (bug fixes only; the shared plan's Status paragraph is the exception). Never touch the cricket repo.

## Owed by Sego (hand play, phone and laptop)
Does the stick feel right; does holding feel risky or just bad; is flat worth using; is lob still useful; does aiming pay; can you follow the ball; replay motion; do the cutscenes feel short and do they skip with one tap; frame rate (`?shadows=0` against `?shadows=1`); the recorded sounds, umpire calls and crowd by ear (chosen without listening); portrait serve view; gamepad.

## Known gaps
- The shared plan file (identical in all four repos) still says recorded sound and short cutscenes are left; it was not edited, since cricket is never touched from here.
- Computer-v-computer winners are about 21% at Pro (plan target 25%).
- Lob may be weak: about as good as drop shots only.
- Figures' hands and faces are simple; the crowd reads as blocks from the match camera.
- The Gameplay and Classic serve views are still close (434 and 595 px against the 260 px cap).
- The intro aerial stays under the roof at roofed venues, so it shows the bowl rather than the skyline.

## Working notes that cost time before
- Order: sim changes, then baselines, then looks. A view change must not move `tools/fingerprints.mjs`.
- Browser tools: `npm run build && npx vite preview --port 5199`, stop it afterwards, and give `replayshots.cjs` and `mobile.cjs` up to 10 minutes. CI's phone job takes about 10 minutes.
- A shot name the director does not have stops the frame loop (black screen); `test/stage.test.js` now checks the names.
- `tools/cutshots.cjs` moves only a scene's clock; the ceremony and camera glide keep their own, so the tool sets them too.
- `tools/habits.mjs` with 100 matches takes several minutes; sweeps run faster split into parallel processes with `TUNE` set in each.
- A pushed commit cancels in-progress runs on the same PR: batch pushes.
