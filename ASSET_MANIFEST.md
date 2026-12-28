# Asset manifest

Every file that ships in `public/` (and so in the build) must have a row here. A test (`test/assets.test.js`) fails if a file in `public/` is
missing from this list or a row points at a file that is not there. Only CC0 third-party assets are allowed; each is also credited in
`public/assets/CREDITS.md` with its source asset. Everything else is drawn or synthesised in code.

| File | What it is | Source | Licence | Used by |
|---|---|---|---|---|
| `public/og.jpg` | Link preview picture, 1280x640: a frame of the game with the title (the same file as `docs/banner.jpg`, drawn by `tools/banner.cjs`) | Own work | n/a | `index.html` (Open Graph and Twitter tags) |
| `public/icons/icon-192.png` | App icon, 192 px | Own work (`tools/icons.cjs`) | n/a | `manifest.webmanifest`, `index.html` |
| `public/icons/icon-512.png` | App icon, 512 px | Own work (`tools/icons.cjs`) | n/a | `manifest.webmanifest` |
| `public/icons/icon-maskable-512.png` | App icon with a safe edge, 512 px | Own work (`tools/icons.cjs`) | n/a | `manifest.webmanifest` |
| `public/icons/apple-touch-icon.png` | iPhone home-screen icon, 180 px | Own work (`tools/icons.cjs`) | n/a | `index.html` |
| `public/manifest.webmanifest` | Web app manifest (add to home screen) | Own work | n/a | `index.html` |
| `public/assets/CREDITS.md` | Credits for the files below | Own work | n/a | people |
| `public/assets/tex/grass-court.jpg` | Grass colour map, 512 px, a fine-grain detail layer on the grass court | ambientCG Grass001 | CC0 | `src/view.js` (`detailTexture`) |
| `public/assets/tex/clay-court.jpg` | Dry earth colour map, 512 px, a fine-grain detail layer on the clay court | ambientCG Ground054 | CC0 | `src/view.js` (`detailTexture`) |
| `public/assets/sfx/hit-1.mp3` | Racket hit, variant 1 | Freesound 338122 by jacklilley (https://freesound.org/s/338122/) | CC0 | `src/audio.js` |
| `public/assets/sfx/hit-2.mp3` | Racket hit, variant 2 | Freesound 338122 by jacklilley (https://freesound.org/s/338122/) | CC0 | `src/audio.js` |
| `public/assets/sfx/hit-3.mp3` | Racket hit, variant 3 | Freesound 338122 by jacklilley (https://freesound.org/s/338122/) | CC0 | `src/audio.js` |
| `public/assets/sfx/serve.mp3` | Serve | Freesound 710041 by kletton97 (https://freesound.org/s/710041/) | CC0 | `src/audio.js` |
| `public/assets/sfx/bounce-1.mp3` | Ball bounce, variant 1 | Freesound 788264 by amsaenz03 (https://freesound.org/s/788264/) | CC0 | `src/audio.js` |
| `public/assets/sfx/bounce-2.mp3` | Ball bounce, variant 2 | Freesound 788264 by amsaenz03 (https://freesound.org/s/788264/) | CC0 | `src/audio.js` |
| `public/assets/sfx/bounce-3.mp3` | Ball bounce, variant 3 | Freesound 788264 by amsaenz03 (https://freesound.org/s/788264/) | CC0 | `src/audio.js` |
| `public/assets/sfx/slide.mp3` | Slide on clay and grass | Freesound 504383 by Joao_Janz (https://freesound.org/s/504383/) | CC0 | `src/audio.js` |
| `public/assets/sfx/squeak-1.mp3` | Shoe squeak, variant 1 | Freesound 88502 by shakaharu (https://freesound.org/s/88502/) | CC0 | `src/audio.js` |
| `public/assets/sfx/squeak-2.mp3` | Shoe squeak, variant 2 | Freesound 88502 by shakaharu (https://freesound.org/s/88502/) | CC0 | `src/audio.js` |
| `public/assets/sfx/squeak-3.mp3` | Shoe squeak, variant 3 | Freesound 88502 by shakaharu (https://freesound.org/s/88502/) | CC0 | `src/audio.js` |
| `public/assets/sfx/crowd-bed.mp3` | Crowd murmur loop | Freesound 381367 by FunWithSound (https://freesound.org/s/381367/) | CC0 | `src/audio.js` |
| `public/assets/sfx/applause.mp3` | Applause | Freesound 57587 by cognito perceptu (https://freesound.org/s/57587/) | CC0 | `src/audio.js` |
| `public/assets/sfx/cheer.mp3` | Cheer and applause | Freesound 455659 by kyles (https://freesound.org/s/455659/) | CC0 | `src/audio.js` |
| `public/assets/sfx/gasp.mp3` | Crowd gasp | Freesound 635110 by RadioCounseling (https://freesound.org/s/635110/) | CC0 | `src/audio.js` |
| `public/assets/sfx/ooh.mp3` | Crowd "ooh" | Freesound 870652 by CHallSmith (https://freesound.org/s/870652/) | CC0 | `src/audio.js` |
| `public/assets/sfx/groan.mp3` | Crowd groan | Freesound 124996 by phmiller42 (https://freesound.org/s/124996/) | CC0 | `src/audio.js` |
| `public/assets/venues/melbourne.jpg` | Venue card picture | A frame of the game itself (`tools/venuecards.cjs`) | Own work | `src/main.js` |
| `public/assets/venues/paris.jpg` | Venue card picture | A frame of the game itself (`tools/venuecards.cjs`) | Own work | `src/main.js` |
| `public/assets/venues/london.jpg` | Venue card picture | A frame of the game itself (`tools/venuecards.cjs`) | Own work | `src/main.js` |
| `public/assets/venues/newyork.jpg` | Venue card picture | A frame of the game itself (`tools/venuecards.cjs`) | Own work | `src/main.js` |
| `public/assets/venues/palmsprings.jpg` | Venue card picture | A frame of the game itself (`tools/venuecards.cjs`) | Own work | `src/main.js` |
| `public/assets/venues/montecarlo.jpg` | Venue card picture | A frame of the game itself (`tools/venuecards.cjs`) | Own work | `src/main.js` |
| `public/assets/venues/tokyo.jpg` | Venue card picture | A frame of the game itself (`tools/venuecards.cjs`) | Own work | `src/main.js` |
| `public/assets/venues/leipzig.jpg` | Venue card picture | A frame of the game itself (`tools/venuecards.cjs`) | Own work | `src/main.js` |
| `public/assets/venues/miami.jpg` | Venue card picture | A frame of the game itself (`tools/venuecards.cjs`) | Own work | `src/main.js` |
| `public/assets/venues/madrid.jpg` | Venue card picture | A frame of the game itself (`tools/venuecards.cjs`) | Own work | `src/main.js` |
| `public/assets/venues/rome.jpg` | Venue card picture | A frame of the game itself (`tools/venuecards.cjs`) | Own work | `src/main.js` |
| `public/assets/venues/dubai.jpg` | Venue card picture | A frame of the game itself (`tools/venuecards.cjs`) | Own work | `src/main.js` |
| `public/assets/venues/shanghai.jpg` | Venue card picture | A frame of the game itself (`tools/venuecards.cjs`) | Own work | `src/main.js` |
| `public/assets/venues/moscow.jpg` | Venue card picture | A frame of the game itself (`tools/venuecards.cjs`) | Own work | `src/main.js` |
| `public/assets/venues/barcelona.jpg` | Venue card picture | A frame of the game itself (`tools/venuecards.cjs`) | Own work | `src/main.js` |
| `public/assets/venues/buenosaires.jpg` | Venue card picture | A frame of the game itself (`tools/venuecards.cjs`) | Own work | `src/main.js` |
| `public/assets/venues/montreal.jpg` | Venue card picture | A frame of the game itself (`tools/venuecards.cjs`) | Own work | `src/main.js` |
| `public/assets/venues/beijing.jpg` | Venue card picture | A frame of the game itself (`tools/venuecards.cjs`) | Own work | `src/main.js` |
| `public/assets/venues/belgrade.jpg` | Venue card picture | A frame of the game itself (`tools/venuecards.cjs`) | Own work | `src/main.js` |
| `public/assets/venues/rio.jpg` | Venue card picture | A frame of the game itself (`tools/venuecards.cjs`) | Own work | `src/main.js` |

## Bundled libraries
Three.js (MIT) and the Prime Time engine (own work, all rights reserved) are bundled into the JavaScript.

## Not assets (generated at runtime)
Courts (painted onto a canvas in `src/view.js`), the stadium, crowd, skies (`src/view.js`, `src/skyline.js`), the cities, landmarks and grounds (`src/venuescenery.js`, `src/landmarks.js`), figures (the engine's rig), the other sounds (net, calls, chimes, stings, rain, thunder, and a synth fallback for each recording; `src/audio.js` and the engine), splash and UI are produced by code in `src/`.
