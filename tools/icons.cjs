// Draws the app icons (own art: a ball over a court) and writes them to public/icons/. Run once when the art changes.
// Playwright is not a tennis dependency: PLAYWRIGHT points at its folder (default: the cricket repo's copy, read-only).
const { chromium } = require(process.env.PLAYWRIGHT || '/Users/swagatamsarkar/Games/Cricket/prime-time-cricket/node_modules/playwright');
const path = require('path');
/** `inset`: how much of the edge a maskable icon keeps clear (the phone may cut it into a circle). */
const svg = (inset) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%">
<rect width="512" height="512" fill="#0b1220"/>
<g transform="translate(256 256) scale(${1 - inset}) translate(-256 -256)">
<path d="M96 468 170 250h172l74 218z" fill="#2f74c0" stroke="#fff" stroke-width="7"/><path d="M256 250v218M142 334h228" stroke="#fff" stroke-width="5"/>
<circle cx="256" cy="190" r="148" fill="#d6e83a"/>
<path d="M135 105c62 40 62 130 0 170M377 105c-62 40-62 130 0 170" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round"/>
</g></svg>`;
const ICONS = [['icon-192.png', 192, 0], ['icon-512.png', 512, 0], ['icon-maskable-512.png', 512, 0.2], ['apple-touch-icon.png', 180, 0.06]];
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const [name, size, inset] of ICONS) {
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(`<body style="margin:0;width:${size}px;height:${size}px">${svg(inset)}</body>`);
    await p.screenshot({ path: path.join(__dirname, '..', 'public', 'icons', name) });
  }
  await b.close();
})();
