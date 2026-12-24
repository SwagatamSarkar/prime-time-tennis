// Replay look test (slice 3.3): plays a watch-mode match to a point with a real rally, opens the replay, and takes frames of it: the side
// view with the trace growing, the high view, the overhead view with the bounce marks and the rally chart, the whole-point mode and the
// quarter-speed mode, and (with REDUCE=1) the reduced-motion version. Also checks the replay ends by itself and the world is put back.
// Needs the dev server (npm run dev -- --port 5199) and Playwright (PLAYWRIGHT, default the cricket repo's copy, read-only).
// Usage: OUT=dir node tools/replayshots.cjs   (env PORT, PLAYWRIGHT, DESK=1 for 1280x720, PHONE=portrait|land, REDUCE=1, VENUE=london)
const { chromium } = require(process.env.PLAYWRIGHT || '/Users/swagatamsarkar/Games/Cricket/prime-time-cricket/node_modules/playwright');
const path = require('path'), fs = require('fs');
const OUT = process.env.OUT || path.join(__dirname, '..', 'test-output'), PORT = process.env.PORT || 5199;
const DESK = !!process.env.DESK, PORTRAIT = process.env.PHONE === 'portrait';
const SZ = DESK ? { width: 1280, height: 720 } : PORTRAIT ? { width: 390, height: 844 } : { width: 844, height: 390 };
const tag = (DESK ? 'desk' : PORTRAIT ? 'portrait' : 'land') + (process.env.REDUCE ? '-calm' : '');
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext(DESK ? { viewport: SZ } : { viewport: SZ, deviceScaleFactor: 2, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148' });
  const page = await ctx.newPage(); const bad = [];
  page.on('pageerror', (e) => { bad.push(e.message); console.error('page error:', e.message); });
  page.on('console', (m) => { if (m.type() === 'warning' && /tennis:/.test(m.text())) { bad.push(m.text()); console.error(m.text()); } });
  await page.addInitScript(() => localStorage.removeItem('tennis-cfg'));
  await page.goto(`http://localhost:${PORT}/?quality=${DESK ? 'standard' : 'low'}&venue=${process.env.VENUE || 'london'}&time=day&weather=clear&cuts=off&camera=broadcast&autostart=watch&dt=0.0167${process.env.REDUCE ? '&reduce=1' : ''}`);
  await page.waitForFunction(() => window.__tennis && window.__tennis.state === 'game' && window.__tennis.m, null, { timeout: 180000 });
  const shot = (n) => page.screenshot({ path: path.join(OUT, `replay-${tag}-${n}.png`) });
  // a point of at least 5 shots, then let the result settle
  // played in the render loop (not stepped), so the recorder has frames to replay
  await page.waitForFunction(() => { const m = window.__tennis.m; return m && m.phase === 'result' && m.result && m.result.shots >= 5; }, null, { timeout: 600000, polling: 200 });
  console.log('point:', await page.evaluate(() => { const r = window.__tennis.m.result; return `${r.reason} ${r.shots} shots`; }));
  const open = async () => { const ok = await page.evaluate(() => window.__tennis.replay()); if (!ok) { bad.push('replay did not open'); console.error('PROBLEMS: replay did not open'); return false; } return true; };
  const until = (fn, arg, ms = 90000) => page.waitForFunction(fn, arg, { timeout: ms, polling: 100 });
  if (!(await open())) { process.exit(1); }
  console.log('state', await page.evaluate(() => window.__tennis.state));
  await until(() => { const r = window.__tennis.rp; return r && r.t > r.hitAt - 0.4; }); await shot('1-side-trace');
  await until(() => { const r = window.__tennis.rp; return r && r.shot === 'replayHigh'; }).catch(() => bad.push('never reached the high view')); await shot('2-high');
  await until(() => { const r = window.__tennis.rp; return r && r.shot === 'replayTop'; }).catch(() => bad.push('never reached the overhead view')); await page.waitForTimeout(700); await shot('3-top-chart');
  await until(() => window.__tennis.state === 'game', null, 60000).catch(() => bad.push('the replay never ended by itself'));
  console.log('ended; the ball group back:', await page.evaluate(() => !window.__tennis.scene.getObjectByName('replayfx').visible));
  // whole point, quarter speed, via the buttons
  await page.evaluate(() => window.__tennis.replay()); await page.waitForTimeout(500);
  await page.click('#rctl [data-r="point"]'); await page.click('#rctl [data-r="quarter"]'); await page.waitForTimeout(1500); await shot('4-point-quarter');
  console.log('prefs', JSON.stringify(await page.evaluate(() => window.__tennis.rpPrefs)), 'pressed', await page.evaluate(() => [...document.querySelectorAll('#rctl [aria-pressed=true]')].map((b) => b.textContent)));
  await page.click('#rctl [data-r="skip"]'); await page.waitForTimeout(300);
  console.log('after skip:', await page.evaluate(() => window.__tennis.state));
  await browser.close();
  if (bad.length) { console.error('PROBLEMS:\n ' + bad.join('\n ')); process.exit(1); }
})();
