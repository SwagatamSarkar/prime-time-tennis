// Phone pass: an emulated touch phone (hasTouch, isMobile, 3x pixels) at 844x390, 932x430, 667x375 (landscape) and 390x844 (portrait).
// Opens the menu, starts a match (cuts off), and checks that nothing throws, that the menu card and every in-play control is inside the
// screen, that no two in-play controls overlap (bounding boxes), that the near player's head and feet and the far player are on screen and
// not under a HUD box (projected with the live camera), and that a touch on a shot button reaches the game. Writes a screenshot per step.
// It does NOT cover touch feel, real frame rate, memory or a real phone's browser chrome.
// Since slice 1.3 (phone layout) this is a gate: any finding fails the CI phone job.
// Needs the dev server or `npm run build && npx vite preview --port 5199`. Playwright is not a tennis dependency: set PLAYWRIGHT to its folder
// (default: the cricket repo's copy, used read-only).
// Usage: OUT=dir node tools/mobile.cjs   (env PORT, ONLY=landscape|portrait, PLAYWRIGHT, SLOW=ms a tap may wait)
const { chromium } = require(process.env.PLAYWRIGHT || '/Users/swagatamsarkar/Games/Cricket/prime-time-cricket/node_modules/playwright');
const path = require('path'), fs = require('fs');
const cardCoversCourt = require('./lib/cardcheck.cjs');
const BASE = `http://localhost:${process.env.PORT || 5199}/?quality=low&weather=clear&time=day&cuts=off&dt=0.0167&nosplash=1`;
const OUT = process.env.OUT || path.join(__dirname, '..', 'test-output');
const SIZES = [
  { name: 'land-844x390', width: 844, height: 390 }, { name: 'land-932x430', width: 932, height: 430 },
  { name: 'land-667x375', width: 667, height: 375 }, { name: 'portrait-390x844', width: 390, height: 844 },
].filter((s) => !process.env.ONLY || (process.env.ONLY === 'portrait') === s.name.startsWith('portrait'));
const CONTROLS = ['#bug', '#wp', '#hint', '#picker', '#tools', '#stick', '#drill'];   // the ones that stay on screen in play
const SLOW = Number(process.env.SLOW || 8000);
const problems = [];

async function run(browser, sz) {
  const ctx = await browser.newContext({ viewport: { width: sz.width, height: sz.height }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148' });
  const page = await ctx.newPage(); page.setDefaultTimeout(SLOW);
  const note = (m) => { problems.push(`${sz.name}: ${m}`); console.log('  PROBLEM', sz.name, m); };
  page.on('pageerror', (e) => note('page error: ' + e.message));
  const shot = (n) => page.screenshot({ path: path.join(OUT, `${sz.name}-${n}.png`) });
  const boxesOf = (ss) => page.evaluate((list) => list.map((s) => { const e = document.querySelector(s); if (!e) return null; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return null; const r = e.getBoundingClientRect(); return r.width ? { s, l: r.left, t: r.top, r: r.right, b: r.bottom } : null; }).filter(Boolean), ss);
  const overlaps = async (label) => {
    const boxes = await boxesOf(CONTROLS);
    for (const a of boxes) if (a.l < -1 || a.t < -1 || a.r > sz.width + 1 || a.b > sz.height + 1) note(`${label}: ${a.s} is outside the screen (${Math.round(a.l)},${Math.round(a.t)} to ${Math.round(a.r)},${Math.round(a.b)})`);
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i], b = boxes[j], w = Math.min(a.r, b.r) - Math.max(a.l, b.l), h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
      if (w > 2 && h > 2) note(`${label}: ${a.s} overlaps ${b.s} by ${Math.round(w)}x${Math.round(h)}`);
    }
    const sub = await page.evaluate(() => [...document.querySelectorAll('#picker button')].map((b) => { const r = b.getBoundingClientRect(); return [b.textContent, r.width, r.height]; }));
    for (const [t, w, h] of sub) if (w < 36 || h < 30) note(`${label}: the ${t} button is small (${Math.round(w)}x${Math.round(h)})`);
    const picker = (await boxesOf(['#picker']))[0];
    if (picker) { const pb = await page.evaluate(() => [...document.querySelectorAll('#picker button')].map((b) => { const r = b.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; })); for (let i = 0; i < pb.length; i++) for (let j = i + 1; j < pb.length; j++) { const a = pb[i], b = pb[j]; if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > 2 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 2) note(`${label}: two shot buttons overlap`); } }
  };
  // the players, projected with the live camera: head and feet on screen and not under a control (the near player, then every other player)
  const playersClear = async (label) => {
    const r = await page.evaluate((ss) => {
      const T = window.__tennis, cam = T.camera, m = T.m; cam.updateMatrixWorld(); const V = cam.matrixWorldInverse.elements, P = cam.projectionMatrix.elements;
      const proj = (x, y, z) => { const vx = V[0] * x + V[4] * y + V[8] * z + V[12], vy = V[1] * x + V[5] * y + V[9] * z + V[13], vz = V[2] * x + V[6] * y + V[10] * z + V[14];
        const cx = P[0] * vx + P[4] * vy + P[8] * vz + P[12], cy = P[1] * vx + P[5] * vy + P[9] * vz + P[13], cw = P[3] * vx + P[7] * vy + P[11] * vz + P[15];
        return cw <= 0 ? null : [(cx / cw * 0.5 + 0.5) * innerWidth, (0.5 - cy / cw * 0.5) * innerHeight]; };
      const pts = {}; m.pl.forEach((p, i) => { pts[`player ${i}${i === m.human ? ' (you)' : ''} head`] = proj(p.x, 1.8, p.z); pts[`player ${i}${i === m.human ? ' (you)' : ''} feet`] = proj(p.x, 0, p.z); });
      pts.ball = m.ball.visible ? proj(m.ball.x, m.ball.y, m.ball.z) : null; if (!m.ball.visible) delete pts.ball;
      const boxes = ss.map((s) => { const e = document.querySelector(s); if (!e) return null; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return null; const q = e.getBoundingClientRect(); return q.width ? { s, l: q.left, t: q.top, r: q.right, b: q.bottom } : null; }).filter(Boolean);
      return { pts, boxes };
    }, CONTROLS);
    for (const [name, p] of Object.entries(r.pts)) {
      if (!p) { note(`${label}: the ${name} is behind the camera`); continue; }
      if (p[0] < 0 || p[1] < 0 || p[0] > sz.width || p[1] > sz.height) note(`${label}: the ${name} is off screen (${Math.round(p[0])},${Math.round(p[1])})`);
      for (const q of r.boxes) if (p[0] > q.l && p[0] < q.r && p[1] > q.t && p[1] < q.b) note(`${label}: the ${name} (${Math.round(p[0])},${Math.round(p[1])}) is under ${q.s}`);
    }
  };

  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await page.waitForFunction(() => window.__tennis, null, { timeout: 120000 });
  const meta = await page.evaluate(() => document.querySelector('meta[name=viewport]').content);
  if (!/viewport-fit=cover/.test(meta)) note(`viewport meta has no viewport-fit=cover: ${meta}`);
  if (!/user-scalable=no|maximum-scale=1/.test(meta)) note(`viewport meta lets the page zoom: ${meta}`);
  const css = await page.evaluate(() => ({ ob: getComputedStyle(document.body).overscrollBehaviorY, canvas: getComputedStyle(document.querySelector('canvas')).touchAction }));
  if (css.ob !== 'none') note(`body overscroll-behavior is ${css.ob}, not none`);
  if (css.canvas !== 'none') note(`canvas touch-action is ${css.canvas}, not none`);
  // the page opens on the menu, over a picture of the venue in its city that does not move
  if ((await page.evaluate(() => window.__tennis.state)) !== 'menu') note('the page did not open on the menu');
  const camAt = () => page.evaluate(() => window.__tennis.camera.position.toArray().map((v) => v.toFixed(3)).join());
  await page.waitForTimeout(1500); const c0 = await camAt(); await page.waitForTimeout(1500);
  if ((await camAt()) !== c0) note('the camera moves behind the menu');
  // every menu screen (slice 3.2): the card fits the width, tap targets are at least 40 px, and a tall screen scrolls by touch
  const screens = [['home', null], ['setup', '#goSetup'], ['settings', '#goSettings'], ['help', '#goHelp']];
  for (const [scr, open] of screens) {
    if (open) { await page.locator(open).tap(); await page.waitForTimeout(500); }
    await shot('menu-' + scr);
    const card = await boxesOf(['#menu .card']);
    for (const a of card) if (a.l < -1 || a.r > sz.width + 1) note(`menu ${scr}: the card is wider than the screen (${Math.round(a.l)} to ${Math.round(a.r)})`);
    const small = await page.evaluate((id) => [...document.querySelectorAll(`#s-${id} button, #s-${id} select`)].filter((e) => e.offsetParent !== null).map((e) => { const r = e.getBoundingClientRect(); return [e.textContent.trim().slice(0, 20) || e.id, r.width, r.height]; }).filter(([, w, h]) => h < 40 || w < 40), scr);
    for (const [t, w, h] of small) note(`menu ${scr}: the "${t}" control is small (${Math.round(w)}x${Math.round(h)})`);
    const wide = await page.evaluate(() => document.getElementById('menu').scrollWidth - document.getElementById('menu').clientWidth);
    if (wide > 2) note(`menu ${scr}: scrolls sideways by ${wide}px`);
    if (scr === 'setup') {
      // step D: venue cards first, the map behind a button
      const v = await page.evaluate(() => { const bar = document.querySelector('#s-setup .bar').getBoundingClientRect(), c = document.querySelector('#venues .vc').getBoundingClientRect(); return { card: c.bottom, bar: bar.top, map: !!document.getElementById('vmap') }; });
      if (v.card > v.bar + 1) note(`setup: the first venue card is behind the Play bar (card ends ${Math.round(v.card)}, bar starts ${Math.round(v.bar)})`);
      if (v.map) note('setup: the map is open before its button is tapped');
      await page.locator('#vmapbtn').tap(); await page.waitForTimeout(300);
      if (await page.locator('#vmap .pin').count() < 1) note('setup: the Map button did not show the map');
      await shot('menu-setup-map'); await page.locator('#vmapbtn').tap(); await page.waitForTimeout(300);
      const room = await page.evaluate(() => { const m = document.getElementById('menu'); return m.scrollHeight - m.clientHeight; });
      if (room > 20) {
        const st = await page.evaluate(() => { const m = document.getElementById('menu'); return { oy: getComputedStyle(m).overflowY, ta: getComputedStyle(m).touchAction }; });
        if (!/auto|scroll/.test(st.oy) || !/auto|pan-y|manipulation/.test(st.ta)) note(`the menu cannot scroll by touch (overflow-y ${st.oy}, touch-action ${st.ta})`);
        // a real drag with raw touch events through CDP (synthesizeScrollGesture did not move the menu on the CI runner's software GL)
        const cdp = await ctx.newCDPSession(page), x = Math.round(sz.width / 2), y0 = Math.round(sz.height * 0.6);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x, y: y0 }] });
        for (let k = 1; k <= 12; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y0 - k * 14 }] }); await page.waitForTimeout(30); }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        const scrolled = await page.waitForFunction(() => document.getElementById('menu').scrollTop > 0, null, { timeout: Math.min(SLOW, 10000) }).then(() => true, () => false);
        if (!scrolled) note('the setup screen does not scroll by touch (a drag of 170 px moved it 0 px)');
        await page.evaluate(() => { document.getElementById('menu').scrollTop = 0; });
      }
    }
    if (open) { await page.locator(`#s-${scr} .back`).tap(); await page.waitForTimeout(300); }
  }
  await page.locator('#goSetup').tap(); await page.waitForTimeout(400);
  await page.locator('#play').first().scrollIntoViewIfNeeded(); await page.locator('#play').tap();
  await page.waitForFunction(() => window.__tennis.state === 'game' && window.__tennis.m, null, { timeout: 120000 });
  await page.waitForTimeout(600); await shot('play-card');
  if (!(await boxesOf(['#names .ncard'])).length) note('no name card before the first serve');
  { const all = await boxesOf(['#names .ncard', ...CONTROLS]), card = all.find((b) => b.s === '#names .ncard'); if (card) { if (card.l < -1 || card.r > sz.width + 1 || card.b > sz.height + 1) note('the name card is outside the screen'); for (const o of all) { if (o === card) continue; if (Math.min(card.r, o.r) - Math.max(card.l, o.l) > 2 && Math.min(card.b, o.b) - Math.max(card.t, o.t) > 2) note(`the name card overlaps ${o.s}`); } } }
  { const feet = await page.evaluate(() => { const T = window.__tennis, cam = T.camera, c = document.querySelector('#names .ncard').getBoundingClientRect(); cam.updateMatrixWorld();
      return T.m.pl.flatMap((p) => [0, 1.8].map((y) => { const v = cam.position.clone().set(p.x, y, p.z).project(cam), x = (v.x * 0.5 + 0.5) * innerWidth, sy = (0.5 - v.y * 0.5) * innerHeight; return x > c.left && x < c.right && sy > c.top && sy < c.bottom; })).some(Boolean); });
    if (feet) note('the name card covers a player'); }
  await page.waitForTimeout(3200); await shot('play-serve'); await overlaps('serve'); await playersClear('serve');
  // the commentary card (slice 3.4): a long caller and analyst line must stay on screen and clear of the score, tools, stick and shot buttons, in both of its
  // phone steps (caller, then analyst), also with a hint up
  const capClear = async (label, steps = ['caller', 'analyst']) => {
    // waits for each step to show (not a fixed time: CI's software GL can stall a frame for seconds), then measures it
    await page.evaluate(() => { const c = document.getElementById('coach'); c.textContent = 'Move to the gold marker: that is where the ball bounces.'; c.className = 'hud show'; window.__tennis.comment({ caller: 'Ferrer hits a heavy drive down the line, and that is a winner past Holloway.', analyst: 'That is winner number twelve for Ferrer, and a first break of the match is close now, which will not please Holloway.' }, 14000); });
    for (const step of steps) {
      const shown = await page.waitForFunction((st) => { const e = document.getElementById('cap'); return e.classList.contains('show') && getComputedStyle(e).opacity === '1' && !!e.querySelector(st === 'caller' ? '.c' : '.a'); }, step, { timeout: 25000 }).then(() => true, () => false);
      const list = [...CONTROLS, '#cap', '#coach', '#lower', '#meter', '#pinfo', '#lcall', '#chp'], bs = await boxesOf(list), cap = bs.find((b) => b.s === '#cap');
      if (!shown || !cap) { note(`${label}: the commentary card ${step} step is not showing`); continue; }
      if (cap.l < -1 || cap.t < -1 || cap.r > sz.width + 1 || cap.b > sz.height + 1) note(`${label}: the commentary card (${step}) is outside the screen`);
      for (const o of bs) { if (o.s === '#cap') continue; const w = Math.min(cap.r, o.r) - Math.max(cap.l, o.l), h = Math.min(cap.b, o.b) - Math.max(cap.t, o.t); if (w > 2 && h > 2) note(`${label}: the commentary card (${step}) overlaps ${o.s} by ${Math.round(w)}x${Math.round(h)}`); }
      const covers = await cardCoversCourt(page); if (covers) note(`${label} (${step}): ${covers}`);
      if (step === 'caller') await shot(`cap-${label}`);
    }
    await page.evaluate(() => { document.getElementById('coach').className = 'hud'; window.__tennis.hideComment(); });
    await page.waitForTimeout(300);
  };
  await capClear('serve');
  // a touch on the first shot button must start the serve toss
  await page.evaluate(() => window.__tennis.until((m) => m.phase === 'ready' && m.sBody === m.human && m.timer > 0.6, 120 * 600));   // play on until the human serves (the sim ignores a serve key for the first half second)
  const before = await page.evaluate(() => window.__tennis.m.phase);
  const btn = await page.locator('#picker button').first().boundingBox();
  if (!btn) note('no shot buttons on screen at the serve'); else { await page.touchscreen.tap(btn.x + btn.width / 2, btn.y + btn.height / 2); await page.waitForTimeout(600); }
  const after = await page.evaluate(() => window.__tennis.m.phase);
  if (btn && after === before && before === 'ready') note(`a tap on the first shot button did not start the toss (phase stayed ${before})`);
  await shot('play-toss'); await overlaps('toss');
  // into a rally: run the sim until the ball is in flight on the human's side
  await page.evaluate(() => window.__tennis.until((m) => m.phase === 'flight' && m.ball.lastHitter === 1 - m.human, 120 * 60));
  await page.waitForTimeout(500); await shot('play-rally'); await overlaps('rally'); await playersClear('rally'); await capClear('rally', ['caller']);
  // a second finger while a thumb rests on the stick (browsers send it no click), and every button at least 44px tall
  {
    const cdp = await ctx.newCDPSession(page);
    const thumb = { x: Math.round(sz.width * 0.2), y: Math.round(sz.height * 0.7), id: 0 };
    const tapWithThumb = async (sel) => {
      const b = await page.locator(sel).boundingBox(); if (!b) { note(`two thumbs: ${sel} is not on screen`); return; }
      const f = { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2), id: 1 };
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [thumb] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [thumb, f] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [f] });   // touchEnd lists the finger that lifts: the thumb stays down
      await page.waitForTimeout(400);
    };
    const thumbUp = () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const short = async (label, sel) => { for (const [t, h] of await page.evaluate((q) => [...document.querySelectorAll(q)].filter((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').map((e) => [e.textContent.trim().slice(0, 20) || e.id, e.getBoundingClientRect().height]).filter(([, h]) => h > 0), sel)) if (h < 43.5) note(`${label}: "${t}" is ${Math.round(h)} px tall (44 at least)`); };
    await short('play', '#tools button, #picker button');
    const cam = await page.evaluate(() => window.__tennis.cfg.camera);
    await tapWithThumb('#bCam'); await thumbUp();
    if (await page.evaluate(() => window.__tennis.cfg.camera) === cam) note('two thumbs: Camera did nothing while the stick was held');
    await page.evaluate(() => { window.__tennis.cfg.camera = 'classic'; }); await page.locator('#bCam').tap(); await page.waitForTimeout(400);   // back to broadcast with one finger
    await tapWithThumb('#bPause'); await thumbUp();
    const open = await page.evaluate(() => getComputedStyle(document.getElementById('pause')).display !== 'none');
    if (!open) note('two thumbs: Menu did nothing while the stick was held');
    else {
      await page.locator('#pHelp').tap(); await page.waitForTimeout(400);
      await short('pause', '#pause button'); await shot('pause');
      const top = await page.evaluate(() => { const p = document.getElementById('pause'); p.scrollTop = 0; return { h: p.querySelector('h1').getBoundingClientRect().top, room: p.scrollHeight - p.clientHeight }; });
      if (top.h < 0) note(`pause: the top is out of reach (the title starts at ${Math.round(top.h)} px with the panel scrolled to the top)`);
      await page.locator('#pHelp').tap(); await page.locator('#resume').tap(); await page.waitForTimeout(400);
    }
  }
  // the floating stick: it starts wherever the thumb lands, the centre follows a thumb that runs past the edge, and it lets go cleanly
  {
    const knob = () => page.evaluate(() => (/translate\(([-\d.]+)px/.exec(document.querySelector('#stick i').style.transform) || [0, 0])[1] * 1);
    const x = Math.round(sz.width * 0.2), y = Math.round(sz.height * 0.6);
    await page.mouse.move(x, y); await page.mouse.down();
    if (await knob() !== 0) note('stick: touching the zone moves the player before the thumb does');
    await page.mouse.move(x + 100, y, { steps: 4 }); if (!(await knob() > 20)) note('stick: a drag right does not push right');
    await page.mouse.move(x + 20, y, { steps: 4 }); if (!(await knob() < -10)) note('stick: turning back after a long drag does not reverse at once');
    await page.mouse.up(); if (await knob() !== 0) note('stick: the knob did not centre on release');
    const zone = (await boxesOf(['#stickzone']))[0], pick = (await boxesOf(['#picker']))[0];
    if (!zone) note('stick: no touch zone in play'); else if (pick && Math.min(zone.r, pick.r) - Math.max(zone.l, pick.l) > 2 && Math.min(zone.b, pick.b) - Math.max(zone.t, pick.t) > 2) note('stick: the touch zone covers shot buttons');
  }
  // the replay (slice 3.3): a tap on Replay opens it; its bar, tag and chart card are on screen and clear of the score and the tools; each
  // button is a real touch target, a tap on Point restarts it in that mode, a tap on Chart shows the card, a tap on Skip is back in the match
  await page.waitForTimeout(800);
  await page.locator('#bRep').tap();
  const inReplay = await page.waitForFunction(() => window.__tennis.state === 'replay', null, { timeout: 5000 }).then(() => true, () => false);
  if (!inReplay) note('a tap on Replay did not open the replay');
  else {
    await page.waitForTimeout(600);
    const RC = ['#rctl', '#rtag', '#tools', '#bug'];
    const rbox = async (label, list) => {
      const bs = (await boxesOf(list)).filter(Boolean);
      for (const a of bs) if (a.l < -1 || a.t < -1 || a.r > sz.width + 1 || a.b > sz.height + 1) note(`${label}: ${a.s} is outside the screen (${Math.round(a.l)},${Math.round(a.t)} to ${Math.round(a.r)},${Math.round(a.b)})`);
      for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const a = bs[i], b = bs[j], w = Math.min(a.r, b.r) - Math.max(a.l, b.l), h = Math.min(a.b, b.b) - Math.max(a.t, b.t); if (w > 2 && h > 2) note(`${label}: ${a.s} overlaps ${b.s} by ${Math.round(w)}x${Math.round(h)}`); }
      return bs;
    };
    await shot('replay-open'); await rbox('replay', RC);
    const small = await page.evaluate(() => [...document.querySelectorAll('#rctl button')].map((b) => { const r = b.getBoundingClientRect(); return [b.textContent, r.width, r.height]; }));
    for (const [t, w, h] of small) if (w < 40 || h < 40) note(`replay: the ${t} button is small (${Math.round(w)}x${Math.round(h)})`);
    // the picker and the stick are hidden while it plays (their space is the replay bar's)
    for (const id of ['#picker', '#stick']) if (await page.evaluate((i) => getComputedStyle(document.querySelector(i)).visibility, id) !== 'hidden') note(`replay: ${id} is still showing`);
    await page.locator('#rctl [data-r="chart"]').tap(); await page.waitForTimeout(500);
    if (await page.evaluate(() => !document.getElementById('rchart').classList.contains('show'))) note('a tap on Chart did not show the chart card');
    await shot('replay-chart'); await rbox('replay chart', [...RC, '#rchart']);
    await page.locator('#rctl [data-r="point"]').tap(); await page.waitForTimeout(500);
    const md = await page.evaluate(() => ({ mode: window.__tennis.rpPrefs.mode, state: window.__tennis.state }));
    if (md.mode !== 'point' || md.state !== 'replay') note(`a tap on Point left the replay at mode ${md.mode}, state ${md.state}`);
    await page.locator('#rctl [data-r="skip"]').tap(); await page.waitForTimeout(500);
    const back = await page.evaluate(() => ({ state: window.__tennis.state, bar: getComputedStyle(document.getElementById('rctl')).display }));
    if (back.state !== 'game' || back.bar !== 'none') note(`a tap on Skip left the state at ${back.state} and the bar ${back.bar}`);
  }
  // the tutorial and practice (slice 4.1): on every lesson the card is on screen, clear of the controls and the players, and its buttons are touch-sized
  await page.evaluate(() => document.getElementById('quit').click()); await page.waitForTimeout(500);
  await page.evaluate(() => { window.__tennis.cfg.camera = 'broadcast'; });   // the two-thumbs check above leaves another camera chosen
  await page.locator('#tutBtn').scrollIntoViewIfNeeded(); await page.locator('#tutBtn').tap();
  await page.waitForFunction(() => window.__tennis.m && window.__tennis.m.drill === 'tutorial', null, { timeout: 120000 });
  const tall = async (label) => { for (const [t, h] of await page.evaluate(() => [...document.querySelectorAll('#drill button')].map((b) => [b.textContent, b.getBoundingClientRect().height]))) if (h < 43.5) note(`${label}: "${t}" is ${Math.round(h)} px tall (44 at least)`); };
  for (let n = 1; n <= 11; n++) {
    const id = await page.evaluate(() => window.__tennis.m.lesson.id), label = `lesson ${n} ${id}`;
    if (id !== 'move') await page.evaluate(() => window.__tennis.until((m) => (m.lesson.kind === 'quiz' || (['feed', 'return', 'net'].includes(m.lesson.kind) ? m.phase === 'flight' && m.tFlight > 0.5 : m.phase === 'ready')), 120 * 30));
    await page.waitForTimeout(500); await shot(`tutorial-${n}-${id}`); await overlaps(label); if (id !== 'score') await playersClear(label); await tall(label);   // nothing is played while the scoring questions are up
    if (n === 2) { await page.locator('#drill [data-d=list]').tap(); await page.waitForTimeout(300); await shot('tutorial-list'); await tall('lesson list'); await page.locator('#drill [data-d=close]').tap(); await page.waitForTimeout(300); }
    await page.locator('#drill [data-d=skip]').tap(); await page.waitForTimeout(300);
  }
  if (!(await page.evaluate(() => window.__tennis.m.finished))) note('skipping every lesson did not finish the tutorial');
  await shot('tutorial-done'); await overlaps('tutorial done'); await tall('tutorial done');
  await page.locator('#drill [data-d=practice]').tap(); await page.waitForTimeout(400);
  await page.evaluate(() => window.__tennis.until((m) => m.phase === 'flight' && m.tFlight > 0.4, 120 * 30));
  await page.waitForTimeout(400); await shot('practice'); await overlaps('practice'); await playersClear('practice'); await tall('practice');
  await page.locator('#drill [data-d=machine]').tap(); await page.waitForTimeout(300);
  await page.locator('#pMachine [data-mk=drill][data-mv=serve]').tap(); await page.waitForTimeout(200); await shot('practice-settings');
  await page.locator('#resume').scrollIntoViewIfNeeded(); await page.locator('#resume').tap(); await page.waitForTimeout(400);
  if (await page.evaluate(() => window.__tennis.m.sBody) !== 0) note('choosing Serves did not give you the serve');
  await overlaps('serve practice');
  await ctx.close();
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const sz of SIZES) { console.log(sz.name); try { await run(browser, sz); } catch (e) { problems.push(`${sz.name}: tool error: ${e.message.split('\n')[0]}`); console.log('  TOOL ERROR', e.message.split('\n')[0]); } }
  await browser.close();
  console.log(problems.length ? `\n${problems.length} problem(s)` : '\nno problems');
  process.exit(problems.length ? 1 : 0);
})();
