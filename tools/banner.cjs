// The banner (1280x640): the flyover's view of a venue in its city, a frame from the game with the title drawn over it, in the browser's own font. Writes docs/banner.jpg (the README
// header) and the same bytes to public/og.jpg (the link preview; see ASSET_MANIFEST.md). Needs the dev server (`npm run dev -- --port 5199`) and
// Playwright (PLAYWRIGHT env). Use a real GPU: software GL can lose the context.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'docs', 'banner.jpg');
const W = 1280, H = 640;
(async () => {
  const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: process.env.SOFT ? ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--use-angle=metal', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1760, height: 680 } });
  await p.goto('http://localhost:' + (process.env.PORT || 5199) + '/?nosplash=1&cuts=off&dt=0.0167&quality=standard&sw=off', { timeout: 180000 });
  await p.waitForFunction(() => window.__tennis, null, { timeout: 180000 });
  await p.evaluate(() => window.__tennis.start({ seed: 11, human: -1, venue: 'london', time: 'day', weather: 'clear', you: 'moretti', opp: 'petrovic' }));
  await p.evaluate(() => window.__tennis.lock('free', { pos: [-62, 54, 150], look: [8, 30, -200], hfov: 66 })); await p.waitForTimeout(2500);
  await p.addStyleTag({ content: 'body > *:not(canvas) { visibility: hidden !important } body * :not(canvas) { visibility: hidden !important }' });
  await p.waitForTimeout(500);
  const frame = 'data:image/png;base64,' + (await p.screenshot()).toString('base64');
  const q = await b.newPage({ viewport: { width: W, height: H } });
  await q.setContent(`<style>html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;font-family:system-ui,-apple-system,sans-serif;color:#fff}
  .bg{position:absolute;inset:0;background:url(${frame}) -120px -20px no-repeat}
  .scrim{position:absolute;inset:0;background:linear-gradient(90deg,rgba(3,8,24,0) 34%,rgba(3,8,24,.6) 62%,rgba(3,8,24,.86) 100%)}
  .box{position:absolute;right:56px;top:176px;width:600px;text-align:right;text-shadow:0 4px 22px rgba(0,0,0,.7)}
  .t{font-size:104px;line-height:.95;font-weight:900;font-style:italic;letter-spacing:-2px}
  .rule{height:5px;width:150px;margin:22px 0 20px auto;background:#ffd23f;border-radius:3px}
  .tag{font-size:30px;line-height:1.25;font-weight:600}
  .cr{position:absolute;right:56px;bottom:22px;font-size:15px;color:rgba(255,255,255,.78)}</style>
  <div class="bg"></div><div class="scrim"></div><div class="box"><div class="t">Prime Time</div><div class="t" style="color:#d6e83a">Tennis</div><div class="rule"></div><div class="tag">Tennis in your browser,<br>presented like a TV broadcast.</div></div><div class="cr">© Sego, all rights reserved</div>`);
  await q.waitForTimeout(400); await q.screenshot({ path: OUT, type: 'jpeg', quality: 86 });
  fs.copyFileSync(OUT, path.join(ROOT, 'public', 'og.jpg')); console.log(OUT, fs.statSync(OUT).size); await b.close();
})();
