// Look-test contact sheet: one in-play frame per venue (and per time and weather if listed) as an emulated phone (low tier, 844x390, iPhone
// user agent) or a desktop (DESK=1: 1280x720, standard tier), tiled into one image so a look change is judged on frames, not memory.
// The match is the same every time (watch mode, cuts off, a fixed number of sim seconds), so two sheets can be compared. Read-only: it
// changes no game file. Judge a change on this sheet, and with QS="&post=0" too (a harsh grade can look like a bad model).
// Needs the dev server (`npm run dev -- --port 5199`) or `npm run build && npx vite preview --port 5199`, and Playwright (PLAYWRIGHT, default the
// cricket repo's copy, read-only). Software GL is slow: allow a few minutes.
// Usage: OUT=dir node tools/lookshots.cjs   (env PORT, PLAYWRIGHT, VENUES=melbourne,paris, WEATHER=clear,rain, TIME=day,night, DESK=1, QUALITY=high, CAM=broadcast|gameplay, SECS=6, QS="&post=0")
const { chromium } = require(process.env.PLAYWRIGHT || '/Users/swagatamsarkar/Games/Cricket/prime-time-cricket/node_modules/playwright');
const path = require('path'), fs = require('fs');
const OUT = process.env.OUT || path.join(__dirname, '..', 'test-output'), DESK = !!process.env.DESK, PORT = process.env.PORT || 5199;
const VENUES = (process.env.VENUES || 'melbourne,paris,london,newyork').split(','), WEATHERS = (process.env.WEATHER || 'clear').split(','), TIMES = (process.env.TIME || 'day').split(',');
const QUALITY = process.env.QUALITY || (DESK ? 'standard' : 'low'), CAM = process.env.CAM || 'broadcast', SECS = Number(process.env.SECS || 6);
const W = DESK ? 1280 : 844, H = DESK ? 720 : 390;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const frames = [];
  const ctx = await browser.newContext(DESK ? { viewport: { width: W, height: H } } : { viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { console.error('page error:', e.message); process.exitCode = 1; });
  await page.addInitScript(() => localStorage.removeItem('tennis-cfg'));   // saved settings must not change the frame; the URL sets everything
  for (const venue of VENUES) for (const time of TIMES) for (const wx of WEATHERS) {
    // a new page load per frame keeps each one independent (the arena, the haze and the camera all rebuild)
    await page.goto(`http://localhost:${PORT}/?quality=${QUALITY}&venue=${venue}&time=${time}&weather=${wx}&cuts=off&camera=${CAM}&autostart=watch&dt=0.0167${process.env.QS || ''}`, { waitUntil: 'domcontentloaded', timeout: 180000 });
    await page.waitForFunction(() => window.__tennis && window.__tennis.state === 'game' && window.__tennis.m, null, { timeout: 180000 });
    await page.evaluate((s) => window.__tennis.until((m) => m.t > s && m.phase === 'flight', 120 * 120), SECS);   // the same moment of the same match
    await page.waitForTimeout(DESK ? 2500 : 3500);
    const file = path.join(OUT, `${venue}-${time}-${wx}.png`); await page.screenshot({ path: file }); frames.push({ venue, time, wx, file }); console.log(path.basename(file));
  }
  await ctx.close();
  const cols = DESK ? 2 : 3, sheet = await (await browser.newContext({ viewport: { width: cols * 480, height: 400 } })).newPage();
  const html = `<body style="margin:0;background:#111;color:#ddd;font:12px sans-serif;display:grid;grid-template-columns:repeat(${cols},1fr);gap:6px;padding:6px">${frames.map((f) => `<figure style="margin:0"><img style="width:100%;display:block" src="data:image/png;base64,${fs.readFileSync(f.file).toString('base64')}"><figcaption>${f.venue} · ${f.time} · ${f.wx}</figcaption></figure>`).join('')}</body>`;
  await sheet.setContent(html); await sheet.waitForTimeout(500);
  const sheetFile = path.join(OUT, `sheet-${DESK ? 'desk' : 'phone'}.jpg`); await sheet.screenshot({ path: sheetFile, fullPage: true, type: 'jpeg', quality: 85 }); console.log(sheetFile);
  await browser.close();
})().catch((e) => { console.error('lookshots crashed:', e.message); process.exit(2); });
