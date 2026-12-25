// Backdrop contact sheet (slice 3.7): the skyline, mountains and sea of each venue seen from the top of the stadium and from outside,
// one row per venue (three angles round the horizon plus a wide frame from outside), desktop standard tier (or QUALITY=low). Read-only.
// Needs the dev server (`npm run dev -- --port 5199`) and Playwright (PLAYWRIGHT env). Software GL is slow: allow a few minutes.
// Usage: OUT=dir node tools/venueshots.cjs   (env PORT, PLAYWRIGHT, VENUES=melbourne,paris, TIME=day|dusk|night, WEATHER=clear|rain, QUALITY=standard|low, QS="&post=0")
const { chromium } = require(process.env.PLAYWRIGHT || '/Users/swagatamsarkar/Games/Cricket/prime-time-cricket/node_modules/playwright');
const path = require('path'), fs = require('fs');
const OUT = process.env.OUT || path.join(__dirname, '..', 'test-output', 'venues'), PORT = process.env.PORT || 5199;
const VENUES = (process.env.VENUES || '').split(',').filter(Boolean), TIME = process.env.TIME || '', WX = process.env.WEATHER || 'clear', Q = process.env.QUALITY || 'standard';
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (!VENUES.length) VENUES.push(...(await import('../src/courts.js')).ALL_VENUES.map((v) => v.id));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage();
  p.on('pageerror', (e) => { console.error('page error:', e.message); process.exitCode = 1; });
  await p.addInitScript(() => localStorage.removeItem('tennis-cfg'));
  const rows = [];
  for (const venue of VENUES) {
    await p.goto(`http://localhost:${PORT}/?quality=${Q}&venue=${venue}${TIME ? '&time=' + TIME : ''}&weather=${WX}&cuts=off&camera=gameplay&autostart=watch&dt=0.012${process.env.QS || ''}`, { waitUntil: 'domcontentloaded', timeout: 180000 });
    await p.waitForFunction(() => window.__tennis && window.__tennis.state === 'game' && window.__tennis.m, null, { timeout: 180000 });
    const files = [];
    const city = (a) => ({ pos: [0, 58, 30], look: [Math.sin(a) * 400, 66, -Math.cos(a) * 400], hfov: 46 });
    for (const [name, opts] of [['left', city(-0.95)], ['mid', city(0)], ['right', city(0.95)], ['fly', { pos: [-83, 68, 135], look: [0, 24.5, -41], hfov: 55 }]]) {
      await p.evaluate((o) => window.__tennis.lock('free', o), opts);
      await p.waitForTimeout(2200);
      const f = path.join(OUT, `${venue}-${name}.png`); await p.screenshot({ path: f }); files.push(f); console.log(path.basename(f));
    }
    rows.push([venue, files]);
  }
  await b.close();
  const b2 = await chromium.launch(), s = await (await b2.newContext({ viewport: { width: 1600, height: 400 } })).newPage();
  await s.setContent(`<body style="margin:0;background:#111;color:#ddd;font:12px sans-serif;padding:4px">${rows.map(([v, fs_]) => `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:3px;margin-bottom:3px">${fs_.map((f, i) => `<figure style="margin:0;position:relative"><img style="width:100%;display:block" src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}"><figcaption style="position:absolute;left:6px;top:4px;color:#fff;text-shadow:0 0 3px #000">${v} ${['left', 'mid', 'right', 'fly'][i]}</figcaption></figure>`).join('')}</div>`).join('')}</body>`);
  await s.waitForTimeout(800); const sheet = path.join(OUT, `sheet-venues-${TIME || 'auto'}.jpg`); await s.screenshot({ path: sheet, fullPage: true, type: 'jpeg', quality: 86 }); console.log(sheet); await b2.close();
})().catch((e) => { console.error('venueshots crashed:', e.message); process.exit(2); });
