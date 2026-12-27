// Smoke run: the page loads, the menu opens, a match starts, a serve is struck, a few points play out, both cameras draw, a replay opens,
// a lost WebGL context does not throw, and no page error or console error shows up on the way. Exit code 1 on any problem.
// Needs the dev server (`npm run dev -- --port 5199`) or `npm run build && npx vite preview --port 5199`. Playwright is not a tennis dependency:
// set PLAYWRIGHT to its folder (default: the cricket repo's copy, used read-only). Software GL is slow, so the waits are generous (env SLOW=ms).
// Usage: OUT=dir node tools/smoke.cjs   (screenshots go to test-output/, git-ignored; env PORT, PLAYWRIGHT, SLOW)
const { chromium } = require(process.env.PLAYWRIGHT || '/Users/swagatamsarkar/Games/Cricket/prime-time-cricket/node_modules/playwright');
const path = require('path'), fs = require('fs');
const cardCoversCourt = require('./lib/cardcheck.cjs');
const SLOW = Number(process.env.SLOW || 60000);
const BASE = `http://localhost:${process.env.PORT || 5199}/?quality=low&time=day&weather=clear&cuts=off&dt=0.0167&nosplash=1`;
const OUT = process.env.OUT || path.join(__dirname, '..', 'test-output');
const problems = [];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const context = await browser.newContext({ viewport: { width: 960, height: 540 } });
  await context.addInitScript(() => { try { localStorage.setItem('tennis-tutorial', '{"done":true}'); } catch { /* no storage */ } });   // a returning player: Quick match is first
  const page = await context.newPage();
  page.setDefaultTimeout(SLOW);
  const bad = (m) => { problems.push(m); console.log('  PROBLEM', m); };
  const step = (m) => console.log('•', m);
  page.on('pageerror', (e) => bad('page error: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') bad('console error: ' + m.text()); });
  const shot = (n) => page.screenshot({ path: path.join(OUT, `smoke-${n}.png`) });
  const state = () => page.evaluate(() => window.__tennis.state);
  const frames = (n = 5) => page.evaluate((k) => new Promise((r) => { let i = 0; const f = () => (++i >= k ? r(i) : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
  const shots = () => page.evaluate(() => { const m = window.__tennis.m; return m ? m.stats[0].shots + m.stats[1].shots + m.stats[0].firstTotal + m.stats[1].firstTotal : -1; });

  step('splash');
  await page.goto(BASE.replace('&nosplash=1', ''), { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#splash', { timeout: SLOW * 2 });
  await page.keyboard.press('Space'); await page.waitForTimeout(500);
  if (await page.locator('#splash').count()) bad('a key did not close the title screen');
  if ((await state()) !== 'menu') bad('the title screen did not lead to the menu, state is ' + await state());

  step('menu');
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__tennis, null, { timeout: SLOW * 2 });
  await page.waitForTimeout(1500);
  if ((await state()) !== 'menu') bad('the page did not open on the menu, state is ' + await state());
  if (!(await page.locator('#qm').isVisible())) bad('the menu did not open (no Quick match tile)');
  // the screens (slice 3.2): the keyboard moves focus, Enter opens a screen, Escape goes back; each of the three screens shows its content
  const screenOf = () => page.evaluate(() => document.getElementById('menu').dataset.screen);
  if (!(await page.evaluate(() => document.activeElement && document.activeElement.closest('#menu')))) bad('nothing in the menu has focus on open');
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  if ((await screenOf()) !== 'setup') bad('arrow down then Enter did not open the setup screen, it is ' + await screenOf());
  if ((await page.locator('#venues .vc').count()) !== 20) bad('setup does not show twenty venue cards');
  if ((await page.locator('#vmap .pin').count()) < 20) bad('the venue map does not show a pin for each venue');
  await page.click('[data-k=vfilter][data-v=indoor]'); if ((await page.locator('#venues .vc:not([hidden])').count()) > 3) bad('the Indoor chip does not filter the venue cards'); await page.click('[data-k=vfilter][data-v=all]');
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  if ((await screenOf()) !== 'home') bad('Escape did not go back to home');
  for (const [id, scr, probe] of [['goSettings', 'settings', '#settingsBody .seg'], ['goHelp', 'help', '#helpBody h3']]) {
    await page.locator('#' + id).click(); await page.waitForTimeout(200);
    if ((await screenOf()) !== scr || !(await page.locator(probe).first().isVisible())) bad(`the ${scr} screen did not open or is empty`);
    await page.locator('#s-' + scr + ' .back').click(); await page.waitForTimeout(150);
  }

  step('a match');
  await page.locator('#goSetup').click(); await page.waitForTimeout(200);
  await page.locator('#play').click();
  try { await page.waitForFunction(() => window.__tennis.state === 'game' && window.__tennis.m, null, { timeout: SLOW }); } catch { bad('no match started, state is ' + await state()); }
  await page.waitForTimeout(2000); await shot('match');

  await page.evaluate(() => { window.__buzz = []; Object.defineProperty(navigator, 'vibrate', { configurable: true, value: (p) => { window.__buzz.push(p); return true; } }); });

  step('a serve');
  // The AI may serve first: then a press is a return, which can whiff for every try (the failure seen on main after PR #10). Play on until it is the human's serve.
  // the recorded sounds: every file in the pack fetched and decoded, and the crowd loop started (nothing here can listen to them)
  step('sound pack');
  const pack = () => page.evaluate(() => { const s = window.__tennis.sound; return { want: new Set(Object.values(s._pack || {}).flat()).size, got: Object.keys(s._bufs || {}).length, bed: !!s._bed }; });
  try { await page.waitForFunction(() => { const s = window.__tennis.sound; return s._pack && s._bed && Object.keys(s._bufs).length === new Set(Object.values(s._pack).flat()).size; }, null, { timeout: SLOW }); } catch { bad('the sound pack did not load: ' + JSON.stringify(await pack())); }
  await page.evaluate(() => window.__tennis.until((m) => m.phase === 'ready' && m.sBody === m.human && m.timer < 0.3));
  const before = await shots();
  for (let tries = 0; tries < 6 && (await shots()) <= before; tries++) {
    await page.keyboard.press('j'); await page.waitForTimeout(700); await page.keyboard.press('j'); await page.waitForTimeout(2500);
  }
  await shot('after-serve');
  if (!(await page.evaluate(() => window.__buzz.length && window.__buzz.every((p) => p >= 10 && p <= 32)))) bad('no short vibration on contact: ' + await page.evaluate(() => JSON.stringify(window.__buzz)));
  if ((await shots()) <= before) bad(`the serve did not register (state ${await state()}, phase ${await page.evaluate(() => window.__tennis.m && window.__tennis.m.phase)})`);

  step('points play out');
  await page.evaluate(() => window.__tennis.until((m) => m.stats[0].ptsWon + m.stats[1].ptsWon >= 3));
  const pts = await page.evaluate(() => { const m = window.__tennis.m; return m.stats[0].ptsWon + m.stats[1].ptsWon; });
  if (pts < 3) bad(`only ${pts} points were played`);
  await frames(8); await shot('points');

  step('the commentary card stays off the court');
  for (const [width, height] of [[1280, 720], [1024, 768], [960, 540]]) {
    await page.setViewportSize({ width, height }); await frames(8);
    await page.evaluate(() => window.__tennis.comment({ caller: 'Ferrer hits a heavy drive down the line, and that is a winner past Holloway.', analyst: 'That is winner number twelve for Ferrer, and a first break of the match is close now, which will not please Holloway.' }, 60000));
    await page.waitForTimeout(600); await frames(8);
    const covers = await cardCoversCourt(page); if (covers) bad(`${width}x${height}: ${covers}`);
    await shot(`card-${width}x${height}`);
    await page.evaluate(() => window.__tennis.hideComment());
    // the Easy coach hint with a long line, placed by the game's own code
    const hid = await cardCoversCourt(page, 'coach', 'the coach hint', 'Move to the gold marker: that is where the ball bounces.'); if (hid) bad(`${width}x${height}: ${hid}`);
    const both = await page.evaluate(() => { window.__tennis.showCoach('x'); const v = getComputedStyle(document.getElementById('hint')).visibility; document.getElementById('coach').className = 'hud'; return v !== 'hidden'; });
    if (both) bad(`${width}x${height}: the key instructions print over the coach hint`);
  }

  step('both cameras');
  for (const cam of ['broadcast', 'gameplay', 'classic']) {
    await page.evaluate((c) => { if (window.__tennis.cfg.camera !== c) document.getElementById('bCam').click(); }, cam);
    await page.waitForTimeout(800); await frames(8); await shot('cam-' + cam);
    const got = await page.evaluate(() => window.__tennis.cfg.camera);
    if (got !== cam) bad(`camera did not switch to ${cam} (it is ${got})`);
  }

  step('a replay');
  await page.evaluate(() => document.getElementById('bRep').click()); await page.waitForTimeout(1500); await frames(8); await shot('replay');
  await page.evaluate(() => { const b = document.getElementById('bRep'); if (window.__tennis.state === 'replay') b.click(); });
  await page.waitForTimeout(800);

  step('lost WebGL context');
  const lost = await page.evaluate(() => { const c = document.querySelector('canvas'); const gl = c.getContext('webgl2') || c.getContext('webgl'); const e = gl && gl.getExtension('WEBGL_lose_context'); if (!e) return false; window.__loseExt = e; e.loseContext(); return true; });
  if (!lost) bad('could not lose the context (no WEBGL_lose_context)');
  await page.waitForTimeout(1500);
  const alive = await page.evaluate(() => new Promise((r) => { const t = setTimeout(() => r(false), 4000); requestAnimationFrame(() => { clearTimeout(t); r(true); }); }));
  if (!alive) bad('the page stopped running frames after the context was lost');
  await shot('context-lost');
  const restored = await page.evaluate(() => { const e = window.__loseExt; if (e) e.restoreContext(); return !!e; });
  await page.waitForTimeout(2500);
  const gl2 = await page.evaluate(() => { const c = document.querySelector('canvas'); const gl = c.getContext('webgl2') || c.getContext('webgl'); return gl ? !gl.isContextLost() : false; });
  if (!(restored && gl2)) bad('the WebGL context did not come back after restoreContext');
  await frames(8); await shot('context-restored');

  step('the High graphics switch');
  await page.goto(`http://localhost:${process.env.PORT || 5199}/?time=night&weather=clear&cuts=off&nosplash=1`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__tennis && window.__tennis.state === 'menu', null, { timeout: SLOW * 2 });
  await page.locator('#goSettings').click(); await page.click('[data-k=gfx][data-v=low]'); await page.waitForTimeout(500); await page.click('[data-k=gfx][data-v=high]'); await page.waitForTimeout(1500); await frames(8); await shot('high');
  if ((await page.evaluate(() => window.__tennis.tier)) !== 'high') bad('choosing High did not switch the tier');
  await page.click('[data-k=gfx][data-v=standard]'); await page.waitForTimeout(800); await frames(5);
  if ((await page.evaluate(() => window.__tennis.tier)) !== 'standard') bad('choosing Standard did not switch back');

  step('the tutorial and practice');
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__tennis && window.__tennis.state === 'menu', null, { timeout: SLOW * 2 });
  await page.locator('#tutBtn').click();
  const lesson = () => page.evaluate(() => window.__tennis.m && window.__tennis.m.lesson && window.__tennis.m.lesson.id);
  if ((await lesson()) !== 'move') bad('the Tutorial tile did not open the first lesson, it is ' + await lesson());
  await shot('tutorial');
  await page.locator('#drill [data-d=skip]').click();
  await page.evaluate(() => window.__tennis.until((m) => m.phase === 'flight' && m.pl[0].plan && m.tFlight > m.pl[0].plan.t - 0.11, 120 * 30));
  await page.keyboard.press('j');
  try { await page.waitForFunction(() => window.__tennis.m.tally.balls > 1 || window.__tennis.m.count > 0, null, { timeout: SLOW }); } catch { bad('the lesson did not go on after a swing'); }
  await page.locator('#drill [data-d=quit]').click();
  if ((await state()) !== 'menu') bad('Skip tutorial did not go back to the menu');
  await page.locator('#pracBtn').click();
  await page.evaluate(() => window.__tennis.until((m) => m.tally.balls >= 3, 120 * 30));
  await shot('practice');
  if ((await page.evaluate(() => window.__tennis.m.tally.balls)) < 3) bad('the ball machine did not feed three balls');
  await page.locator('#drill [data-d=exit]').click();
  if ((await state()) !== 'menu') bad('Exit did not leave practice');

  step('offline');
  // the built game only: the dev server has no service worker
  const built = await page.evaluate(() => fetch('./sw.js').then((r) => r.ok && r.headers.get('content-type').includes('javascript')).catch(() => false));
  if (built) {
    try { await page.waitForFunction(() => navigator.serviceWorker.controller && caches.keys().then((k) => k.some((n) => n.startsWith('tennis-'))), null, { timeout: SLOW }); } catch { bad('the service worker did not take over'); }
    await context.setOffline(true);
    try {
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.__tennis && window.__tennis.state === 'menu', null, { timeout: SLOW * 2 });
      await page.locator('#qm').click();
      await page.waitForFunction(() => window.__tennis.state === 'game', null, { timeout: SLOW });
    } catch (e) { bad('with no connection the game did not load and start: ' + e.message.split('\n')[0]); }
    await shot('offline');
    await context.setOffline(false);
  } else console.log('  (no sw.js here: offline not checked)');

  step('career, challenges and records');
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__tennis && window.__tennis.state === 'menu', null, { timeout: SLOW * 2 });
  await page.locator('#tourBtn').click(); await page.locator('#tStart').click();
  if ((await page.locator('#tour .slam').count()) !== 8) bad('a full season does not show eight tournaments');
  await shot('career');
  await page.locator('#tBack').click();
  await page.locator('#slamBtn').click(); await page.locator('#tStart').click();
  if ((await page.locator('#tour .slam').count()) !== 4) bad('the Grand Slam tour does not show four slams');
  await page.locator('#tBack').click(); await page.locator('#tourBtn').click();
  if ((await page.locator('#tour .slam').count()) !== 8) bad('starting the Grand Slam tour lost the career season');
  await page.locator('#tBack').click();
  await page.locator('#goChallenges').click();
  if ((await page.locator('[data-challenge]').count()) !== 6) bad('the challenges screen does not show six');
  await page.locator('[data-challenge=comeback]').click();
  await page.waitForFunction(() => window.__tennis.state === 'game', null, { timeout: SLOW });
  if ((await page.evaluate(() => window.__tennis.m.sc.games.join('-'))) !== '0-3') bad('the comeback challenge did not start at 0-3');
  await page.evaluate(() => { document.getElementById('bPause').click(); document.getElementById('quit').click(); });
  await page.locator('#goRecords').click();
  await page.locator('#codeText').fill('TENNIS1.broken'); await page.locator('#codeLoad').click();
  if (!(await page.locator('#codeNote').textContent()).includes('incomplete')) bad('a broken save code was not turned away');
  await shot('records');

  step('a match started at once from the menu');
  // the menu builds its still court a moment after it opens; a match started before that must keep its players
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__tennis, null, { timeout: SLOW * 2 });
  await page.evaluate(() => { document.getElementById('goHelp').click(); });
  await page.evaluate(() => { document.getElementById('qm').click(); document.getElementById('bPause').click(); document.getElementById('quit').click(); document.getElementById('qm').click(); });
  await page.waitForTimeout(800);
  if (!(await page.evaluate(() => window.__tennis.stage.group.visible))) bad('a match started right after the menu opened has no players');

  step('an old venue id');
  await page.goto(BASE + '&venue=halle&nosplash=1', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__tennis, null, { timeout: SLOW * 2 });
  const renamed = await page.evaluate(() => window.__tennis.cfg.venue);
  if (renamed !== 'leipzig') bad('?venue=halle did not open Leipzig, the setting is ' + renamed);

  await browser.close();
  console.log(problems.length ? `\nSMOKE FAILED: ${problems.length} problem(s)` : '\nSmoke run clean.');
  process.exit(problems.length ? 1 : 0);
})().catch((e) => { console.error('smoke crashed:', e.message); process.exit(2); });
