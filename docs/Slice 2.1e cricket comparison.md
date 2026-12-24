# Slice 2.1e: cricket's players against tennis's (Dec 24, 2026)

Cricket was read only (v9.8.1, its built `dist/` served on a scratch port; nothing in that repo was edited). Frames: `docs/figures-2.1e-compare.jpg` (cricket, tennis before, tennis after), same 1280x720 window as `tools/closeshots.cjs`.

## What the code says
The engine rig is a copy of cricket's `players/humanoid.js` (v9.7.0) and is now **ahead of it**: the engine has the v0.11 face (soft mouth, brow strokes, hair cap ending at brow height), 16-sided limbs, short sleeves, real shorts, level of detail. Cricket's own copy still has the older face and 12-sided limbs. So the rig is not why cricket looks better. The differences are around the figure:

| Gap | Cricket | Tennis before 2.1e | Done in 2.1e |
| --- | --- | --- | --- |
| Light | Neutral tone mapping, a warm rim light behind the players, sun shadows (VSM), a hemisphere light | no tone mapping, no rim light, blob shadows | tone mapping and a camera-relative rim light (tennis `main.js`; `?rim=0`, `?tone=0` switch off). Real sun shadows not ported (cost on four figures plus officials; decide with 2.2 venues) |
| Colour | saturated kit, strong contrast against grass | muddy: skin and kit shaded to brown | tone mapping and rim lift it; kit colours are unchanged |
| Kit art | hoops, V-neck, sponsor on the chest, sleeve bands, headwear on every figure, cream whites option | plain shirt, no marks | chest mark (names from the ad boards), wristbands. Hoops stay off (belt-like on a close shot, see 2.1d) |
| Hands | gloves (white, with cuffs) make them read as hands; bare hands are still balls | mitts | `hands: 'fist'` in the engine: palm, four curled fingers and a thumb, one mesh a hand |
| Face | older than the engine's | better already | nothing to port |
| Seams | none visible at its distance | a jagged ring at each elbow and each shorts hem on a close shot | elbow and knee balls resized (engine v0.15.0) |
| Size and distance | figures 250 to 350 px tall, a stadium behind | 400 to 1000 px in the close shots, a dark wall behind | the close shots are exempt from the size cap; not changed |
| `?toon` outline, `?flatlight` | trials, off by default | dropped | not ported on purpose |

## Cost
On court, triangles: standard 129.8k, low 92.4k (were 162k and 123k). The finer hands add about 350 a hand; lite figures (officials on standard, everyone on low) now use 10-sided limbs and smaller balls, which saves more than it adds.

## Not done, to decide
Sun shadows from the figures; headwear on players (a cap or visor is only for `hairStyle` cap and visor today); a shirt pattern (the rig has pinstripe and sash).
