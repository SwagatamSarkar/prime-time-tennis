# Asset manifest

Every file that ships in `public/` (and so in the build) must have a row here. A test (`test/assets.test.js`) fails if a file in `public/` is
missing from this list or a row points at a file that is not there. Only CC0 third-party assets are allowed; each is also credited in
`public/assets/CREDITS.md` with its source asset. Everything else is drawn or synthesised in code.

| File | What it is | Source | Licence | Used by |
|---|---|---|---|---|
| `public/assets/CREDITS.md` | Credits for the files below | Own work | n/a | people |
| `public/assets/tex/grass-court.jpg` | Grass colour map, 512 px, a fine-grain detail layer on the grass court | ambientCG Grass001 | CC0 | `src/view.js` (`detailTexture`) |
| `public/assets/tex/clay-court.jpg` | Dry earth colour map, 512 px, a fine-grain detail layer on the clay court | ambientCG Ground054 | CC0 | `src/view.js` (`detailTexture`) |

## Bundled libraries
Three.js (MIT) and the Prime Time engine (own work, all rights reserved) are bundled into the JavaScript.

## Not assets (generated at runtime)
Courts (painted onto a canvas in `src/view.js`), the stadium, crowd, skies and skylines (`src/view.js`, `src/skyline.js`), figures (the engine's rig), sounds (synthesised in `src/audio.js`), splash and UI are produced by code in `src/`.
