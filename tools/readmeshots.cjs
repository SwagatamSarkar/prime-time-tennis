// The README's screenshots (docs/screenshots, 1280 x 720 drawn, saved at 960 x 540). Needs the dev server (PORT, default 5199) and Playwright (PLAYWRIGHT env;
// CHROME: a browser to use instead of Playwright's own). ONLY=name,name for some.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), path = require('path');
const OUT = path.join(__dirname, '..', 'docs', 'screenshots'), PORT = process.env.PORT || 5199, ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
const rally = (p, n) => p.evaluate((n) => window.__tennis.until((m) => m.phase === 'flight' && m.ball.shots >= n && m.pl[0].anim.mode === 'fh' && m.pl[0].anim.p > 0.4, 120 * 400), n);
const SHOTS = {
  menu: { qs: 'venue=montecarlo', menu: true, wait: 2500 },
  venues: { qs: 'venue=rio', menu: true, wait: 1500, run: (p) => p.evaluate(() => { document.getElementById('goSetup').click(); document.querySelector('.vc').scrollIntoView(); document.getElementById('menu').scrollTop -= 30; }) },
  'flyover-paris': { qs: 'venue=paris&intro=on&autostart=play&dt=0.0001', wait: 2500 },
  'flyover-newyork': { qs: 'venue=newyork&intro=on&autostart=play&dt=0.0001', wait: 2500 },
  'gameplay-london': { qs: 'venue=london&you=ferrer&opp=moretti&autostart=watch', run: (p) => rally(p, 3) },
  'gameplay-paris': { qs: 'venue=paris&you=vasquez&opp=thornton&autostart=watch', run: (p) => rally(p, 4) },
  'night-newyork': { qs: 'venue=newyork&you=holloway&opp=nakagawa&autostart=watch', run: (p) => rally(p, 3) },
  'set-break-rio': { qs: 'venue=rio&you=vasquez&opp=thornton&format=best3&breaks=on&autostart=watch', run: (p) => p.evaluate(() => window.__tennis.until((m) => m.sc.sets.length === 1)), wait: 1500 },
};
(async () => {
  const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [name, s] of Object.entries(SHOTS)) {
    if (ONLY.length && !ONLY.includes(name)) continue;
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    await p.goto(`http://localhost:${PORT}/?quality=standard&weather=clear&cuts=off&sw=off&nosplash=1&${s.qs}${s.qs.includes('dt=') ? '' : '&dt=0.004'}`, { waitUntil: 'domcontentloaded', timeout: 180000 });
    await p.waitForFunction((m) => window.__tennis?.state === (m ? 'menu' : 'game'), !!s.menu, { timeout: 180000 }); await p.waitForTimeout(1500);
    if (s.run) await s.run(p); await p.waitForTimeout(s.wait ?? 700);
    const big = await p.screenshot({ timeout: 180000 }), q = await b.newPage({ viewport: { width: 960, height: 540 } });
    await q.setContent(`<body style="margin:0"><img style="display:block;width:960px;height:540px" src="data:image/png;base64,${big.toString('base64')}">`); await q.waitForTimeout(150);
    await q.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 84 }); await p.close(); await q.close(); console.log(name);
  }
  await b.close();
})().catch((e) => { console.error('readmeshots crashed:', e.message); process.exit(1); });
