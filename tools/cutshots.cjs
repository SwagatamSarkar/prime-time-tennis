// Cutscene frame sheet (slice 3.6): the intro, a changeover, a set break and the match end, each caught at set moments of its own clock, on an
// emulated phone on its side (844x390) or upright (SHAPE=portrait), or a desktop (SHAPE=desk). The match is played by the computer; the tool only
// moves the scene's clock, so what is on screen is what the game draws at that moment. Read-only: it changes no game file.
// Needs `npm run build && npx vite preview --port 5199` and Playwright (PLAYWRIGHT env). Software GL is slow: allow a few minutes.
// Usage: OUT=dir node tools/cutshots.cjs   (env PORT, PLAYWRIGHT, SHAPE=phone|portrait|desk, VENUE=melbourne, MODE=singles|doubles, QS="&post=0")
const { chromium } = require(process.env.PLAYWRIGHT || '/Users/swagatamsarkar/Games/Cricket/prime-time-cricket/node_modules/playwright');
const path = require('path'), fs = require('fs');
const OUT = process.env.OUT || path.join(__dirname, '..', 'test-output', 'cut'), PORT = process.env.PORT || 5199;
const SHAPE = process.env.SHAPE || 'phone', VENUE = process.env.VENUE || 'melbourne', MODE = process.env.MODE || 'singles';
const SIZE = { phone: { width: 844, height: 390 }, portrait: { width: 390, height: 844 }, desk: { width: 1280, height: 720 } }[SHAPE];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext(SHAPE === 'desk' ? { viewport: SIZE } : { viewport: SIZE, deviceScaleFactor: 2, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { console.error('page error:', e.message); process.exitCode = 1; });
  await page.addInitScript(() => localStorage.removeItem('tennis-cfg'));
  await page.goto(`http://localhost:${PORT}/?nosplash=1&quality=${SHAPE === 'desk' ? 'standard' : 'low'}&venue=${VENUE}&time=day&weather=clear&format=best3&mode=${MODE}&camera=broadcast&dt=0.0167${process.env.QS || ''}`, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await page.waitForFunction(() => window.__tennis, null, { timeout: 180000 });
  await page.evaluate(() => document.getElementById('watch').click());
  await page.waitForFunction(() => window.__tennis.state === 'game' && window.__tennis.scenes().length, null, { timeout: 180000 });
  const frames = [];
  const at = async (name, t) => {
    await page.evaluate((s) => { const q = window.__tennis.scenes().find((x) => x.block); if (q) q.t = Math.max(q.t, s); }, t);
    await page.waitForTimeout(900);
    const file = path.join(OUT, `${SHAPE}-${name}.png`); await page.screenshot({ path: file, timeout: 120000 }); frames.push([name, file]); console.log(path.basename(file));
  };
  // drop the running scene, play on to the next moment wanted, and keep only the scene that moment started
  const on = async (cond) => {
    await page.evaluate((src) => {
      const T = window.__tennis, hit = new Function('m', 'return ' + src), end = () => { for (const q of T.scenes().splice(0)) if (q.onEnd) q.onEnd(); };
      // every break on the way is ended at once (the sim waits for it); the one the condition names keeps its scene
      for (let i = 0; i < 80; i++) { end(); T.until((m) => m.phase === 'between' || m.done || hit(m), 120 * 3600); if (hit(T.m)) break; }
      const list = T.scenes(); list.splice(0, list.length - 1);
    }, cond);
  };
  await at('intro-1-aerial', 0.4); await at('intro-2-names', 3.4);
  await on("m.phase === 'between'");
  await at('change-1-card', 0.3); await at('change-2-wipe', 2.62); await at('change-3-after', 2.75);
  await on("m.phase === 'between' && m.sc.sets.length === 1 && m.sc.games[0] + m.sc.games[1] === 0");
  await at('set-1-card', 0.3);
  await on('m.done');
  await at('end-1-arms', 0.6);
  await page.evaluate(() => { window.__tennis.stage.cer.t = 2.4; });   // the stage keeps its own ceremony clock
  await at('end-2-cup', 2.6);
  await page.evaluate(() => { const q = window.__tennis.scenes().find((x) => x.block); if (q) q.t = q.dur; });
  await page.waitForTimeout(1500);
  await page.evaluate(() => { window.__tennis.director.fresh = true; });   // finish the camera's glide
  await page.waitForTimeout(1500);
  { const file = path.join(OUT, `${SHAPE}-end-3-card.png`); await page.screenshot({ path: file, timeout: 120000 }); frames.push(['end-3-card', file]); }
  await ctx.close();
  const cols = SHAPE === 'portrait' ? 5 : 3, cell = SHAPE === 'portrait' ? 300 : 520;
  const sheet = await (await browser.newContext({ viewport: { width: cols * cell, height: 400 } })).newPage();
  await sheet.setContent(`<body style="margin:0;background:#111;color:#ddd;font:12px sans-serif;display:grid;grid-template-columns:repeat(${cols},1fr);gap:6px;padding:6px">${frames.map(([n, f]) => `<figure style="margin:0"><img style="width:100%;display:block" src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}"><figcaption>${n}</figcaption></figure>`).join('')}</body>`);
  await sheet.waitForTimeout(500);
  const file = path.join(OUT, `sheet-cut-${SHAPE}.jpg`); await sheet.screenshot({ path: file, fullPage: true, type: 'jpeg', quality: 85 }); console.log(file);
  await browser.close();
})().catch((e) => { console.error('cutshots crashed:', e.message); process.exit(2); });
