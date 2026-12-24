// Motion strips: watch a match and, on every rendered frame, crop a tight square around whichever figure is in a stroke (serve, forehand,
// backhand, volley, smash), tagged with its mode and swing phase. Each stroke becomes one strip of up to 10 frames in time order, so a move
// is judged as it plays in the game (real camera, real ball, real neighbours), not from key poses. Read-only: it changes no game file.
// ?dt makes every frame advance a fixed slice of sim time, so a slow software renderer still plays at game speed; spacing between frames
// is whatever the renderer managed, and the strip labels carry the real swing phase p. SOFTWARE GL SAYS NOTHING ABOUT FRAME RATE.
// Needs the dev server (`npm run dev -- --port 5199`) and Playwright (PLAYWRIGHT, default the cricket repo's copy, read-only).
// Usage: OUT=dir node tools/motionshots.cjs  (env PORT, PLAYWRIGHT, CAM=gameplay|broadcast|classic, DESK=1 for 1280x720 (standard tier),
//        else an emulated phone 844x390 (low tier), VENUE=melbourne, FRAMES=400 frames to watch, DT=0.012, MODES=serve,stroke,volley,smash, QS="&post=0")
const { chromium } = require(process.env.PLAYWRIGHT || '/Users/swagatamsarkar/Games/Cricket/prime-time-cricket/node_modules/playwright');
const path = require('path'), fs = require('fs');
const OUT = process.env.OUT || path.join(__dirname, '..', 'test-output', 'motion'), DESK = !!process.env.DESK, PORT = process.env.PORT || 5199;
const CAM = process.env.CAM || 'gameplay', VENUE = process.env.VENUE || 'melbourne', FRAMES = Number(process.env.FRAMES || 400), DT = process.env.DT || '0.012';
const MODES = new Set((process.env.MODES || 'serve,stroke,volley,smash').split(','));
const W = DESK ? 1280 : 844, H = DESK ? 720 : 390;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext(DESK ? { viewport: { width: W, height: H } } : { viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { console.error('page error:', e.message); process.exitCode = 1; });
  await page.addInitScript(() => localStorage.removeItem('tennis-cfg'));
  await page.goto(`http://localhost:${PORT}/?quality=${DESK ? 'standard' : 'low'}&venue=${VENUE}&cuts=off&camera=${CAM}&autostart=watch&dt=${DT}${process.env.QS || ''}`, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await page.waitForFunction(() => window.__tennis && window.__tennis.state === 'game' && window.__tennis.m, null, { timeout: 180000 });
  const segs = []; let cur = null;
  for (let n = 0; n < FRAMES; n++) {
    const info = await page.evaluate((modes) => {
      const T = window.__tennis, m = T.m, st = T.stage, cam = T.camera; if (!m || !st) return null;
      for (let i = 0; i < st.players.length; i++) {
        const f = st.players[i], p = m.pl[i]; if (!p || !modes.includes(f.lastMode)) continue;
        const proj = (y) => { const v = f.root.position.clone(); v.y = y; v.project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; };
        const a = proj(0), b = proj(2 * (f.baseScale || 1));
        return { i, mode: f.lastMode, side: p.anim.side || '', kind: p.anim.kind || '', p: +(p.anim.p || 0).toFixed(2), t: +m.t.toFixed(2), cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2, h: Math.abs(a[1] - b[1]) };
      }
      return null;
    }, [...MODES]);
    if (!info) { cur = null; await page.waitForTimeout(30); continue; }
    if (!cur || cur.i !== info.i || cur.mode !== info.mode || info.t - cur.last > 1.5 || info.p + 0.15 < cur.lastP) { cur = { i: info.i, mode: info.mode, side: info.side, kind: info.kind, size: Math.round(Math.max(150, Math.min(Math.min(W, H) - 4, info.h * 1.45))), frames: [], last: info.t, lastP: info.p }; segs.push(cur); }
    cur.last = info.t; cur.lastP = info.p; cur.side = info.side || cur.side; cur.kind = info.kind || cur.kind;
    const s = cur.size, x = Math.max(0, Math.min(W - s, Math.round(info.cx - s / 2))), y = Math.max(0, Math.min(H - s, Math.round(info.cy - s / 2)));
    cur.frames.push({ p: info.p, t: info.t, buf: await page.screenshot({ clip: { x, y, width: s, height: s }, type: 'jpeg', quality: 88 }) });
  }
  await ctx.close();
  const good = segs.filter((s) => s.frames.length >= 5);
  console.log(`${segs.length} strokes seen, ${good.length} with 5 or more frames:`, good.map((s) => `${s.mode}${s.side ? '/' + s.side : ''}${s.kind ? '/' + s.kind : ''} (${s.frames.length})`).join(', '));
  const pick = (fr) => { if (fr.length <= 10) return fr; const o = []; for (let k = 0; k < 10; k++) o.push(fr[Math.round(k * (fr.length - 1) / 9)]); return o; };
  const rows = good.map((s) => `<div style="margin:4px 0;color:#ddd">${s.mode} ${s.side} ${s.kind} · player ${s.i} · ${s.frames.length} frames</div><div style="display:flex;gap:2px">${pick(s.frames).map((f) => `<figure style="margin:0"><img width="${Math.round(1480 / 10)}" style="display:block" src="data:image/jpeg;base64,${f.buf.toString('base64')}"><figcaption style="font:10px sans-serif;color:#aaa">p ${f.p} · t ${f.t}</figcaption></figure>`).join('')}</div>`);
  const per = 4;
  for (let k = 0; k * per < rows.length; k++) {
    const sheet = await (await browser.newContext({ viewport: { width: 1500, height: 300 } })).newPage();
    await sheet.setContent(`<body style="margin:6px;background:#111;font:12px sans-serif">${rows.slice(k * per, k * per + per).join('')}</body>`); await sheet.waitForTimeout(400);
    const file = path.join(OUT, `strips-${CAM}-${DESK ? 'desk' : 'phone'}-${k + 1}.jpg`); await sheet.screenshot({ path: file, fullPage: true, type: 'jpeg', quality: 88 }); console.log(file);
  }
  await browser.close();
})().catch((e) => { console.error('motionshots crashed:', e.message); process.exit(2); });
