// Headless screenshots of the preview page: node tools/shoot.mjs <scriptfile.json>   (a list of {venue, cam, poses, out})
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const jobs = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), url = process.env.URL || 'http://127.0.0.1:5188/preview.html';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('PAGEERROR', e.message)); page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
await page.goto(url + (process.env.QS || '')); await page.waitForFunction(() => window.__ready, null, { timeout: 30000 });
for (const j of jobs) {
  if (j.venue) await page.evaluate(([v, o]) => window.__venue(v, o), [j.venue, j.opts || {}]);
  for (const p of j.poses || []) await page.evaluate(([i, m, o]) => window.__pose(i, m, o), p);
  for (const p of j.at || []) await page.evaluate(([i, x, z, r]) => window.__at(i, x, z, r), p);
  await page.evaluate(([c, l, h]) => window.__cam(c, l, h), [j.cam, j.look, j.hfov || 40]);
  await page.evaluate((n) => window.__render(n), j.now || 1000);
  const buf = await page.locator('#c').screenshot({ type: 'jpeg', quality: 82 }); fs.writeFileSync(j.out, buf); console.log('wrote', j.out);
}
await browser.close();
