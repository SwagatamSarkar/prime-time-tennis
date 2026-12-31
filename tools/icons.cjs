// Draws the app icons (own art: a ball over a court) and writes them to public/icons/. Run once when the art changes.
// Playwright is not a tennis dependency: PLAYWRIGHT points at its folder (default: the cricket repo's copy, read-only).
const { chromium } = require(process.env.PLAYWRIGHT || '/Users/swagatamsarkar/Games/Cricket/prime-time-cricket/node_modules/playwright');
const path = require('path');
/** `inset`: how much of the edge a maskable icon keeps clear (the phone may cut it into a circle). */
const svg = (inset, round) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%">
<rect width="512" height="512" rx="${round}" fill="#0d2350"/>
<g transform="translate(256 256) scale(${1 - inset}) translate(-256 -256)">
<rect x="70" y="34" width="372" height="444" rx="20" fill="#1f7a3d" stroke="#fff" stroke-width="16"/><rect x="114" y="68" width="284" height="376" fill="#2f66b0" stroke="#fff" stroke-width="8"/><path d="M114 256H398M256 68V444" stroke="#fff" stroke-width="8"/><g transform="translate(256 256)"><circle r="112" fill="#cfe83a" stroke="#fff" stroke-width="7.840000000000001"/><path d="M-80.64 -77.28C2.24 -33.6 2.24 33.6 -80.64 77.28M80.64 -77.28C-2.24 -33.6 -2.24 33.6 80.64 77.28" fill="none" stroke="#fff" stroke-width="10.08"/></g>
</g></svg>`;
const ICONS = [['icon-192.png', 192, 0, 104], ['icon-512.png', 512, 0, 104], ['icon-maskable-512.png', 512, 0.2, 0], ['apple-touch-icon.png', 180, 0, 0]];
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const [name, size, inset, round] of ICONS) {
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(`<body style="margin:0;width:${size}px;height:${size}px">${svg(inset, round)}</body>`);
    await p.screenshot({ path: path.join(__dirname, '..', 'public', 'icons', name), omitBackground: true });
  }
  await b.close();
})();
