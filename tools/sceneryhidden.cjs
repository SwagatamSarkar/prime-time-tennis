// The scenery round a venue is not drawn under the still Broadcast camera (`sceneryHidden` in src/flyover.js). This proves that nothing is lost: for each venue,
// screen shape and roof state it takes the same frozen frame with the scenery on and off and compares every pixel. Exit code 1 when any differ.
// Needs the dev server or a preview (PORT, default 5199) and Playwright (PLAYWRIGHT env). CHROME: a browser to use instead of Playwright's own.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const PORT = process.env.PORT || 5199, SHAPES = [[1280, 720], [960, 720], [1290, 540], [844, 390], [390, 844], [768, 1024]];
(async () => {
  const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let bad = 0;
  for (const venue of (process.env.VENUES ? process.env.VENUES.split(',') : (await import('../src/courts.js')).ALL_VENUES.map((v) => v.id))) for (const weather of (process.env.WEATHER || 'clear,rain').split(',')) {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    await p.goto(`http://localhost:${PORT}/?quality=low&venue=${venue}&weather=${weather}&cuts=off&sw=off&camera=broadcast&autostart=watch&nosplash=1&dt=0.0001`, { waitUntil: 'domcontentloaded', timeout: 180000 });
    await p.waitForFunction(() => window.__tennis?.state === 'game' && window.__tennis.arena.scenery, null, { timeout: 180000 });
    for (const [width, height] of SHAPES) {
      await p.setViewportSize({ width, height }); await p.waitForTimeout(300);
      const n = await p.evaluate(() => window.__tennis.sceneryDiff());
      if (n) bad++; console.log(`${venue} ${weather} ${width}x${height}: ${n} pixels differ`);
    }
    await p.close();
  }
  await b.close(); if (bad) process.exitCode = 1;
})().catch((e) => { console.error('sceneryhidden crashed:', e.message); process.exit(2); });
