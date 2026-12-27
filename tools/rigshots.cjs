// Rig sample frames (roadmap F0): the same moments of the same seeded match with today's figure and with `?rig=new`, as pairs on one sheet,
// phone and laptop. Read-only: it changes no game file. Needs a dev or preview server on PORT (5199) and Playwright (PLAYWRIGHT env).
// Usage: OUT=dir node tools/rigshots.cjs   (env PORT, YOU=player id, PLAYWRIGHT, VENUES=melbourne,paris,london, ONLY=close|match, DEVICES=laptop,phone)
const { chromium } = require(process.env.PLAYWRIGHT || '/Users/swagatamsarkar/Games/Cricket/prime-time-cricket/node_modules/playwright');
const path = require('path'), fs = require('fs');
const OUT = process.env.OUT || path.join(__dirname, '..', 'test-output', 'rig'), PORT = process.env.PORT || 5199;
const VENUES = (process.env.VENUES || 'melbourne,paris,london').split(',');
const DEVICES = {
  laptop: { quality: 'standard', ctx: { viewport: { width: 1280, height: 720 } } },
  phone: { quality: 'low', ctx: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148' } },
};
// moments of the near player: what to wait for in the sim
const MOMENTS = {
  serve: (m) => m.phase === 'toss' && m.server === 0,
  ready: (m) => m.phase === 'flight' && m.pl[0].anim.mode === 'ready',
  forehand: (m) => m.pl[0].anim.mode === 'fh' && m.pl[0].anim.p > 0.4,
  backhand: (m) => m.pl[0].anim.mode === 'bh' && m.pl[0].anim.p > 0.3,
  run: (m) => m.pl[0].anim.mode === 'run',
};
// camera around the near player, in its own frame: across (x), height, ahead (toward the net)
const VIEWS = { front: [1.6, 1.5, 5.2], side: [5.4, 1.5, 0.4], back: [-1.6, 1.9, -5.2] };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
  const shots = [];
  for (const dev of (process.env.DEVICES || 'laptop,phone').split(',')) {
    const d = DEVICES[dev], ctx = await browser.newContext(d.ctx), page = await ctx.newPage();
    page.on('pageerror', (e) => { console.error('page error:', e.message); process.exitCode = 1; });
    page.on('console', (c) => { if (c.type() === 'error') { console.error('console:', c.text()); process.exitCode = 1; } });
    await page.addInitScript((you) => { localStorage.removeItem('tennis-cfg'); if (you) localStorage.setItem('tennis-cfg', JSON.stringify({ you })); }, process.env.YOU || '');
    for (const venue of VENUES) for (const rig of ['old', 'new']) {
      await page.goto(`http://localhost:${PORT}/?quality=${d.quality}&venue=${venue}&cuts=off&camera=broadcast&autostart=watch&dt=0.000001${rig === 'new' ? '&rig=new' : ''}`, { waitUntil: 'domcontentloaded', timeout: 180000 });
      await page.waitForFunction(() => window.__tennis && window.__tennis.state === 'game' && window.__tennis.m, null, { timeout: 180000 });
      for (const [moment, when] of Object.entries(MOMENTS)) {
        const ok = await page.evaluate((src) => {
          const T = window.__tennis, f = eval(`(${src})`);
          T.lock(null); T.start({ seed: 11, human: -1 });
          for (let n = 0; n < 120 * 600; n++) { T.step(1); if (n % 2) T.stage.update(T.m, 1 / 60, T.arena); if (f(T.m)) return true; }
          return false;
        }, when.toString());
        if (!ok) { console.log('no moment', moment, venue); continue; }
        const views = process.env.ONLY === 'match' ? ['match'] : process.env.ONLY === 'close' ? Object.keys(VIEWS) : ['match', ...Object.keys(VIEWS)];
        for (const view of views) {
          if (view !== 'match' && venue !== VENUES[0]) continue;   // close views at one venue
          await page.evaluate(([v, off]) => {
            const T = window.__tennis, q = T.m.pl[0], fwd = -q.end;
            document.getElementById('nohud')?.remove();
            if (v !== 'match') { const c = document.createElement('style'); c.id = 'nohud'; c.textContent = 'body > *:not(canvas) { display: none !important; }'; document.head.appendChild(c); }
            if (v === 'match') T.lock(null); else T.lock('free', { pos: [q.x + off[0], off[1], q.z + off[2] * fwd], look: [q.x, 0.95, q.z], hfov: 36 });
          }, [view, VIEWS[view] || null]);
          await page.waitForTimeout(900);
          const file = path.join(OUT, `${dev}-${venue}-${moment}-${view}-${rig}.png`);
          await page.screenshot({ path: file }); shots.push({ dev, venue, moment, view, rig, file });
        }
      }
      console.log(dev, venue, rig);
    }
    await ctx.close();
  }
  // one sheet a device and view, today's on the left; close views are cut to the middle of the frame, where the player is
  const sheet = await (await browser.newContext({ viewport: { width: 1286, height: 400 } })).newPage();
  for (const dev of new Set(shots.map((s) => s.dev))) for (const view of new Set(shots.map((s) => s.view))) {
    const order = (s) => `${VENUES.indexOf(s.venue)}${Object.keys(MOMENTS).indexOf(s.moment)}${s.rig === 'old' ? 0 : 1}`;
    const set = shots.filter((s) => s.dev === dev && s.view === view).sort((a, b) => order(a).localeCompare(order(b)));
    if (!set.length) continue;
    const cell = (s) => {
      const src = `data:image/png;base64,${fs.readFileSync(s.file).toString('base64')}`, V = DEVICES[dev].ctx.viewport, close = view !== 'match';
      const [cx, cy, cw, ch] = close ? [V.width / 2 - V.height * 0.4, 0, V.height * 0.8, V.height] : [0, 0, V.width, V.height], k = 640 / cw;
      return `<figure style="margin:0;position:relative;width:640px;height:${ch * k}px;overflow:hidden"><img src="${src}" style="position:absolute;width:${V.width * k}px;left:${-cx * k}px;top:${-cy * k}px"><figcaption style="position:absolute;left:6px;top:4px;background:#000c;padding:1px 6px">${s.rig === 'old' ? 'today' : 'sample'} · ${s.venue} · ${s.moment}</figcaption></figure>`;
    };
    await sheet.setContent(`<body style="margin:0;background:#000;color:#fff;font:13px sans-serif;display:grid;grid-template-columns:640px 640px;gap:6px">${set.map(cell).join('')}</body>`);
    await sheet.waitForTimeout(500);
    await sheet.screenshot({ path: path.join(OUT, `sheet-${dev}-${view}.jpg`), fullPage: true, type: 'jpeg', quality: 90 });
  }
  await browser.close();
})().catch((e) => { console.error('rigshots crashed:', e.message); process.exit(2); });
