// The pictures on the venue cards (public/assets/venues/<id>.jpg, 400 x 225): the game's own scenery, one frame a venue at its usual hour.
// Run it after a change to a venue's look. Needs the dev server (PORT, default 5199) and Playwright (PLAYWRIGHT env; CHROME: a browser to use). VENUES=a,b for some.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, '..', 'public', 'assets', 'venues'), PORT = process.env.PORT || 5199;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const ids = process.env.VENUES ? process.env.VENUES.split(',') : (await import('../src/courts.js')).ALL_VENUES.map((v) => v.id), { flyTarget } = await import('../src/flyover.js');
  const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const id of ids) {
    const p = await (await b.newContext({ viewport: { width: 400, height: 225 }, deviceScaleFactor: 2 })).newPage();
    await p.goto(`http://localhost:${PORT}/?quality=standard&venue=${id}&weather=clear&cuts=off&sw=off&autostart=watch&nosplash=1&dt=0.012`, { waitUntil: 'domcontentloaded', timeout: 180000 });
    await p.waitForFunction(() => window.__tennis?.state === 'game' && window.__tennis.m, null, { timeout: 180000 });
    await p.addStyleTag({ content: 'body>*:not(canvas){visibility:hidden!important}' });
    await p.evaluate((look) => window.__tennis.lock('free', { pos: [-46, 58, 132], look: [look[0], look[1] - 6, look[2]], hfov: 56 }), flyTarget(id)); await p.waitForTimeout(1200);
    const big = await p.screenshot({ type: 'png', timeout: 180000 }), q = await b.newPage({ viewport: { width: 400, height: 225 } });     // drawn at twice the size, then halved, so edges are clean
    await q.setContent(`<body style="margin:0"><img style="display:block;width:400px;height:225px" src="data:image/png;base64,${big.toString('base64')}">`); await q.waitForTimeout(150);
    await q.screenshot({ path: path.join(OUT, id + '.jpg'), type: 'jpeg', quality: 80 }); await p.close(); await q.close(); console.log(id);
  }
  await b.close();
})().catch((e) => { console.error('venuecards crashed:', e.message); process.exit(1); });
