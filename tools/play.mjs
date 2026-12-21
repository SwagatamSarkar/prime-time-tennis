// Drives the real game in headless Chrome: node tools/play.mjs <script.json>. Steps: {wait ms} {eval js} {shot file} {key k} {down k} {up k}.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const steps = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), url = process.env.URL || 'http://127.0.0.1:5188/';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('PAGEERROR', e.message)); page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log('CONSOLE', m.type(), m.text().slice(0, 300)); });
await page.goto(url + (process.env.QS || ''));
for (const s of steps) {
  if (s.wait) await page.waitForTimeout(s.wait);
  if (s.eval) { const r = await page.evaluate(s.eval); if (r !== undefined) console.log('EVAL', JSON.stringify(r)); }
  if (s.waitfor) await page.waitForFunction(s.waitfor, null, { timeout: s.timeout || 30000, polling: 20 });
  if (s.shot) { fs.writeFileSync(s.shot, await page.screenshot({ type: 'jpeg', quality: 80 })); console.log('wrote', s.shot); }
  if (s.key) await page.keyboard.press(s.key);
  if (s.down) await page.keyboard.down(s.down);
  if (s.up) await page.keyboard.up(s.up);
}
await browser.close();
