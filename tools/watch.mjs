// Plays a whole AI-vs-AI match in the real game and screenshots each new camera: node tools/watch.mjs <outdir> [venue] [format] [maxSeconds]
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const out = process.argv[2], venue = process.argv[3] || 'melbourne', fmt = process.argv[4] || 'quick', maxS = Number(process.argv[5] || 150);
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('PAGEERROR', e.message, (e.stack||'').split('\n').slice(0,5).join(' | '))); page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 300)); });
await page.goto(`${process.env.URL || 'http://127.0.0.1:5188/'}?nosplash=1&dt=0.2&venue=${venue}&format=${fmt}`); await page.waitForTimeout(1500);
await page.evaluate(() => document.getElementById('watch').click());
const seen = new Set(); let n = 0; const t0 = Date.now(); let lastState = '';
while (Date.now() - t0 < maxS * 1000) {
  await page.waitForTimeout(700);
  const s = await page.evaluate(() => ({ st: __tennis.state, ph: __tennis.m && __tennis.m.phase, cam: __tennis.director.name, sc: __tennis.scenes().length, score: __tennis.m && __tennis.m.sc.games.join('-') + ' ' + __tennis.m.sc.points.join('-'), rep: !!document.querySelector('#rtag.show'), banner: document.getElementById('banner').textContent, over: getComputedStyle(document.getElementById('over')).display }));
  const key = s.cam + (s.rep ? '+rep' : '') + (s.sc ? '+scene' : '');
  if (!seen.has(key) && n < 30) { seen.add(key); n++; const f = `${out}/${String(n).padStart(2, '0')}_${key}.jpg`; fs.writeFileSync(f, await page.screenshot({ type: 'jpeg', quality: 78 })); console.log('shot', f, JSON.stringify(s)); }
  if (s.st !== lastState) { console.log('STATE', s.st, s.score); lastState = s.st; }
  if (s.over === 'flex') { fs.writeFileSync(`${out}/zz_over.jpg`, await page.screenshot({ type: 'jpeg', quality: 80 })); console.log('over panel shown', s.score); break; }
}
await browser.close();
