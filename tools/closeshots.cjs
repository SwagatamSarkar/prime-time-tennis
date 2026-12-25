// Close-up sheet: the figures as a close shot shows them (each player from the front across the net, and the server from the side), on desktop at the standard tier. This is where the shared rig's art shows (hoops, joins, hands, face).
// Read-only: it changes no game file. Needs the dev server (`npm run dev -- --port 5199`) and Playwright (PLAYWRIGHT env).
// Usage: OUT=dir node tools/closeshots.cjs   (env PORT, PLAYWRIGHT, VENUE=paris, YOU=vasquez OPP=thornton for the women's draw, QS="&post=0")
const { chromium } = require(process.env.PLAYWRIGHT || '/Users/swagatamsarkar/Games/Cricket/prime-time-cricket/node_modules/playwright');
const path = require('path'), fs = require('fs');
const OUT = process.env.OUT || path.join(__dirname, '..', 'test-output', 'close'), PORT = process.env.PORT || 5199, VENUE = process.env.VENUE || 'paris';
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  p.on('pageerror', (e) => { console.error('page error:', e.message); process.exitCode = 1; });
  await p.addInitScript((c) => { localStorage.removeItem('tennis-cfg'); if (c.you) localStorage.setItem('tennis-cfg', JSON.stringify(c)); }, { you: process.env.YOU || '', opp: process.env.OPP || '' });
  await p.goto(`http://localhost:${PORT}/?quality=standard&venue=${VENUE}&cuts=off&camera=gameplay&autostart=watch&dt=0.012${process.env.QS || ''}`, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await p.waitForFunction(() => window.__tennis && window.__tennis.state === 'game' && window.__tennis.m, null, { timeout: 180000 });
  const files = [];
  for (const shot of ['isoA', 'isoB', 'isoServe']) {   // the game has no close shots (slice 3.6): the camera is placed by hand
    await p.evaluate((s) => {
      const m = window.__tennis.m, side = s === 'isoServe', q = side ? m.pl[m.sBody ?? m.server] : m.pl[s === 'isoA' ? 0 : 1];
      window.__tennis.lock('free', side ? { pos: [q.x + 3.6, 1.7, q.z + q.end * 0.8], look: [q.x, 1.35, q.z], hfov: 20 } : { pos: [q.x * 0.5 + 1.8, 1.7, q.z - q.end * 9], look: [q.x, 1.38, q.z], hfov: 19 });
    }, shot); await p.waitForTimeout(2500);
    const f = path.join(OUT, `close-${shot}.png`); await p.screenshot({ path: f }); files.push([shot, f]); console.log(path.basename(f));
  }
  await b.close();
  const b2 = await chromium.launch(); const s = await (await b2.newContext({ viewport: { width: 1280, height: 400 } })).newPage();
  await s.setContent(`<body style="margin:0;background:#111;color:#ddd;font:12px sans-serif;display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:4px">${files.map(([n, f]) => `<figure style="margin:0"><img style="width:100%;display:block" src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}"><figcaption>${n}</figcaption></figure>`).join('')}</body>`);
  await s.waitForTimeout(500); const sheet = path.join(OUT, 'sheet-close.jpg'); await s.screenshot({ path: sheet, fullPage: true, type: 'jpeg', quality: 88 }); console.log(sheet); await b2.close();
})().catch((e) => { console.error('closeshots crashed:', e.message); process.exit(2); });
