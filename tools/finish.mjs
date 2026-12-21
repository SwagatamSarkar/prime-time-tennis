// Fast-forwards a match to its last game with no cutscenes, then lets the real ending play: node tools/finish.mjs <outdir> [venue] [maxSeconds]
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const out = process.argv[2], venue = process.argv[3] || 'newyork', maxS = Number(process.argv[4] || 200);
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('PAGEERROR', e.message, (e.stack || '').split('\n').slice(0, 4).join(' | '))); page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 300)); });
await page.goto(`http://127.0.0.1:5188/?dt=0.2&venue=${venue}&format=quick&weather=${process.env.WX || 'clear'}`); await page.waitForTimeout(1500);
await page.evaluate(() => document.getElementById('watch').click()); await page.waitForTimeout(800);
await page.evaluate(() => { __tennis.skip(); __tennis.cfg.cuts = 'off'; }); await page.waitForTimeout(1200);
console.log(await page.evaluate(() => { __tennis.until((m) => m.phase === 'ready' && Math.max(...m.sc.games) >= 3 && m.sc.points[0] + m.sc.points[1] >= 1); __tennis.cfg.cuts = 'full'; return JSON.stringify(__tennis.m.sc.games); }));
const seen = new Set(); let n = 0; const t0 = Date.now();
while (Date.now() - t0 < maxS * 1000) {
  await page.waitForTimeout(500);
  const s = await page.evaluate(() => ({ st: __tennis.state, ph: __tennis.m.phase, cam: __tennis.director.name, sc: __tennis.scenes().length, bumper: document.getElementById('bumper').className, over: getComputedStyle(document.getElementById('over')).display, g: __tennis.m.sc.games.join('-') }));
  const key = s.st + s.cam + s.bumper.replace(/\s/g, '') + (s.over === 'flex' ? 'OVER' : '');
  if (!seen.has(key) && n < 24) { seen.add(key); n++; const f = `${out}/${String(n).padStart(2, '0')}_${s.st}_${s.cam}.jpg`; fs.writeFileSync(f, await page.screenshot({ type: 'jpeg', quality: 78 })); console.log('shot', f, JSON.stringify(s)); }
  if (s.over === 'flex') { await page.waitForTimeout(800); fs.writeFileSync(`${out}/zz_over.jpg`, await page.screenshot({ type: 'jpeg', quality: 82 })); console.log('over panel shown'); break; }
}
await browser.close();
