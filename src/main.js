// Prime Time Tennis: the browser side. The rules and the physics are in game.js and its neighbours (pure and tested); this file reads the keys,
// runs the TV broadcast (cameras, graphics, cutscenes, replays), the crowd and the sound, and calls the engine for the things any game needs
// (seeds, share links, screens, sound, the crowd model, replays, hit-stop, quality, the WebGL guard).
import { playIntro } from './intro.js';
import * as THREE from 'three';
import { seedRandom, forkRng, randomSeed } from '@prime-time/engine/core/rng.js';
import { pixelRatioFor, startsLowUa } from '@prime-time/engine/render/quality.js';
import { showSplash } from './splash.js';
import { createPost } from '@prime-time/engine/render/post.js';
import { GRAPHICS, tierFor, canChooseGraphics, backLightFor, sunShadowFor, exposureLift, makeFrameWatch, POST_OPTS } from './graphics.js';
import { showNoWebGL, createGlGuard } from '@prime-time/engine/render/glguard.js';
import { FxClock } from '@prime-time/engine/render/fxclock.js';
import { setBackLight, setCharacterDetail, setSecondaryMotion } from '@prime-time/engine/figure/rig.js';
import { CrowdMood, noiseBase } from '@prime-time/engine/stadium/crowd.js';
import { CrowdActs } from './crowdacts.js';
import { FrameRing, BallRecorder, createReplayTiming, bracket, blend } from '@prime-time/engine/camera/replay.js';
import { collectNodes, frameSize, capture, apply } from '@prime-time/engine/camera/replayrig.js';
import { PointLog, chartOf } from './pointlog.js';
import { createReplayFx } from './replayfx.js';
import { chartSvg, chartLine } from './replaychart.js';
import { LEAD, planOf, advance, shotFor, sideSpan } from './replaymode.js';
import { esc } from '@prime-time/engine/core/esc.js';
import { padKeys, padDiff } from '@prime-time/engine/core/pad.js';
import { touchOnly } from '@prime-time/engine/core/layout.js';
import { Match, TOSS_APEX_T, HOLD_MAX } from './game.js';
import { LEVELS, LEVEL_IDS, DEFAULT_LEVEL, levelOf, levelFromLegacy, levelFromDifficulty, landingPoint } from './level.js';
import { Aids } from './aids.js';
import { HintCoach, HINTS, normalizeHints } from './hints.js';
import { VENUES, ALL_VENUES, SURFACE_FILTERS, matchesFilter, isSlam, venueById, TIMES, WEATHERS, weatherFor, COURT } from './courts.js';
import { PLAYERS, playerById } from './roster.js';
import { playerPickerHtml } from './playercards.js';
import { dressedFor } from './kits.js';
import { flySeconds, sceneryHidden, wantsFlyover } from './flyover.js';
import { newMomentum, addPoint, addGame, runText } from './momentum.js';
import { nextScreen, menuKeyAction, pickNext, venueSceneSvg, backdropWords } from './menuscreens.js';
import { nearSeatsHidden } from './broadcastcam.js';
import { REGIONS, ASPECT, regionOf, mapView, mapSvg, pinAt } from './venuemap.js';
import { FORMATS } from './rules.js';
import * as R from './rules.js';
import { TIME_LABEL, WEATHER_LABEL, lookFor, timeFor, roofShutFor } from './look.js';
import { buildArena } from './view.js';
import { Stage } from './stage.js';
import { Broadcast, teamData } from './broadcast.js';
import { Commentator, normalizeCommentary, callAfter, COMMENTARY_LABEL, COMMENTARY_MODES, COMMENTARY_NOTE } from './commentary.js';
import { Director, chooseShot, humanEnd, serveShot, playShot, CAMERAS, CAMERA_LABEL } from './director.js';
import { SoundFX } from './audio.js';
import { makeSlideWatch } from './footwork.js';
import { reaction as crowdReaction, perform } from './crowdaudio.js';
import { scoreCall, gameCall, setCall, matchCall, lineJudge } from './umpire.js';
import { newTour, nextMatch, recordResult, standings, seasonSummary, bracketView, calendarOf, pointsFor, isSlamId, isSlamTour, TOUR_KEY, SLAM_KEY } from './tour.js';
import { RECORDS_KEY, challengeById, applyStart, cleanRecords, cleanTour, noteMatch, noteTitle, noteSeason, noteChallenge, noteDaily, liveStreak, resultText, saveCode, loadCode } from './career.js';
import { challengesHtml, recordsHtml } from './careerui.js';
import { canChange } from './states.js';
import { stickDown, stickMove } from './touchstick.js';
import { secondFingerTaps } from './tap.js';
import { dailyGame, randomGame, gameFromLink, linkFor, dateKey, shareNote } from './shareplay.js';
import { Drill, STEPS as LESSONS, TUTORIAL_KEY, MACHINE_KEY, normalizeMachine, normalizeProgress, teaches } from './drill.js';
import { createDrillView } from './drillview.js';
import { cardHtml, listHtml, machineHtml, repNote } from './drillui.js';

const BUILD = __BUILD__;
const NO_REVIEW = new URLSearchParams(location.search).get('cuts') === 'off';   // test only: a line-call review resolves at once, so a check never taps into one
const FIXED_DT = Number(new URLSearchParams(location.search).get('dt')) || 0;   // test only: every frame advances this many seconds (a slow software renderer then plays at full game speed)
const $ = (id) => document.getElementById(id);
const hex = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
const canvas = $('c');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { showNoWebGL(); throw new Error('no WebGL'); }
const params = new URLSearchParams(location.search);
const xbox = /Xbox/i.test(navigator.userAgent);   // stays on Low; a phone starts on Standard (pass A)
setSecondaryMotion(!matchMedia('(prefers-reduced-motion: reduce)').matches); // reduced motion stills the springs
const guard = createGlGuard(canvas, { onRestored() { /* the arena is rebuilt on the next match */ } });

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.3, 2400);
const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.4); scene.add(sun); scene.add(sun.target);
// Slice 2.1e (what cricket does that tennis did not): a soft warm rim light from behind the players, seen from the camera (it lifts them off the court and the
// crowd and lights the side that the sun leaves dark), and Khronos neutral tone mapping (kit and skin colours stay true, the bright court rolls off). `?rim=0` and `?tone=0` switch them off.
const rim = new THREE.DirectionalLight(0xfff0d8, 0.55); rim.visible = params.get('rim') !== '0'; scene.add(rim); scene.add(rim.target);
if (params.get('tone') !== '0') renderer.toneMapping = THREE.NeutralToneMapping;
// Slice 2.2: sun shadows from the four players and the ball (not the low tier: it keeps the blobs). `?shadows=0` switches them off, `?shadows=1` forces them on.
let sunShadows = false;   // set with the tier (applyGraphics)
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 27, bottom: -27, near: 10, far: 260 }); sun.shadow.camera.updateProjectionMatrix();
const drillView = createDrillView(scene);   // the tutorial's ring and the ball machine
// Slice 2.2: at dusk the sun is low (long shadows, hardly any light on the court), so the floodlights fill the court from above (`look.flood`).
const replayFx = createReplayFx(scene);   // the trace and the bounce marks of a replay (hidden otherwise)
const flood = new THREE.DirectionalLight(0xfff0d8, 0); flood.position.set(0, 100, 8); scene.add(flood);
const sound = new SoundFX(); sound.loadPack();
const feet = makeSlideWatch();
const bc = new Broadcast($);
const comm = new Commentator();
const director = new Director();
const fx = new FxClock();
const timing = createReplayTiming({ startFlag: 1, impactFlag: 2, leadIn: 0.5, slowRate: 0.5, slowAfterImpact: 0.9 });   // only its start is used now: the pace is in replaymode.js
const plog = new PointLog(), rpPrefs = { mode: 'shot', speed: 'half', chart: true }, CHART_HOLD = 4;
const coach = new HintCoach({ get: () => { try { return JSON.parse(localStorage.getItem('tennis-hints') || '{}'); } catch { return {}; } }, set: (o) => { try { localStorage.setItem('tennis-hints', JSON.stringify(o)); } catch { /* storage may be off */ } } });
const aids = new Aids(scene, document.getElementById('aidc'), document.getElementById('tword'));
const rec = new BallRecorder((size) => new FrameRing(900, size));
let nodes = null, stage = null;

// ------------------------------------------------------------ settings
const DEFAULTS = { you: 'ferrer', opp: 'holloway', venue: 'melbourne', format: 'set', level: DEFAULT_LEVEL, mode: 'singles', partner: '', opp2: '', time: 'auto', weather: 'auto', camera: 'broadcast', gfx: '', speech: 'off', volume: 80, hints: 'on', commentary: 'key', haptics: 'on', intro: 'on', breaks: 'on' };
let cfg = { ...DEFAULTS };
try { Object.assign(cfg, JSON.parse(localStorage.getItem('tennis-cfg') || '{}')); } catch { /* storage may be off */ }
// Difficulty and Assist were two settings until slice 1.4: carry a saved pair over to the one level (the harder reading wins), then forget them
if (!LEVEL_IDS.includes(cfg.level) || 'difficulty' in cfg || 'assist' in cfg) { cfg.level = 'difficulty' in cfg || 'assist' in cfg ? levelFromLegacy(cfg.difficulty, cfg.assist) : DEFAULT_LEVEL; delete cfg.difficulty; delete cfg.assist; }
let level = levelOf(cfg.level);   // the level of the match being played (a shared link can set its own)
const saveCfg = () => { try { localStorage.setItem('tennis-cfg', JSON.stringify(cfg)); } catch { /* storage may be off */ } };
// records and challenges (slice 4.3)
let records = cleanRecords(null), gameLog = [], challengeNote = '';
try { records = cleanRecords(JSON.parse(localStorage.getItem(RECORDS_KEY) || 'null')); } catch { /* storage may be off */ }
const saveRecords = () => { try { localStorage.setItem(RECORDS_KEY, JSON.stringify(records)); } catch { /* storage may be off */ } };
for (const k of Object.keys(DEFAULTS)) { const v = params.get(k); if (v !== null) cfg[k] = k === 'volume' ? Number(v) : v; }
if (params.get('difficulty') && !params.get('level')) cfg.level = levelFromDifficulty(params.get('difficulty')) || cfg.level;   // the old URL option (rookie, pro, champion)
if (!LEVEL_IDS.includes(cfg.level)) cfg.level = DEFAULT_LEVEL;
level = levelOf(cfg.level);
const fixCfg = () => { if (!playerById(cfg.you)) cfg.you = DEFAULTS.you; if (!playerById(cfg.opp) || cfg.opp === cfg.you) cfg.opp = PLAYERS.find((p) => p.draw === playerById(cfg.you).draw && p.id !== cfg.you).id; cfg.venue = venueById(cfg.venue).id; if (!FORMATS[cfg.format]) cfg.format = 'set';
  if (!['singles', 'doubles', 'versus'].includes(cfg.mode)) cfg.mode = 'singles';
  const pool = PLAYERS.filter((p) => p.draw === playerById(cfg.you).draw).map((p) => p.id), taken = [cfg.you, cfg.opp];
  if (!pool.includes(cfg.partner) || taken.includes(cfg.partner)) cfg.partner = pool.find((id) => !taken.includes(id)); taken.push(cfg.partner);
  if (!pool.includes(cfg.opp2) || taken.includes(cfg.opp2)) cfg.opp2 = pool.find((id) => !taken.includes(id));
};
fixCfg();

// ------------------------------------------------------------ graphics (step H): High adds bloom and grade, a finer sun shadow and, in view.js, floodlight glow and a net shadow
const phone = startsLowUa(navigator.userAgent);
let slow = false;   // frames stayed slow on the default tier: one tier down for the rest of the visit
const gfx = () => ({ url: params.get('quality'), chosen: cfg.gfx, phone, xbox, slow });
const watch = makeFrameWatch();
const watching = () => !params.get('quality') && !cfg.gfx && !xbox && !slow;   // a tier the player or the address chose is never changed
let tier = tierFor(gfx()), post = null;
/** Everything that changes with the tier at once; the crowd and court texture follow with the next arena. */
function applyGraphics() {
  tier = tierFor(gfx());
  setCharacterDetail(tier !== 'low');
  renderer.setPixelRatio(pixelRatioFor(tier, window.devicePixelRatio, phone));
  if (tier === 'high' && !post) post = createPost(renderer, scene, camera, POST_OPTS);   // made on first use: Standard and Low never pay for it
  if (post) post.setSize(innerWidth, innerHeight);
  renderer.setSize(innerWidth, innerHeight, false);
  sunShadows = params.get('shadows') ? params.get('shadows') !== '0' : tier !== 'low';
  sun.castShadow = sunShadows;
  const s = sunShadowFor(tier); sun.shadow.mapSize.set(s.w, s.h); sun.shadow.radius = s.radius;
  if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }   // rebuilt at the new size on the next frame
  if (stage) { stage.setTier(tier); stage.setSunShadows(sunShadows); }
}
applyGraphics();
function stepDown() { slow = true; applyGraphics(); }

// ------------------------------------------------------------ state
let state = 'menu', m = null, game = null, arena = null, venue = null, look = null, weather = 'clear', time = 'day';
let sceneryT = 0;   // frames since the arena was built
let acc = 0, last = performance.now(), simT = 0, paused = false, mood = null, acts = new CrowdActs(), waveT = -1, waveDur = 0, thunderAt = 1e9;
const st = { camera: 'broadcast', cutscene: false, lock: false };
let pendingAfter = null, scenes = [], rplay = null, recEnd = -1, flags = 0, simAdvanced = 0, autoReplayAt = -1, previewTimer = 0, lastHitT = -1, rallyN = 0, lastPoint = null, matchRound = 'Final';
const keys = new Set(), stick = { x: 0, y: 0, on: false };
const go = (next) => { if (state !== next && !canChange(state, next)) console.warn('tennis: state change not in the table', state, next); state = next; document.body.classList.toggle('replaying', next === 'replay'); };

// ------------------------------------------------------------ the arena and the light
function applyLook() {
  scene.background = new THREE.Color(look.horizon); scene.fog = new THREE.Fog(look.fog, look.fogNear ?? 200, look.fogFar ?? 900);
  hemi.color.set(look.hemiSky); hemi.groundColor.set(look.hemiGround); hemi.intensity = look.hemi;
  sun.color.set(look.sunColor); sun.intensity = look.sun; sun.position.set(...look.sunDir); sun.target.position.set(0, 0, 0); sun.shadow.intensity = Math.min(1, (look.shadow ?? 0.8) * 1.25); flood.intensity = (look.flood || 0) * (look.roofShut ? 0.6 : 1);
  renderer.toneMappingExposure = (look.exposure ?? 1) * exposureLift(tier, time);
  if (params.get('rim') !== '0') setBackLight(backLightFor(time, venue.indoor));   // on the players only, never the court
  if (post) { post.setFinish(true, false); post.setLook(venue.indoor ? 'day' : time); }   // the split-tone, no depth of field (the engine's is set for a cricket ground)
}
function buildScene(v, aId, bId, seed, wx, tm) {
  if (arena) { scene.remove(arena.group); arena.dispose(); }
  if (stage) { scene.remove(stage.group); }
  venue = v; weather = wx; time = tm;
  sceneryT = 0;
  arena = buildArena(v, { tier, time, weather, aId, bId, homeId: aId, seed, reduced: reduceMotion }); scene.add(arena.group);
  look = arena.look; stage = new Stage(scene, v, tier); stage.setSunShadows(sunShadows); applyLook(); watch.rest();
  acts.clear();
  mood = new CrowdMood(Math.random, { sides: ['a', 'b', 'neutral'], reactions: {
    goodA: { a: 0.8, b: -0.4, neutral: 0.5, hold: 2 }, goodB: { a: -0.4, b: 0.8, neutral: 0.5, hold: 2 },
    bigA: { a: 1, b: -0.7, neutral: 0.9, hold: 4 }, bigB: { a: -0.7, b: 1, neutral: 0.9, hold: 4 },
    tense: { a: 0.3, b: 0.3, neutral: 0.35, hold: 1.4 }, groan: { a: -0.3, b: -0.3, neutral: -0.2, hold: 1.2 } } });
}

// ------------------------------------------------------------ the line-call review (timed steps; the match waits)
function scene_(def) { scenes.push({ t: 0, fired: 0, block: false, ...def }); st.cutscene = scenes.some((s) => s.block); }
function runScenes(raw) {
  for (const s of scenes) { s.t += raw; while (s.fired < s.steps.length && s.t >= s.steps[s.fired].at) s.steps[s.fired++].fn(); if (s.tick) s.tick(s.t); }
  const done = scenes.filter((s) => s.t >= s.dur);
  if (done.length) { scenes = scenes.filter((s) => s.t < s.dur); for (const s of done) if (s.onEnd) s.onEnd(); }
  st.cutscene = scenes.some((s) => s.block);
  document.body.classList.toggle('cutscene', st.cutscene);
  $('picker').style.visibility = st.cutscene ? 'hidden' : 'visible'; $('hint').style.opacity = st.cutscene ? 0 : 1;
}
const nm = (i) => teamData(m, i);
const chip = (p) => `<i style="background:${hex(p.look.kit)}"></i>`;

// ------------------------------------------------------------ the start of a match: a short flyover, then everything on the court view
/** The name card over the first serve: the venue and who is playing. It blocks nothing and goes by itself. */
const CARD_S = 3.2;
let cardT = 0;
function showCard() {
  const a = nm(0), b = nm(1);
  const nameHtml = (p) => { const w = p.name.split(' '), last = w.pop(); return `${w.length ? `<i class="first">${esc(w.join(' '))} </i>` : ''}${esc(last)}`; };
  $('names').innerHTML = `<div class="ncard"><span>${esc(venue.tournament)} · ${esc(venue.city)} · ${esc(matchRound)}</span><div><b>${chip(a)}${nameHtml(a)}</b><em>v</em><b>${chip(b)}${nameHtml(b)}</b></div></div>`;
  $('names').classList.add('show'); cardT = CARD_S;
}
const hideNames = () => { cardT = 0; $('names').classList.remove('show'); };
function startMatch() {
  if (wantsFlyover({ venueId: venue.id, setting: cfg.intro, reduced: reduceMotion, splash: splashT >= 0, cuts: !NO_REVIEW || params.get('intro') === 'on' }) && humanEnd(m) === 1) { startFlyover(); return; }
  openCourt();
}
function openCourt() { director.cut(serveCam()); showCard(); sound.chime(); sound.cheer(0.5); m.begin(); }
// The flyover (src/flyover.js). It is a blocking scene, so the match and its clock wait and nothing in the sim changes. Any key, tap or pad button skips it.
/** Behind the title and the menus: the venue in its city. The title drifts; a menu holds still, so nothing moves behind what you are reading. */
function showCity(still) { if (director.name !== 'city' || director.opts.venueId !== venue.id || director.opts.still !== still) director.cut('city', { venueId: venue.id, still }); }
let flying = null, mom = newMomentum();
const flyEl = $('fly'), shortNames = () => [0, 1].map((i) => nm(i).short);
function startFlyover() {
  const shut = !!arena.look.roofShut, dur = flySeconds(shut);
  $('flyName').innerHTML = `<small>${esc(venue.city)}, ${esc(venue.country)}</small><b>${esc(venue.tournament)}</b><span>${esc(venue.venue)} · ${esc(matchRound)}</span>`;
  sound.chime(); sound.cheer(0.35);
  openOverlay({ dur, cls: '', steps: shut ? [] : [{ at: dur - 1.5, fn: () => flyEl.classList.add('out') }], onEnd: openCourt });
  director.cut('fly', { venueId: venue.id, shut });
}
/** A scene over the whole screen that any key, tap or pad button ends at once. The match waits under it. */
function openOverlay({ dur, cls, steps = [], onEnd }) {
  $('flySkip').textContent = isTouch() ? 'Tap to skip' : 'Press any key to skip';
  flyEl.className = 'show ' + cls; document.body.classList.add('flying');
  flying = { t: 0, fired: 0, block: true, dur, steps, onEnd: () => { flying = null; flyEl.className = ''; document.body.classList.remove('flying'); watch.rest(); if (state === 'game' && m) onEnd(); } };
  scenes.push(flying); st.cutscene = true; document.body.classList.add('cutscene');
}
/** Between sets: the city behind the full scorecard, then back to the court with the ends changed. */
const SET_BREAK_S = 9;
function setBreakScene(done) {
  autoReplayAt = -1; hideNames(); bc.hideBanner(); bc.hideComment(); bc.hideLower(); bc.hideBumper();
  $('flyName').innerHTML = bc.setCard(m, mom, runText(mom, shortNames()), { venue: venue.tournament, round: matchRound });
  openOverlay({ dur: SET_BREAK_S, cls: 'setbreak', onEnd: done });
  director.cut('city', { venueId: venue.id, still: reduceMotion });
}
const skipFlyover = () => { if (flying) flying.t = flying.dur; };   // it ends on the next frame, on the court view
flyEl.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); sound.init(); skipFlyover(); });
addEventListener('keydown', (e) => { if (!flying || e.ctrlKey || e.metaKey || e.altKey || ['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) { sound.init(); skipFlyover(); } }, true);

/** A change of ends: the players swap at once, with a word about it. The end of a set: the set break first (Settings can turn it off). */
function onBreak(e) {
  bc.hideLineCall(); bc.hideServeTag();
  const games = m.sc.sets.length ? m.sc.sets[m.sc.sets.length - 1] : m.sc.games;
  talk('break', e, { games: [...games], setsText: R.setScoreText(m.sc) });
  const back = () => { m.resume(); director.cut(serveCam()); refreshBug(); };
  if (e.kind === 'set' && cfg.breaks !== 'off' && (!NO_REVIEW || params.get('breaks') === 'on') && splashT < 0) { setBreakScene(back); return; }
  back();
  if (e.kind === 'changeover') bc.banner('Change of ends', '', 1600);
}

// ------------------------------------------------------------ the end: one result card
function overScene(winner) {
  const w = nm(winner), l = nm(1 - winner);
  const link = location.origin + location.pathname + linkFor({ seed: game.seed, build: BUILD, you: cfg.you, opp: cfg.opp, venue: venue.id, format: m.sc.f.id, time, weather, difficulty: level.difficulty });
  const final = m.sc.sets.map((x) => `<td class="${x[winner] > x[1 - winner] ? 'w' : ''}">${x[winner]}</td>`).join(''), finalL = m.sc.sets.map((x) => `<td>${x[1 - winner]}</td>`).join('');
  sound.sting('close'); crowd('match', { e: { winner } }); sound.fanfare();
  // nothing left over from the last point sits on top of the result
  autoReplayAt = -1; hideNames(); bc.hideBanner(); bc.hideComment(); bc.hideLineCall(); bc.hideLower(); $('chp').classList.remove('show');
  showOver(w, l, final, finalL, link);
}
function showOver(w, l, final, finalL, link) {
  showOver0(w, l, final, finalL, link);
  if (state !== 'over' || !game) return;
  const row = $('overCard').querySelector('.row');
  if (game.tour) {
    row.innerHTML = '<button class="big" id="tcont" type="button">Continue the season</button><button class="big alt" id="tomenu" type="button">Back to menu</button>';
    $('tcont').onclick = () => { toMenu(); showTour(); }; $('tomenu').onclick = toMenu; $('overNote').textContent = tourNote;
  } else if (game.challenge) {
    row.innerHTML = '<button class="big" id="cagain" type="button">Try again</button><button class="big alt" id="clist" type="button">Challenges</button><button class="big alt" id="tomenu" type="button">Menu</button>';
    $('cagain').onclick = () => startChallenge(game.challenge); $('clist').onclick = () => { toMenu(); goScreen('challenges'); }; $('tomenu').onclick = toMenu; $('overNote').textContent = challengeNote;
  } else if (game.kind === 'daily' && solo()) {
    const text = resultText({ date: game.date, won: m.sc.winner === 0, score: scoreLine(), games: gameLog, you: playerById(game.you).short, opp: playerById(game.opp).short, city: venue.city, level: level.label, tries: records.daily.tries, streak: records.daily.streak, url: location.origin + location.pathname });
    $('again').classList.add('alt'); row.insertAdjacentHTML('afterbegin', '<button class="big" id="copyRes" type="button">Copy result</button>');
    $('copyRes').onclick = async () => { try { await navigator.clipboard.writeText(text); $('overNote').textContent = 'Result copied. Paste it to a friend.'; } catch { $('overNote').style.whiteSpace = 'pre-line'; $('overNote').textContent = text; } };
  }
}
function showOver0(w, l, final, finalL, link) {
  if (state !== 'over') return;
  $('over').style.display = 'flex'; $('over').classList.add('dock'); $('over').scrollTop = 0; document.body.classList.add('result');
  $('overCard').innerHTML = `<span class="fin">FINAL</span><h1>${esc(w.name)}</h1><h2 style="margin:0;color:var(--dim);font-weight:500">${esc(venue.tournament)} · ${esc(venue.city)}</h2>
    <table class="line" style="font-size:22px;border-collapse:collapse"><tr><td style="text-align:left;padding:4px 14px">${esc(w.short)}</td>${final}</tr><tr><td style="text-align:left;padding:4px 14px">${esc(l.short)}</td>${finalL}</tr></table>
    ${bc.statCard(m, 'Match stats')}<div class="note" id="overNote">${esc(TIME_LABEL[time])}, ${esc(WEATHER_LABEL[weather].toLowerCase())} · ${esc(venue.surface)} · seed ${game.seed}</div>
    <div class="row"><button class="big" id="again" type="button">Rematch</button><button class="big alt" id="newg" type="button">New match</button><button class="big alt" id="copy" type="button">Copy match link</button><button class="big alt" id="tomenu" type="button">Menu</button></div>`;
  $('again').onclick = () => startGame({ ...game, seed: randomSeed(), kind: 'random' });
  $('newg').onclick = () => startGame(randomGame(cfgSetup()));
  $('tomenu').onclick = toMenu;
  $('copy').onclick = async () => { try { await navigator.clipboard.writeText(link); $('overNote').textContent = 'Link copied. It opens this exact match: same players, slam, hour and weather, same seed.'; } catch { $('overNote').textContent = link; } };
}
const cfgSetup = () => ({ you: cfg.you, opp: cfg.opp, venue: cfg.venue, format: cfg.format });

// ------------------------------------------------------------ starting a match
async function startGame(setup) {
  sound.init(); sound.setVolume(cfg.volume);
  level = levelOf(levelFromDifficulty(setup.difficulty) || cfg.level); aids.clear(); coach.newMatch(); drillView.hide(); document.body.classList.remove('drill'); $('drill').classList.remove('show');
  clearTimeout(previewTimer);   // a menu preview still pending would hide the players mid-match
  const seed = setup.seed ?? randomSeed(); seedRandom(seed);
  const v = venueById(setup.venue || cfg.venue), you = playerById(setup.you || cfg.you), opp = playerById(setup.opp || cfg.opp);
  const wxRnd = forkRng(seed, 'weather');
  const wx = v.indoor ? 'clear' : WEATHERS.includes(setup.weather) ? setup.weather : cfg.weather !== 'auto' && WEATHERS.includes(cfg.weather) ? cfg.weather : weatherFor(v, wxRnd);
  const tm = TIMES.includes(setup.time) ? setup.time : timeFor(v, cfg.time);
  const fmt = setup.format || cfg.format, mode = setup.mode || 'singles', human = setup.human ?? 0;
  const partner = mode === 'doubles' ? playerById(setup.partner || cfg.partner) : null, opp2 = mode === 'doubles' ? playerById(setup.opp2 || cfg.opp2) : null;
  game = { ...setup, seed, venue: v.id, you: you.id, opp: opp.id, format: fmt, time: tm, weather: wx, human, mode, partner: partner && partner.id, opp2: opp2 && opp2.id };
  m = new Match({ venue: v, players: dressedFor(v, you, opp), partners: partner ? [partner, opp2] : undefined, doubles: mode === 'doubles', format: fmt, difficulty: level.difficulty, assist: level.assist, human, humans: mode === 'versus' ? [0, 1] : undefined });
  const ch = challengeById(setup.challenge); if (ch) applyStart(m.sc, ch.start);
  gameLog = []; challengeNote = ''; mom = newMomentum(); momLev = 0;
  buildScene(v, you.id, opp.id, seed, wx, tm);
  sound.rain(wx === 'rain' ? (roofShutFor(v, wx) ? 0.35 : 1) : 0); thunderAt = wx === 'rain' && tm === 'night' ? 8 + Math.random() * 20 : 1e9;
  stage.group.visible = true; stage.t = 0; stage.dressAll(m); rec.reset(); nodes = collectNodes(stage.roots);
  if (!CAMERAS.includes(cfg.camera)) cfg.camera = 'broadcast'; st.camera = cfg.camera; st.lock = false; scenes = []; rplay = null; paused = false; lastPoint = null; rallyN = 0;
  matchRound = ch ? ch.goal : setup.tour ? setup.tour.roundName : setup.kind === 'daily' ? 'Final' : ['Final', 'Semi-final', 'Quarter-final'][(seed >>> 3) % 3];
  acc = 0; simT = 0; bc.hideServeTag(); bc.hideLineCall(); $('chp').classList.remove('show'); pendingAfter = null; bc.setSpeech(cfg.speech === 'on'); comm.reset(); bc.hideComment(); hideNames();
  $('menu').style.display = 'none'; $('over').style.display = 'none'; $('pause').style.display = 'none'; $('bumper').className = ''; document.body.classList.remove('result');
  go('game'); showHud();
  for (const e of m.drain()) onEvent(e);
  refreshBug(); buildPicker(); renderHint();
  startMatch();
}

// ------------------------------------------------------------ the tutorial and the ball machine (slice 4.1, src/drill.js)
const TUTORIAL_LEVEL = Object.freeze({ ...LEVELS.easy, assist: 'standard' });   // Easy's aids and opponent, but you swing yourself: timing is one of the lessons
let drillNote = '', drillHtml = '', listOpen = false;
const tutorialSeen = () => { try { return !!JSON.parse(localStorage.getItem(TUTORIAL_KEY) || 'null'); } catch { return false; } };
const lessonsPassed = () => { try { return normalizeProgress(JSON.parse(localStorage.getItem(TUTORIAL_KEY) || 'null')); } catch { return []; } };
const markTutorial = (id) => { const passed = lessonsPassed(); try { localStorage.setItem(TUTORIAL_KEY, JSON.stringify({ done: true, passed: id && !passed.includes(id) ? [...passed, id] : passed })); } catch { /* storage may be off */ } };
const loadMachine = () => { try { return normalizeMachine(JSON.parse(localStorage.getItem(MACHINE_KEY) || 'null')); } catch { return normalizeMachine(null); } };
function startDrill(kind, { start, single = false } = {}) {
  // the tutorial picks up at the first lesson not yet passed
  if (kind === 'tutorial' && !start) { const done = lessonsPassed(); start = (LESSONS.find((s) => !done.includes(s.id)) || LESSONS[0]).id; }
  sound.init(); sound.setVolume(cfg.volume); fixCfg();
  clearTimeout(previewTimer);
  const seed = randomSeed(); seedRandom(seed);
  const v = venueById(cfg.venue), wx = 'clear', tm = timeFor(v, cfg.time);
  level = kind === 'tutorial' ? TUTORIAL_LEVEL : levelOf(cfg.level); aids.clear(); drillNote = ''; drillHtml = ''; listOpen = false;
  const [me, coachP] = dressedFor(v, playerById(cfg.you), playerById(cfg.opp));
  m = new Drill({ venue: v, you: me, coach: coachP, kind, start, single, difficulty: level.difficulty, assist: level.assist, machine: loadMachine() });
  game = { seed, drill: kind };
  buildScene(v, cfg.you, cfg.opp, seed, wx, tm); sound.rain(0); thunderAt = 1e9;
  stage.group.visible = true; stage.t = 0; stage.dressAll(m); rec.reset(); nodes = collectNodes(stage.roots);
  st.camera = CAMERAS.includes(cfg.camera) ? cfg.camera : 'broadcast'; st.lock = false; scenes = []; rplay = null; paused = false; autoReplayAt = -1;
  matchRound = 'Practice'; acc = 0; simT = 0; bc.hideServeTag(); bc.hideLineCall(); bc.hideBanner(); bc.hideComment(); hideNames(); $('chp').classList.remove('show');
  $('menu').style.display = 'none'; $('over').style.display = 'none'; $('pause').style.display = 'none'; document.body.classList.remove('result'); document.body.classList.add('drill');
  go('game'); showHud(); director.cut(serveCam()); m.begin();
  for (const e of m.drain()) onEvent(e);
  refreshBug(); buildPicker(); renderDrill(); sound.chime();
}
function renderDrill() {
  const el = $('drill'), on = !!(m && m.drill && state === 'game' && !paused);      // the pause panel is see-through: the card would read through it
  el.classList.toggle('show', on); el.classList.toggle('list', on && listOpen); showTeach(on && !listOpen); if (!on) return;
  const html = listOpen ? listHtml(lessonsPassed()) : cardHtml(m, { touch: document.body.classList.contains('touch'), note: drillNote });
  if (html !== drillHtml) { el.innerHTML = html; drillHtml = html; }        // rewritten only on change, so a button is never swapped under a finger
}
/** Ring the control the lesson is teaching. */
function showTeach(on) {
  const t = on ? teaches(m) : { shots: [], stick: false };
  for (const b of $('picker').querySelectorAll('[data-k]')) b.classList.toggle('teach', t.shots.includes(b.dataset.k));
  $('stick').classList.toggle('teach', t.stick);
}
/** The drill's own events. The rest (hits, bounces, the net) sound and look as they do in a match. */
function onDrillEvent(e) {
  switch (e.type) {
    case 'ready': bc.hideServeTag(); rallyN = 0; if (!st.lock) director.cut(serveCam()); sound.quiet(); buildPicker(); break;
    case 'step': drillNote = ''; bc.hideBanner(); showStick(isTouch() && m.lesson.kind !== 'quiz'); buildPicker(); break;
    case 'answer': drillNote = m.say; if (e.ok) sound.ping(); break;
    case 'progress': sound.ping(); break;
    case 'feed': sound.hit(0.7, e.speed, false); break;
    case 'spot': sound.ping(); break;
    case 'rep': drillNote = m.drill === 'tutorial' ? e.say : repNote(e); if (e.passed) { if (m.drill === 'tutorial') markTutorial(m.lesson.id); sound.chime(); crowd('point', { e: { winner: 0, reason: 'winner', shots: e.shots } }); bc.banner('Well done', 'good', 1200); } break;
    case 'finished': drillNote = ''; markTutorial(); buildPicker(); sound.fanfare(); break;
    default: return false;
  }
  renderDrill(); return true;
}
$('drill').addEventListener('click', (e) => {
  const b = e.target.closest('[data-d]'); if (!b || !m || !m.drill) return; b.blur();
  const act = b.dataset.d;
  if (act === 'skip') { m.nextStep(); for (const ev of m.drain()) onEvent(ev); renderDrill(); }
  else if (act === 'list') { listOpen = true; held.clear(); m.cancelHold?.(m.human); renderDrill(); }
  else if (act === 'close') { listOpen = false; renderDrill(); }
  else if (act === 'go') startDrill('tutorial', { start: b.dataset.step, single: true });
  else if (/^a\d$/.test(act)) answerQuiz(+act[1]);
  else if (act === 'quit') { markTutorial(); toMenu(); }
  else if (act === 'machine') togglePause();
  else if (act === 'play') quick();
  else if (act === 'practice') startDrill('practice');
  else if (act === 'exit') toMenu();
});
function answerQuiz(i) { if (!m || !m.drill || listOpen || paused || m.answer(i) == null) return; for (const ev of m.drain()) onEvent(ev); renderDrill(); }
$('pMachine').addEventListener('click', (e) => {
  const b = e.target.closest('[data-mk]'); if (!b || !m || m.drill !== 'practice') return;
  const next = normalizeMachine({ ...m.machine, [b.dataset.mk]: b.dataset.mv });
  try { localStorage.setItem(MACHINE_KEY, JSON.stringify(next)); } catch { /* storage may be off */ }
  m.setMachine(next); for (const ev of m.drain()) onEvent(ev); drillNote = ''; $('pMachine').innerHTML = machineHtml(next); renderDrill(); buildPicker();
});
/** A short buzz as your racket meets the ball, where the phone can (Android; iPhone Safari has no vibration). */
const canBuzz = () => typeof navigator.vibrate === 'function';
function buzz(e) { if (cfg.haptics !== 'off' && canBuzz() && m && m.isHuman(e.player)) { try { navigator.vibrate(Math.round(10 + 22 * Math.min(1, (e.speed || 20) / 55))); } catch { /* not allowed: ignore */ } } }

// ------------------------------------------------------------ match events -> sound, crowd, graphics
const bugCtx = () => ({ short: venue.short, round: matchRound, mom: m.drill ? null : mom });
// the early/late word after the human's own swing (not when the sim swung for them on Easy, not in two-player or a replay)
function onSwing(e, whiff) {
  if (!m || m.human < 0 || versus() || rplay || e.player !== m.human || e.auto || st.cutscene) return;
  const pl = m.pl[m.human]; aids.showWord(e, camera, { x: pl.x, y: 2.3, z: pl.z }, whiff);
}
let momLev = 0;   // how big the point being played is, read before it is won
function refreshBug() {
  if (m.phase !== 'result') momLev = R.leverage(m.sc);
  bc.bug(m, bugCtx());
  const cells = R.pointCells(m.sc), sets = m.sc.sets, showN = Math.min(m.sc.f.setsToWin * 2 - 1, sets.length + 1);
  const rows = [0, 1].map((i) => { const arr = []; const hi = []; for (let k = 0; k < showN; k++) { const d = sets[k]; arr.push(d ? d[i] : m.sc.games[i]); hi.push(d ? d[i] > d[1 - i] : false); } return { name: nm(i).short.toUpperCase(), serving: m.server === i, sets: arr, hi, points: cells[i] }; });
  arena.board.draw({ rows });
}
/** The crowd (slice 3.5): one place that turns a moment into cheers, groans and the CrowdMood. */
const crowd = (kind, ctx = {}) => { if (!m || !sound) return; perform(crowdReaction(kind, { human: m.human, lev: R.leverage(m.sc), ...ctx }), sound, mood, acts); };
const names2 = () => [0, 1].map((i) => nm(i).short);
const surfaceId = () => venue.surface;

/** Commentary (slice 3.4): the caller and analyst say a line for this event when the mode wants one. Returns true when a card was shown. */
function talk(kind, e, extra = {}, ms = 3800) {
  const mode = normalizeCommentary(cfg.commentary); if (mode === 'off' || !m) return false;
  const line = comm.say(kind, { mode, names: [0, 1].map((i) => nm(i).name), stats: m.stats, e, ...extra });
  if (!line) return false; bc.comment(line, ms); return true;
}

function onEvent(e) {
  if (stage) stage.onEvent(e, m, arena);
  if (e.type === 'hit') buzz(e);
  if (m.drill && onDrillEvent(e)) return;
  switch (e.type) {
    case 'ready':
      bc.hideServeTag(); recEnd = -1; flags = 0; rallyN = 0; refreshBug(); buildPicker(); renderHint();
      sound.setPressure(noiseBase(R.leverage(m.sc)));
      if (!st.cutscene && !st.lock) director.cut(serveCam());
      if (e.flags && e.flags.who !== null && !st.cutscene) { const k = e.flags.matchPoint ? 'matchPoint' : e.flags.setPoint ? 'setPoint' : e.flags.breakPoint ? 'breakPoint' : null; if (k) { bc.banner(k === 'matchPoint' ? 'MATCH POINT' : k === 'setPoint' ? 'SET POINT' : 'BREAK POINT', 'good', 1500); talk('ready', e, { flags: e.flags, server: e.server }); crowd('ready', { flags: e.flags }); sound.chime(); } }
      if (!st.cutscene) { sound.quiet(); if (!bc.commenting() && !cardT) { bc.umpire(scoreCall(m.sc, names2()), 2200); } }
      break;
    case 'toss': hideNames(); nodes = collectNodes(stage.roots); rec.begin(frameSize(nodes)); flags = 1; recEnd = -1; lastHitT = -1; plog.reset(); break;
    case 'serve': bc.serveTag(e.kmh, e.no, e.kind); arena.clocks.speed(e.kmh); sound.hit(e.q ?? 0.8, e.kmh / 3.6, true); if (e.kmh > 200) crowd('bigserve'); lastHitT = rec.t; break;
    case 'hit':
      rallyN++; plog.hit(rec.t + simAdvanced, e); sound.hit(e.q, e.speed, false); onSwing(e, false); if (m && !m.drill && e.player === m.human && !e.auto) coach.onHit(e); lastHitT = rec.t; rec.recording && (flags |= 0);
      if (m.drill) break;
      crowd('rally', { e: { n: rallyN } });
      if (rallyN === 8 || rallyN === 12) talk('rally', { n: rallyN }, {}, 3000);
      break;
    case 'bounce': plog.bounce(rec.t + simAdvanced, e); sound.bounce(surfaceId(), Math.min(1, 0.4 + Math.abs(e.vy || 0) / 18)); break;
    case 'serve-in': break;
    case 'let': bc.banner('LET', '', 1100); sound.net(true); bc.shout(lineJudge('let')); break;
    case 'net': sound.net(false); break;
    case 'cord': sound.net(true); crowd('cord'); break;
    case 'whiff': sound.hit(0.1, 8); onSwing(e, true); break;
    case 'fault': plog.fault(rec.t + simAdvanced, e); onFault(e); break;
    case 'point': addPoint(mom, e.winner, momLev, m.winProb()); plog.finish(rec.t + simAdvanced, e); onPoint(e); break;
    case 'score': refreshBug(); break;
    case 'read': talk('read', e); break;
    case 'game': gameLog.push(e.winner); addGame(mom, e.winner, e.hold); onGame(e); break;
    case 'set': bc.banner(`Set ${nm(e.winner).short}`, 'big', 2200); talk('set', e, {}, 4200); comm.newSet(); crowd('set', { e }); if (!m.done) setTimeout(() => bc.shout(setCall(e.winner, e.sets, names2())), 900); break;
    case 'break': onBreak(e); break;
    case 'challenge': onChallenge(e); break;
    case 'verdict': refreshBug(); break;
    case 'match': onMatch(e); break;
    default: break;
  }
}
const serveCam = () => serveShot(m, st.camera, innerWidth / innerHeight);

function onFault(e) {
  if (!e.double) talk('fault', e, {}, 2600);
  sound.lineCall('fault'); if (!e.double) crowd('fault'); bc.shout(lineJudge('fault'));
  bc.banner(e.double ? 'DOUBLE FAULT' : 'FAULT', 'bad', e.double ? 1900 : 1200); bc.hideServeTag();
  if (e.close !== undefined && e.close < 0.08) showLineCall(e, 'fault');
}
function showLineCall(e, kind) {
  const b = m.ball.lastBounce || { x: e.x, z: e.z }, x = b.x, z = b.z, hW = COURT.halfW, hL = COURT.halfL;
  const dx = Math.abs(x) - hW, dz = Math.abs(z) - hL, side = Math.abs(dx) < Math.abs(dz);
  const signed = side ? Math.sign(x || 1) * dx : Math.sign(z || 1) * dz, mm = (e.close ?? Math.abs(side ? dx : dz)) * 1000;
  bc.lineCall({ kind, line: side ? 'side' : 'base', signed: Math.max(-0.16, Math.min(0.16, signed * (kind === 'in' ? -1 : 1))), along: 0, mm, off: 0 }, venue); sound.ping();
}
function onGame(e) {
  refreshBug();
  const w = nm(e.winner), hold = e.hold;
  if (!talk('game', e, {}, 3200)) { if (e.games[0] + e.games[1] > 0) bc.umpire(gameCall(e.winner, e.games, names2()), 3000); else bc.caption(`Game ${w.short}`, 2400); }
  if (!m.drill && !m.done && m.sc.games[0] + m.sc.games[1] > 0) { $('names').innerHTML = bc.gameCard(m, e, runText(mom, shortNames())); $('names').classList.add('show'); cardT = CARD_S; if (isTouch() && innerHeight > innerWidth) bc.hideComment(); }   // (an upright phone has room for one card)  Not after a set: the set break has its own card. It sits where the name card does, so it covers no player
  if (!st.cutscene && !m.done && m.phase !== 'between') {
    crowd('game', { e });
    if (!hold) bc.banner('BREAK', 'good', 1500);
  }
}
function onMatch(e) { if (rplay) { rplay.after = null; endReplay(); } bc.shout(matchCall(e.winner, names2())); recordMatch(e); go('over'); recEnd = simT + 0.4; bc.hideServeTag(); refreshBug(); overScene(e.winner); }

const REASON = { ace: 'ACE', winner: 'WINNER', double: 'DOUBLE FAULT', out: '', net: '', timeout: '', passed: 'WINNER' };
function onPoint(e) {
  lastPoint = e; refreshBug(); recEnd = simT + 1.5;
  const win = e.winner, human = m.human === win, serverWon = e.server === win;
  const txt = REASON[e.reason] ?? '';
  const big = e.reason === 'ace' || (e.shots >= 13);
  if (txt) bc.banner(txt, e.reason === 'double' ? 'bad' : 'good', 1500);
  else bc.banner(nm(win).short + ' — point', '', 1100);
  talk('point', e, { last: plog.lastHit, top: plog.topKmh, after: callAfter(m.sc, e.winner, [0, 1].map((i) => nm(i).short)) }, 3800);
  if (e.reason === 'out' && e.close !== undefined && e.close < 0.07) showLineCall(e, 'out');
  if (e.reason === 'out') { sound.lineCall('out'); bc.shout(lineJudge('out')); }
  if (e.reason !== 'double') crowd('point', { e });
  void human; void serverWon;
  fx.trigger({ shake: big ? 0.2 : 0.08, shakeDur: 0.2 });
  if ((e.reason === 'ace' || e.reason === 'winner' || e.reason === 'passed' || e.shots >= 12) && (e.shots >= 6 || e.reason === 'ace' && e.kmh > 205)) autoReplayAt = 1.7;
}

// ------------------------------------------------------------ replays
function markReplayFlags(lead = 2.6) {
  const ring = rec.cur; if (!ring || ring.length < 3 || lastHitT < 0) return;
  let hit = -1, start = -1;
  for (let i = 0; i < ring.length; i++) { const t = ring.time(i); if (hit < 0 && t >= lastHitT) hit = i; if (start < 0 && t >= lastHitT - lead) start = i; }
  for (let i = 0; i < ring.length; i++) ring.flags[ring.slot(i)] = 0;
  if (start >= 0) ring.flags[ring.slot(start)] |= 1; if (hit >= 0) ring.flags[ring.slot(hit)] |= 2;
}
function startReplay(lead = null, after = null) {
  if (state !== 'game' || rplay || st.cutscene || !m || m.drill) return false;
  if (rec.recording) { rec.end(); recEnd = -1; }
  const ring = rec.cur; if (!ring || ring.length < 3) return false;
  const review = !!after;   // the line-call review: short, no chooser, no chart
  markReplayFlags(lead ?? (review ? 1.1 : LEAD[rpPrefs.mode])); nodes = collectNodes(stage.roots);
  const saved = new Float32Array(frameSize(nodes)); capture(nodes, saved);
  const t0 = timing.replayStart(ring);
  rplay = { ring, t: t0, t0, tmp: new Float32Array(ring.size), saved, hitAt: null, after, review, plan: planOf(rpPrefs), hold: null, chart: review ? null : chartOf(plog) };
  for (let i = 0; i < ring.length; i++) if (ring.flag(i) & 2) { rplay.hitAt = ring.time(i); break; }
  go('replay'); bc.replayTag(true); sound.sting('open'); director.cut('replaySide'); bc.hideServeTag();
  if (rplay.chart) $('rchart').innerHTML = `<h4>RALLY CHART</h4>${chartSvg(rplay.chart, { flip: humanEnd(m) })}<p><b>${esc(rplay.chart.label || 'Point')}</b>${esc(chartLine(rplay.chart))}</p>`;
  showChart(false); syncCtl(); replayFx.draw(plog, reduceMotion ? Infinity : t0, { from: t0, still: reduceMotion });
  return true;
}
const chartShown = () => $('rchart').classList.contains('show');
function showChart(on) { $('rchart').classList.toggle('show', !!on && !!rplay && !!rplay.chart); syncCtl(); }
function syncCtl() {
  $('rctl').classList.toggle('on', !!rplay && !rplay.review);
  for (const b of $('rctl').querySelectorAll('[data-r]')) {
    const k = b.dataset.r; if (k === 'skip') continue;
    b.setAttribute('aria-pressed', String(k === 'chart' ? chartShown() : k === rpPrefs.mode || k === rpPrefs.speed));
  }
}
function stepReplay(raw) {
  const r = rplay, end = r.ring.time(r.ring.length - 1);
  if (r.hold !== null) { r.hold += raw; if (r.hold > CHART_HOLD) endReplay(); return; }
  r.t = advance(r.plan, r.t, raw, r.hitAt, end);
  const b = bracket(r.ring, r.t); if (b) { blend(r.tmp, r.ring.frame(b.a), r.ring.frame(b.b), b.u); apply(nodes, r.tmp); }
  if (!r.review) {
    const want = shotFor(r.t, r.hitAt, plog.lastMarkT);
    if (want !== director.name) { director.cut(want); bc.replayTag(true); }
    if (want === 'replayTop' && rpPrefs.chart && !chartShown()) showChart(true);
  }
  replayFx.draw(plog, reduceMotion ? Infinity : r.t, { from: r.t0, still: reduceMotion });
  if (r.t >= end - 1e-3) {
    if (r.review || !rpPrefs.chart || !r.chart) { endReplay(); return; }
    r.hold = 0; if (director.name !== 'replayTop' && plog.marks.length) director.cut('replayTop'); showChart(true);   // the last look: from above, with the chart
  }
}
function endReplay() {
  if (!rplay) return; apply(nodes, rplay.saved); const after = rplay.after; rplay = null; bc.replayTag(false); replayFx.hide(); showChart(false);
  $('rtag').className = ''; go(m.done ? 'over' : 'game'); director.cut(serveCam()); syncCtl();
  if (after) after();
}
/** A replay control (the buttons and the keys 1 to 4): what to replay, how slow, the chart, skip. */
function replayCtl(k) {
  if (!rplay || rplay.review) return;
  if (k === 'skip') { endReplay(); return; }
  if (k === 'chart') { rpPrefs.chart = !chartShown(); showChart(rpPrefs.chart); return; }
  if (k === 'half' || k === 'quarter') { rpPrefs.speed = k; rplay.plan = planOf(rpPrefs); syncCtl(); return; }
  if ((k === 'shot' || k === 'point') && k !== rpPrefs.mode) {
    rpPrefs.mode = k; const r = rplay; apply(nodes, r.saved); rplay = null; replayFx.hide(); showChart(false); go(m.done ? 'over' : 'game');
    if (!startReplay()) { bc.replayTag(false); director.cut(serveCam()); syncCtl(); }
  }
}
$('rctl').addEventListener('click', (e) => { const b = e.target.closest('button[data-r]'); if (b) { e.stopPropagation(); replayCtl(b.dataset.r); } });

// ------------------------------------------------------------ input
const humanTurn = () => state === 'game' && m && m.human >= 0 && !st.cutscene && !paused;
const versus = () => !!m && m.humans.length > 1;
const SERVE_KEYS = { j: 'flat', ' ': 'flat', k: 'slice', l: 'kick' }, SHOT_KEYS = { j: 'topspin', ' ': 'topspin', k: 'flat', l: 'slice', i: 'lob', o: 'drop' };
const P1_SHOT = { f: 'topspin', g: 'flat', h: 'slice', t: 'lob', y: 'drop' }, P1_SERVE = { f: 'flat', g: 'slice', h: 'kick' };
/** Which player a key belongs to and what it does. Alone: the one set of keys. Two players: P1 on the left of the keyboard (WASD, F G H T Y, X), P2 on the right (arrows, J K L I O, Enter). */
function bindOf(k) {
  if (!m || m.human < 0) return null;
  if (versus()) {
    if (P1_SHOT[k]) return { who: 0, shot: P1_SHOT[k], serve: P1_SERVE[k] };
    if (SHOT_KEYS[k] && k !== ' ') return { who: 1, shot: SHOT_KEYS[k], serve: SERVE_KEYS[k] };
    if (k === 'x') return { who: 0, challenge: true };
    if (k === 'enter') return { who: 1, challenge: true };
    return null;
  }
  if (SHOT_KEYS[k]) return { who: m.human, shot: SHOT_KEYS[k], serve: SERVE_KEYS[k] };
  if (k === 'x' || k === 'enter') return { who: m.human, challenge: true };
  return null;
}
const skippable = () => state === 'replay';
function skipOrEnd() { sound.init(); if (state === 'replay') endReplay(); }
function pressServe(kind, who = m.human) {
  sound.init();
  if (skippable()) { skipOrEnd(); return; }
  if (!humanTurn() || !(m.phase === 'ready' || m.phase === 'toss')) return;
  m.serveKey(kind, who);
}
const canServe = (who) => humanTurn() && (m.phase === 'ready' || m.phase === 'toss') && m.sBody === who;
function challengeKey(who) {
  sound.init();
  if (!humanTurn() || m.phase !== 'result' || !m.result || !m.result.call) return;
  if (!m.challenge(who)) bc.caption(m.chal[m.pl[who].team] > 0 ? 'Nothing to challenge there' : 'No challenges left this set', 1400);
}
addEventListener('keydown', (e) => {
  if (menuOpen()) { menuKey(e); return; }
  const k = e.key.toLowerCase(); if (e.repeat && !/^arrow|^[wasd]$/.test(k)) return;
  keys.add(k); if (guard.blocked) return;
  if (k === ' ' || (k === 'enter' && versus())) e.preventDefault();
  if (state === 'game' && m && m.drill && listOpen) { if (k === 'escape') { listOpen = false; renderDrill(); } return; }
  if (state === 'game' && m && m.drill && m.question) { const i = ['1', '2', '3'].includes(k) ? +k - 1 : ['j', 'k', 'l'].indexOf(k); if (i >= 0) { if (!e.repeat) answerQuiz(i); return; } }
  const bd = bindOf(k);
  if (bd) {
    if (skippable()) { skipOrEnd(); return; }
    if (bd.challenge) challengeKey(bd.who);
    else if (canServe(bd.who)) { if (bd.serve) pressServe(bd.serve, bd.who); } else if (humanTurn() && m.phase === 'flight') m.hold(bd.shot, bd.who);
  } else if (k === ' ') { if (skippable()) skipOrEnd(); }
  else if (state === 'replay' && k >= '1' && k <= '4') replayCtl(['shot', 'point', rpPrefs.speed === 'half' ? 'quarter' : 'half', 'chart'][+k - 1]);
  else if (k === 'c') cycleCamera();
  else if (k === 'r') { if (rplay) endReplay(); else startReplay(); }
  else if (k === 'm') { sound.init(); bMute(); }
  else if (k === 'escape' || k === 'p') togglePause();
});
// Hold to add power (slice 1.5): a shot key down charges, the key up swings (a plain tap swings when you let go). Losing focus drops the shot.
addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); keys.delete(k); const bd = bindOf(k); if (bd && bd.shot && m && humanTurn()) m.release(bd.who); });
addEventListener('blur', () => { if (m) for (const i of m.humans) m.cancelHold(i); });
canvas.addEventListener('pointerdown', () => skipOrEnd());
$('chp').addEventListener('pointerdown', (e) => { e.preventDefault(); if (m && m.result && m.result.call) challengeKey(m.result.call.team === m.pl[m.human]?.team ? m.human : m.humans.find((i) => m.pl[i].team === m.result.call.team)); });

// the gamepad (engine core/pad.js): a pad press becomes a real key event, so it goes through the keyboard handler. A topspin/serve flat, B slice/kick,
// X flat/slice, Y lob, right bumper drop, left bumper challenge, Start pause, Select camera; stick and D-pad move. Menu navigation by pad comes with slice 3.2.
const PAD_BUTTONS = { 0: 'j', 1: 'l', 2: 'k', 3: 'i', 5: 'o', 4: 'x', 9: 'Escape', 8: 'c', 12: 'ArrowUp', 13: 'ArrowDown', 14: 'ArrowLeft', 15: 'ArrowRight' };
let padHeld = new Set();
function pollPad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : []; const pad = [...pads].find((g) => g && g.connected);
  if (!pad && !padHeld.size) return;
  const next = padKeys(pad, padHeld, PAD_BUTTONS), d = padDiff(padHeld, next); padHeld = next;
  fromPad = true; for (const k of d.down) dispatchEvent(new KeyboardEvent('keydown', { key: k })); fromPad = false;
  for (const k of d.up) dispatchEvent(new KeyboardEvent('keyup', { key: k }));
}
function cycleCamera() { st.camera = CAMERAS[(CAMERAS.indexOf(st.camera) + 1) % CAMERAS.length]; cfg.camera = st.camera; saveCfg(); if (m && !st.cutscene) director.cut(m.phase === 'flight' ? playShot(st.camera) : serveCam()); bc.caption(`Camera: ${CAMERA_LABEL[st.camera]}`, 1800); }
function bMute() { const mu = sound.toggleMute(); $('bMute').textContent = mu ? 'Muted' : 'Sound'; }
function togglePause() { if (state === 'menu' || state === 'over') return; paused = !paused; $('pMachine').innerHTML = paused && m && m.drill === 'practice' ? machineHtml(m.machine) : ''; $('pause').style.display = paused ? 'flex' : 'none'; $('pause').scrollTop = 0; sound.hush(paused); renderDrill(); }
$('bCam').onclick = cycleCamera; $('bRep').onclick = () => { if (rplay) endReplay(); else startReplay(); }; $('bMute').onclick = bMute; $('bPause').onclick = togglePause;
$('resume').onclick = togglePause; $('quit').onclick = () => { paused = false; drillHtml = ''; $('pause').style.display = 'none'; sound.hush(false); toMenu(); };

// the touch stick (src/touchstick.js) and shot buttons: the stick starts wherever the thumb lands in the lower left (#stickzone)
{ const zone = $('stickzone'), el = $('stick'), knob = el.firstElementChild; let id = null, s = null;
  const draw = () => { el.style.left = `${s.ox - el.offsetWidth / 2}px`; el.style.top = `${s.oy - el.offsetHeight / 2}px`; el.style.bottom = 'auto'; knob.style.transform = `translate(${stick.x * 28}px,${-stick.y * 28}px)`; };
  const move = (e) => { s = stickMove(s, e.clientX, e.clientY); stick.x = s.x; stick.y = s.y; draw(); };
  const drop = () => { id = null; stick.on = false; stick.x = stick.y = 0; el.style.left = el.style.top = el.style.bottom = knob.style.transform = ''; };
  zone.addEventListener('pointerdown', (e) => { e.preventDefault(); skipOrEnd(); id = e.pointerId; zone.setPointerCapture(id); stick.on = true; s = stickDown(e.clientX, e.clientY); draw(); });
  zone.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); });
  const up = (e) => { if (e.pointerId === id) drop(); };
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(type, up);
  addEventListener('blur', drop); }
secondFingerTaps(document);   // buttons work while the other thumb is on the stick
function showStick(on) { if (m && m.human < 0 && !m.drill) on = false;   // nobody to steer while watching
  $('stick').style.display = $('stickzone').style.display = on ? 'block' : 'none'; }

const held = new Map();                                    // pointer id -> the shot button it is holding
function buildPicker() {
  const el = $('picker'); if (!m || m.human < 0 || m.phase === 'over' || versus() || (m.drill && (m.finished || m.lesson.kind === 'move' || m.lesson.kind === 'quiz'))) { el.style.display = 'none'; el.innerHTML = ''; return; }
  const serving = m.sBody === m.human && (m.phase === 'ready' || m.phase === 'toss');
  const L = serving ? [['j', 'Flat', 'flat'], ['k', 'Slice', 'slice'], ['l', 'Kick', 'kick']] : [['j', 'Topspin', 'topspin'], ['k', 'Flat', 'flat'], ['l', 'Slice', 'slice'], ['i', 'Lob', 'lob'], ['o', 'Drop', 'drop']];
  el.dataset.mode = serving ? 's' : 'r'; el.style.display = 'flex';
  el.innerHTML = L.map(([k, t, id]) => `<button type="button" data-k="${id}"><kbd>${k.toUpperCase()}</kbd>${t}</button>`).join('');   // the kbd hint is hidden by CSS on touch
  el.onpointerdown = (e) => { const b = e.target.closest('[data-k]'); if (!b) return; e.preventDefault(); sound.init(); if (el.dataset.mode === 's') pressServe(b.dataset.k); else if (humanTurn() && m.phase === 'flight' && m.hold(b.dataset.k, m.human)) held.set(e.pointerId, b); };
  // release over the same button swings; sliding off it (or a cancelled touch) drops the shot
  const end = (e) => { const b = held.get(e.pointerId); if (!b) return; held.delete(e.pointerId); if (!m || !humanTurn()) return; const at = document.elementFromPoint(e.clientX, e.clientY); if (e.type === 'pointerup' && at && at.closest('[data-k]') === b) m.release(m.human); else m.cancelHold(m.human); };
  el.onpointerup = end; el.onpointercancel = end;
}
function renderHint() {
  if (!m) return; let t = '';
  if (m.human < 0) t = 'Sit back and watch. C changes the camera, R replays the last point.';
  else if (versus()) t = 'Two players. P1: WASD to move and aim; F topspin, G flat, H slice, T lob, Y drop; X challenges. P2: arrow keys; J K L I O the same; Enter challenges. Serve: your first shot key tosses, press again at the top.';
  else if (m.sBody === m.human) t = 'Serve: press J (flat), K (slice) or L (kick) to toss, then press again as the ball reaches the top. Hold a direction to aim.' + (m.doubles ? ' You are the gold ring.' : '');
  else t = 'Move with the arrow keys or WASD, hold a direction to aim, and hit with J topspin, K flat, L slice, I lob, O drop. Hit as the ball arrives: tap, or hold a moment first for more power (more risk), and let go to swing. X challenges a line call.' + (m.doubles ? ' You are the gold ring; your partner covers the rest.' : '');
  $('hint').textContent = t;
}

/** Put a coach hint up (where it goes is in index.html). */
function showCoach(text) { const el = $('coach'); el.textContent = text; el.className = 'hud show'; }

// ------------------------------------------------------------ Easy hints (slice: hints; view only, nothing here touches the sim)
function tickCoach(dt) {
  const el = $('coach'), on = level.id === 'easy' && normalizeHints(cfg.hints) === 'on' && state === 'game' && m && !m.drill && m.human >= 0 && !versus() && !rplay && !st.cutscene && !paused;
  let c = { on: false };
  if (on) {
    const me = m.pl[m.human], lp = landingPoint(m), net = m.pl.some((p) => p.team !== me.team && Math.abs(p.z) < 5);
    c = { on: true, touch: document.body.classList.contains('touch'), serving: m.sBody === m.human && m.phase === 'ready', coming: !!lp, dist: lp ? Math.hypot(lp.x - me.x, lp.z - me.z) : null, oppNet: net };
  }
  const id = coach.tick(c, dt);
  if (id) showCoach(HINTS[id].text(c.touch)); else if (el.className !== 'hud') el.className = 'hud';
}

// ------------------------------------------------------------ the serve meter
function drawMeter() {
  const meter = $('meter'), on = humanTurn() && m.phase === 'toss' && m.toss && m.toss.human;
  const ch = humanTurn() && m.phase === 'flight' && m.pl[m.human] && m.pl[m.human].charge;      // the hold meter (the serve meter's bar, without its mark)
  meter.style.display = on || ch ? 'block' : 'none'; meter.classList.toggle('hold', !!ch && !on);
  if (on) meter.firstElementChild.style.width = `${Math.min(100, (m.toss.t / (TOSS_APEX_T * 1.25)) * 100)}%`;
  else if (ch) meter.firstElementChild.style.width = `${Math.min(100, (ch.t / HOLD_MAX) * 100)}%`;
  const pk = $('picker'); if (m && m.human >= 0) { const s = m.sBody === m.human && (m.phase === 'ready' || m.phase === 'toss'); if ((pk.dataset.mode === 's') !== s && m.phase !== 'between' && m.phase !== 'over') buildPicker(); }
}

// ------------------------------------------------------------ the menu
// ------------------------------------------------------------ the menu screens (slice 3.2): home, setup, settings, help
let screen = 'home', fromPad = false, venueFilter = 'all', venueRegion = null, mapOpen = false, playerSlot = 'you';   // the picker's chips and map view, and the place the player cards fill (not saved)
const compactSetup = () => window.matchMedia('(max-width:640px), (max-height:500px)').matches;   // a phone either way up: venue cards first, the map behind a button
const esc2 = (v) => esc(String(v));
const FORMAT_SHORT = { quick: 'Quick set', set: 'One set', best3: 'Best of 3' };
const seg = (k, label, items, value, sub) => `<div class="seg" role="group" aria-label="${label}"><span class="lbl">${label}</span><div>${items.map(([v, t]) => `<button type="button" data-k="${k}" data-v="${esc2(v)}" aria-pressed="${String(v) === String(value)}">${esc(t)}</button>`).join('')}</div>${sub ? `<span class="sub">${esc(sub)}</span>` : ''}</div>`;
const field = (id, label, items, value) => `<label class="field"><span class="lbl">${label}</span><select id="o_${id}">${items.map(([v, t]) => `<option value="${esc2(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const playerItems = () => PLAYERS.map((p) => [p.id, `${p.name} (${p.cc}, ${p.draw === 'men' ? 'men' : 'women'}, No. ${p.rank})`]);
const firstRun = (() => { try { return !('level' in JSON.parse(localStorage.getItem('tennis-cfg') || '{}')); } catch { return true; } })();   // no level ever saved: nothing has been chosen yet
function helpHtml() {
  const touch = `<h3>Touch</h3><p>Use both thumbs. Left: put it down anywhere on the lower left and drag to move and aim. Right: tap a shot button (on Easy the game swings for you; you still tap to serve). Tap a shot button as the ball reaches you; hold it a moment for more power and more risk, slide off to cancel. On Standard and Pro the opponent learns where you aim, so change it up. To serve, tap once to toss and again as the ball reaches the top. Tap the gold banner to challenge a line call. Camera, Replay, Sound and Menu are at the top right.</p>`;
  const keys = `<h3>Keyboard</h3><p><kbd>Arrows</kbd> or <kbd>WASD</kbd> move you and aim. <kbd>J</kbd> topspin, <kbd>K</kbd> flat, <kbd>L</kbd> slice, <kbd>I</kbd> lob, <kbd>O</kbd> drop shot; hold a key for power. On Standard and Pro the opponent learns where you aim, so change it up. To serve, press J, K or L to toss, then again as the ball reaches the top. <kbd>X</kbd> challenges a line call (3 a set), <kbd>R</kbd> replays, <kbd>C</kbd> changes camera, <kbd>Esc</kbd> pauses. Two players: P1 WASD and F G H T Y, P2 arrows and J K L I O.</p>`;
  const pad = `<h3>Gamepad</h3><p>Stick or D-pad moves; A topspin (serve flat), X flat, B slice (kick), Y lob, right bumper drop shot, left bumper challenge, Select camera, Start pause. In the menus the D-pad moves, A selects and B goes back.</p>`;
  const read = `<h3>Reading the court</h3><p>A gold marker shows where the ball will first bounce (Easy: until it bounces; Standard: briefly). A ring closes on the ball at the moment to swing (Easy and Standard). After each swing a word tells you how it went: Perfect, Good, Early, Late, Stretched or Cramped. Pro shows only the word. Easy also gives a short hint now and then; turn that off in Settings.</p><h3>Doubles</h3><p>You control the ring; your partner is AI.</p>`;
  return (isTouch() ? touch + keys : keys + touch) + pad + read;
}
/** The weather the menu's preview shows: none indoors, else the chosen one or the venue's usual. */
const menuWeather = (v) => (v.indoor ? 'clear' : cfg.weather === 'auto' ? Object.keys(v.climate).sort((a, b) => v.climate[b] - v.climate[a])[0] : cfg.weather);
const FILTER_LABEL = { all: 'All', hard: 'Hard', clay: 'Clay', grass: 'Grass', indoor: 'Indoor' };
/** The venue picker (slice 3.7): surface chips, a world map with a pin for each venue (zoomed by region), and a picture card for each venue. */
function venuePicker() {
  const compact = compactSetup(), narrow = window.matchMedia('(max-width:640px)').matches, aspect = narrow ? 1.7 : ASPECT, region = venueRegion || (narrow ? regionOf(venueById(cfg.venue)) : 'world'), view = mapView(region, ALL_VENUES, aspect);
  const pins = ALL_VENUES.map((x) => { const at = pinAt(x, view); return at ? `<button type="button" class="pin${at.top < 20 ? ' under' : ''}${matchesFilter(x, venueFilter) ? '' : ' dim'}" data-k="venue" data-v="${x.id}" aria-pressed="${x.id === cfg.venue}" aria-label="${esc(x.city)}, ${esc(x.tournament)}" style="left:${at.left}%;top:${at.top}%"><b>${esc(x.city)}</b></button>` : ''; }).join('');
  const chips = SURFACE_FILTERS.map((f) => `<button type="button" data-k="vfilter" data-v="${f}" aria-pressed="${f === venueFilter}">${FILTER_LABEL[f]}</button>`).join('');
  const regions = REGIONS.map(([id, t]) => `<button type="button" data-k="vregion" data-v="${id}" aria-pressed="${id === region}">${esc(t)}</button>`).join('');
  const cards = ALL_VENUES.map((x) => `<button type="button" class="vc" data-k="venue" data-v="${x.id}" aria-pressed="${x.id === cfg.venue}"${matchesFilter(x, venueFilter) || x.id === cfg.venue ? '' : ' hidden'}><div class="pic">${venueSceneSvg(x, x.time)}<img src="./assets/venues/${x.id}.jpg" alt="" width="400" height="225" loading="lazy" decoding="async" onerror="this.remove()"></div>${isSlam(x) ? '<i>Grand Slam</i>' : x.indoor ? '<i>Indoor</i>' : ''}<b>${esc(x.tournament)}</b><span>${esc(x.city)} · ${esc(x.surface)}${x.indoor ? ' · indoor' : ''}</span><em>${esc(backdropWords(x))}</em></button>`).join('');
  const map = `<div id="vmap" style="aspect-ratio:${aspect}/1">${mapSvg(view)}${pins}</div><div class="chips" id="vregion" role="group" aria-label="Map region">${regions}</div>`;
  const toggle = compact ? `<button type="button" id="vmapbtn" data-k="vmap" data-v="toggle" aria-pressed="${mapOpen}">Map</button>` : '';
  const head = `<div class="vhead"><span class="lbl">Venue</span><div class="chips" role="group" aria-label="Filter venues">${chips}${toggle}</div></div>`;
  return `<div id="vpick">${head}${compact ? `${mapOpen ? map : ''}<div id="venues">${cards}</div>` : `${map}<div id="venues">${cards}</div>`}</div>`;
}
function renderMenu() {
  fixCfg();
  const menu = $('menu'); menu.dataset.screen = screen;
  const you = playerById(cfg.you), opp = playerById(cfg.opp), lv = levelOf(firstRun && cfg.level === DEFAULT_LEVEL ? 'easy' : cfg.level);
  $('qmSub').textContent = `${you.short} v ${opp.short} · ${venueById(cfg.venue).city} · ${lv.label}`;
  // someone who has never played (and did not come by a shared link) is offered the tutorial first
  const fresh = firstRun && !tutorialSeen() && !$('shared'), tut = $('tutBtn');
  if (fresh !== tut.classList.contains('gold')) {
    tut.className = fresh ? 'tile gold wide' : 'tile'; $('qm').className = fresh ? 'tile wide' : 'tile gold wide';
    if (fresh) $('tiles').insertBefore(tut, $('qm')); else $('tiles').insertBefore(tut, $('pracBtn'));
  }
  tut.querySelector('b').textContent = fresh ? 'New here? Learn to play' : 'Tutorial';
  if (screen === 'setup') {
    const v = venueById(cfg.venue), t = timeFor(v, cfg.time), w = menuWeather(v);
    const parts = [
      seg('mode', 'Match type', [['singles', 'Singles'], ['doubles', 'Doubles'], ['versus', 'Two players']], cfg.mode, { singles: 'You against the AI', doubles: 'You and an AI partner against two AI', versus: 'Two players, one keyboard' }[cfg.mode]),
      venuePicker(),
      `<div id="venue" class="note">${esc(v.venue)} · ${esc(v.city)}, ${esc(v.country)} · ${esc(TIME_LABEL[t])} · ${esc(!v.indoor && cfg.weather === 'auto' ? 'usually ' + WEATHER_LABEL[w].toLowerCase() : WEATHER_LABEL[w])}${v.indoor ? ' · indoor, roof shut' : v.roof ? ' · roof' : ''}</div>`,
      playerPickerHtml({ mode: cfg.mode, ids: cfg, slot: playerSlot, surface: v.surface, venue: v }),
      seg('format', 'Format', Object.values(FORMATS).map((f) => [f.id, FORMAT_SHORT[f.id] || f.label]), cfg.format, FORMATS[cfg.format].label),
      seg('level', 'Difficulty', LEVEL_IDS.map((k) => [k, LEVELS[k].label]), cfg.level, LEVELS[cfg.level].short),
      `<details class="more"><summary>More: time of day and weather</summary><div class="grid">${field('time', 'Time of day', [['auto', "Slam's usual"], ...TIMES.map((x) => [x, TIME_LABEL[x]])], cfg.time)}${v.indoor ? field('weather', 'Weather', [['clear', 'Indoors: none']], 'clear').replace('<select', '<select disabled') : field('weather', 'Weather', [['auto', 'Typical for the city'], ...WEATHERS.map((x) => [x, WEATHER_LABEL[x]])], cfg.weather)}</div></details>`,
    ];
    if (compactSetup()) [parts[0], parts[1], parts[2]] = [parts[1], parts[2], parts[0]];   // venue and its line first, then the match type
    $('setupBody').innerHTML = parts.join('');
  } else if (screen === 'settings') {
    $('settingsBody').innerHTML = [
      seg('camera', 'Camera', [['broadcast', 'Broadcast'], ['gameplay', 'Gameplay'], ['classic', 'Classic']], cfg.camera, CAMERA_LABEL[cfg.camera][0].toUpperCase() + CAMERA_LABEL[cfg.camera].slice(1)),
      ...(canChooseGraphics(gfx()) ? [seg('gfx', 'Graphics', GRAPHICS, tier, 'High adds glow, finer shadows and a bigger crowd. Choose Standard or Low if play stutters or the phone gets warm.')] : []),
      seg('intro', 'Venue flyover', [['on', 'On'], ['off', 'Off']], cfg.intro === 'off' ? 'off' : 'on', reduceMotion ? 'Off while your device asks for less motion' : 'A few seconds over the city before each match. Tap or press a key to skip it'),
      seg('breaks', 'Set breaks', [['on', 'On'], ['off', 'Off']], cfg.breaks === 'off' ? 'off' : 'on', 'A scorecard over the city between sets, in best of 3. Tap or press a key to skip it'),
      seg('hints', 'Hints', [['on', 'On'], ['off', 'Off']], cfg.hints, 'A short tip now and then, on Easy only'),
      ...(canBuzz() && isTouch() ? [seg('haptics', 'Vibration', [['on', 'On'], ['off', 'Off']], cfg.haptics, 'A short buzz when your racket meets the ball')] : []),
      seg('commentary', 'Commentary', COMMENTARY_MODES.map((k) => [k, COMMENTARY_LABEL[k]]), normalizeCommentary(cfg.commentary), COMMENTARY_NOTE[normalizeCommentary(cfg.commentary)]),
      seg('speech', 'Announcer voice', [['off', 'Captions only'], ['on', 'Speak (browser voice)']], cfg.speech),
      seg('volume', 'Volume', [0, 25, 50, 80, 100].map((x) => [x, x ? `${x}%` : 'Off']), cfg.volume),
    ].join('');
  } else if (screen === 'help') $('helpBody').innerHTML = helpHtml();
  else if (screen === 'challenges') $('challengesBody').innerHTML = challengesHtml(records, cfg.level);
  else if (screen === 'records') renderRecords();
  const streak = liveStreak(records, dateKey());
  $('dailySub').textContent = streak ? `Everyone gets the same one today · ${streak} day streak` : 'Everyone gets the same one today';
}
/** Run a menu redraw and put the focus back on the control that had it (a pin and a card of one venue are told apart by their class). */
function refocus(redraw) {
  const a = document.activeElement, pin = a && a.classList && a.classList.contains('pin') ? '.pin' : '', keep = a && a.closest && a.closest('#menu') ? (a.dataset && a.dataset.k ? `${pin || ''}[data-k="${a.dataset.k}"][data-v="${a.dataset.v}"]${pin ? '' : ':not(.pin)'}` : a.id ? '#' + a.id : null) : null;
  redraw(); if (keep) { const e = $('menu').querySelector(keep); if (e) e.focus({ preventScroll: true }); }
}
function setCfg(k, v) {
  if (k === 'vfilter' || k === 'vregion' || k === 'vmap') { if (k === 'vfilter') venueFilter = v; else if (k === 'vregion') venueRegion = v; else mapOpen = !mapOpen; refocus(() => renderMenu()); if (k === 'vmap' && mapOpen) $('vmap').scrollIntoView({ block: 'start' }); return; }   // picker view only: nothing to save
  if (k === 'slot') { playerSlot = v; refocus(() => renderMenu()); return; }
  cfg[k] = k === 'volume' ? Number(v) : v;
  if (k === 'you' && playerById(cfg.you).draw !== playerById(cfg.opp).draw) cfg.opp = PLAYERS.find((p) => p.draw === playerById(cfg.you).draw && p.id !== cfg.you).id;
  saveCfg();
  if (k === 'gfx') applyGraphics();
  refocus(() => renderMenu());
  if (k === 'gfx' || k === 'venue' || k === 'time' || k === 'weather' || k === 'you' || k === 'opp') schedulePreview();
}
let setupShape = null;
window.addEventListener('resize', () => { const n = `${window.matchMedia('(max-width:640px)').matches}${compactSetup()}`; if (setupShape !== null && n !== setupShape && screen === 'setup' && menuOpen()) refocus(() => renderMenu()); setupShape = n; });   // the setup screen is laid out for the screen's shape
const menuOpen = () => state === 'menu' && $('menu').style.display === 'flex';
const menuControls = () => [...$('menu').querySelectorAll(`#s-${screen} button, #s-${screen} select, #s-${screen} summary`)].filter((e) => e.offsetParent !== null && !e.disabled);
function focusFirst() { const sec = $('s-' + screen), e = sec.querySelector('[aria-pressed=true]') || sec.querySelector('button:not(.back)') || sec.querySelector('button'); if (e) e.focus({ preventScroll: true }); }
function goScreen(action) { const n = nextScreen(screen, action); if (n === screen) return; screen = n; renderMenu(); $('menu').scrollTop = 0; focusFirst(); }
function showHome() { screen = 'home'; renderMenu(); $('menu').scrollTop = 0; focusFirst(); }
/** Keys on a menu screen. The menu owns the keyboard: nothing here reaches the match controls. Returns true (handled). */
function menuKey(e) {
  const t = e.target, field = t && (t.tagName === 'SELECT' || t.tagName === 'INPUT'), k = e.key.toLowerCase();
  if (fromPad && (k === 'j' || k === 'k')) { const a = document.activeElement; if (a && a.closest && a.closest('#menu') && a.tagName !== 'BODY') a.click(); else focusFirst(); return true; }
  if (fromPad && k === 'l') { goScreen('back'); return true; }
  const a = menuKeyAction(screen, e.key, { field });
  if (!a) return true;
  if (a.type === 'back') { e.preventDefault(); goScreen('back'); return true; }
  if (field && (a.dir === 'up' || a.dir === 'down' || a.dir === 'left' || a.dir === 'right') && !fromPad) return true;   // a select changes with the arrows
  const list = menuControls(); if (!list.length) return true;
  let i = list.indexOf(document.activeElement); e.preventDefault();
  if (i < 0) { list[0].focus(); return true; }
  const j = pickNext(list.map((x) => { const r = x.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; }), i, a.dir); if (j !== i) { list[j].focus({ preventScroll: true }); list[j].scrollIntoView({ block: 'nearest' }); }
  return true;
}
const homeTiles = { goSetup: 'setup', goChallenges: 'challenges', goRecords: 'records', goSettings: 'settings', goHelp: 'help' };
for (const [id, act] of Object.entries(homeTiles)) $(id).onclick = () => goScreen(act);
$('menu').addEventListener('click', (e) => {
  const b = e.target.closest('[data-k]'); if (b && $('menu').contains(b)) { setCfg(b.dataset.k, b.dataset.v); return; }
  const c = e.target.closest('[data-challenge]'); if (c) { startChallenge(c.dataset.challenge); return; }
  if (e.target.closest('[data-act=back]')) goScreen('back');
});
$('menu').addEventListener('change', (e) => { const el = e.target; if (el.tagName === 'SELECT' && el.id.startsWith('o_')) setCfg(el.id.slice(2), el.value); });
$('pHelp').onclick = () => { const b = $('pHelpBody'); b.hidden = !b.hidden; if (!b.hidden) b.innerHTML = helpHtml(); };
function quick() {
  if (firstRun && cfg.level === DEFAULT_LEVEL) { cfg.level = 'easy'; saveCfg(); }   // a first-timer starts on Easy; anything chosen since stays
  cfg.mode = 'singles'; begin({ ...randomGame(cfgSetup()), mode: 'singles', human: 0 });
}
function schedulePreview() { clearTimeout(previewTimer); previewTimer = setTimeout(buildPreview, 180); }
function buildPreview() {
  const v = venueById(cfg.venue), wx = menuWeather(v);
  buildScene(v, cfg.you, cfg.opp, 1, wx, timeFor(v, cfg.time)); stage.group.visible = false; sound.rain(0);
}
function toMenu() {
  showStick(false); aids.clear(); drillView.hide(); document.body.classList.remove('drill'); $('drill').classList.remove('show'); bc.hideBanner(); go('menu'); m = null; scenes = []; rplay = null; replayFx.hide(); $('rchart').classList.remove('show'); $('rctl').classList.remove('on'); st.cutscene = false; document.body.classList.remove('cutscene', 'result'); hideNames(); $('over').style.display = 'none'; $('bumper').className = ''; bc.hideServeTag(); bc.hideLineCall(); $('picker').style.display = 'none'; $('meter').style.display = 'none'; sound.rain(0); sound.setPressure(0.1);
  ['bug', 'wp', 'lower', 'cap', 'hint', 'tools'].forEach((id) => { $(id).style.visibility = 'hidden'; });
  $('tour').style.display = 'none'; $('menu').style.display = 'flex'; showHome(); schedulePreview();
}
// the phone layout: a coarse pointer (a phone or tablet, no mouse) or a narrow window; the CSS keys on body.touch
const isTouch = () => touchOnly({ coarse: matchMedia('(pointer:coarse)').matches, anyFine: matchMedia('(any-pointer:fine)').matches, maxTouchPoints: navigator.maxTouchPoints }) || matchMedia('(pointer:coarse)').matches || innerWidth < 640;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches || params.get('reduce') === '1';
document.body.classList.toggle('calm', reduceMotion); bc.calm = reduceMotion;   // no blinking tag, no fading chart
function applyTouch() { document.body.classList.toggle('touch', isTouch()); if (state === 'game' || state === 'replay') showStick(isTouch()); if (m && m.drill) renderDrill(); }
addEventListener('resize', applyTouch); applyTouch();
function showHud() { ['bug', 'wp', 'lower', 'cap', 'hint', 'tools'].forEach((id) => { $(id).style.visibility = 'visible'; }); showStick(isTouch()); }
const begin = (setup) => startGame(setup);
const modeSetup = () => ({ mode: cfg.mode, partner: cfg.partner, opp2: cfg.opp2 });
$('qm').onclick = quick;
$('play').onclick = () => begin({ ...randomGame(cfgSetup()), ...modeSetup(), human: 0 });
$('daily').onclick = () => { const d = dailyGame(dateKey(), BUILD); begin({ ...d, human: 0 }); };
$('watch').onclick = () => begin({ ...randomGame(cfgSetup()), ...modeSetup(), mode: cfg.mode === 'versus' ? 'singles' : cfg.mode, human: -1 });
$('tourBtn').onclick = () => showTour('career'); $('slamBtn').onclick = () => showTour('slams');
$('tutBtn').onclick = () => startDrill('tutorial'); $('pracBtn').onclick = () => startDrill('practice');
$('random').onclick = () => { const v = ALL_VENUES[(Math.random() * ALL_VENUES.length) | 0], draw = Math.random() < 0.5 ? 'men' : 'women', pool = PLAYERS.filter((p) => p.draw === draw), a = pool[(Math.random() * pool.length) | 0]; let b = pool[(Math.random() * pool.length) | 0]; if (b === a) b = pool[(pool.indexOf(a) + 1) % pool.length]; begin({ ...randomGame({ you: a.id, opp: b.id, venue: v.id, format: cfg.format }), human: 0 }); };

// ------------------------------------------------------------ records, challenges and the save code (slice 4.3)
/** One person against the computer: the only matches that are recorded. */
const solo = () => !!m && m.human === 0 && game.mode === 'singles';
const scoreLine = () => m.sc.sets.map((x) => `${x[0]}-${x[1]}`).join(' ');
function startChallenge(id) {
  const c = challengeById(id); if (!c) return;
  begin({ ...randomGame({ you: c.you, opp: c.opp, venue: c.venue, format: 'quick' }), kind: 'challenge', challenge: c.id, human: 0, mode: 'singles' });
}
function recordMatch(e) {
  if (!game || !solo()) return;
  const ch = challengeById(game.challenge);
  if (ch) {   // a scenario does not count toward the match records
    const met = ch.met(m), best = met && noteChallenge(records, ch.id, level.id);
    challengeNote = met ? `${ch.name} passed on ${level.label}${best ? '' : ' (already marked)'}.` : `Not this time: ${ch.goal.toLowerCase()}.`;
  } else {
    noteMatch(records, m);
    if (game.kind === 'daily') noteDaily(records, game.date);
    recordTourResult(e);
  }
  saveRecords();
}
const mphText = (kmh) => `${Math.round(kmh / 1.609344)} mph (${Math.round(kmh)} km/h)`;
let codeArmed = '';
function renderRecords() {
  codeArmed = '';
  $('recordsBody').innerHTML = recordsHtml(records, dateKey(), mphText);
  $('codeCopy').onclick = async () => {
    const code = saveCode(loadTour('career'), records, loadTour('slams'));
    try { await navigator.clipboard.writeText(code); $('codeNote').textContent = 'Save code copied. Paste it under Records on the other device.'; } catch { $('codeText').value = code; $('codeText').select(); $('codeNote').textContent = 'Copy the code in the box.'; }
  };
  $('codeLoad').onclick = () => {
    const text = $('codeText').value.trim(), got = loadCode(text);
    if (!got.ok) { $('codeNote').textContent = got.error; return; }
    if (codeArmed !== text) { codeArmed = text; $('codeNote').textContent = 'This replaces the records and seasons saved here. Press Load again to do it.'; return; }
    records = got.records; saveRecords();
    for (const [mode, t] of [['career', got.tour], ['slams', got.slams]]) if (t) { tourMode = mode; tour = t; tourNote = ''; saveTour(); }
    renderRecords(); $('codeNote').textContent = got.tour || got.slams ? 'Loaded your records and seasons.' : 'Loaded your records. The code had no season, so the ones here are kept.';
  };
}

// ------------------------------------------------------------ the career season
// Two seasons are kept side by side: the career and the Grand Slam tour. `tour` is the one on screen; `seasons` keeps both when storage is off.
let tour = null, tourNote = '', tourMode = 'career';
const tourKey = (mode) => (mode === 'slams' ? SLAM_KEY : TOUR_KEY), seasons = { career: null, slams: null };
const stored = (key) => { try { return cleanTour(JSON.parse(localStorage.getItem(key) || 'null')); } catch { return null; } };
// before 0.24.2 a Grand Slam tour was saved where the career is: move it to its own place
{ const old = stored(TOUR_KEY); if (isSlamTour(old)) { try { if (!stored(SLAM_KEY)) localStorage.setItem(SLAM_KEY, JSON.stringify(old)); localStorage.removeItem(TOUR_KEY); } catch { /* storage may be off */ } } }
const loadTour = (mode) => stored(tourKey(mode)) || seasons[mode];
const saveTour = () => { seasons[tourMode] = tour; try { if (tour) localStorage.setItem(tourKey(tourMode), JSON.stringify(tour)); else localStorage.removeItem(tourKey(tourMode)); } catch { /* storage may be off */ } };
function showTour(mode = tourMode) { if (mode !== tourMode) tourNote = ''; tourMode = mode; tour = loadTour(mode); $('menu').style.display = 'none'; $('over').style.display = 'none'; $('tour').style.display = 'flex'; $('tour').scrollTop = 0; renderTour(); }
function recordTourResult(e) {
  if (!game || !game.tour || !tour || tour.done) return;
  const nx = nextMatch(tour); if (!nx) return;
  const won = e.winner === 0, score = scoreLine(), slam = venueById(nx.venue).tournament;
  const r = recordResult(tour, won, score); saveTour();
  if (r.slamOver && r.champion === tour.you) noteTitle(records, isSlamId(nx.venue));
  if (r.done) noteSeason(records, tour);
  tourNote = r.slamOver ? `${r.placing} at the ${slam}. ${r.champion === tour.you ? 'You won the title!' : `${playerById(r.champion).name} took the title.`}` : `You won the ${nx.roundName.toLowerCase()} against ${playerById(nx.opp).name} (${score}).`;
  if (r.done) tourNote += ' That is the season.';
}
function renderTour() {
  const el = $('tourCard'), you = tour ? playerById(tour.you) : null;
  const back = '<button class="big alt" id="tBack" type="button">Back to menu</button>';
  if (!tour) {
    const slams = tourMode === 'slams';
    el.innerHTML = `<h1><small>Calendar year</small>${slams ? 'Grand Slam tour' : 'Career'}</h1><div class="note">${slams ? 'The four slams in one year' : 'A season of eight tournaments'}: at each you play the quarter-final, semi-final and final of an eight-player draw. Ranking points carry over, the seeds follow them, and the season ends with a table. Then play the next year. Progress is saved in this browser. Format and difficulty come from the menu.</div>
      <div class="grid"><label>Your player<select id="tYou">${playerItems().map(([id, t]) => `<option value="${id}" ${id === cfg.you ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label></div>
      <div class="row"><button class="big" id="tStart" type="button">Start the season</button>${back}</div>`;
    $('tStart').onclick = () => { tour = newTour({ you: $('tYou').value, calendar: slams ? 'slams' : 'full' }); tourNote = ''; saveTour(); renderTour(); };
    $('tBack').onclick = toMenu; return;
  }
  const st2 = standings(tour), nx = nextMatch(tour), slamCards = calendarOf(tour).map((id, i) => {
    const v = venueById(id), r = tour.results[i], state2 = r ? esc(r.placing) + ` · +${r.pts}` : i === tour.slam && !tour.done ? 'Up next' : `${pointsFor(id)[3]} to win`;
    return `<div class="slam ${i === tour.slam && !tour.done ? 'now' : ''}"><b>${esc(v.tournament)}</b><span>${esc(v.city)} · ${esc(v.surface)}${isSlamId(id) ? ' · Grand Slam' : ''}</span><em>${state2}</em></div>`;
  }).join('');
  const bv = bracketView(tour), nameOf = (id) => `<span class="${id === tour.you ? 'me' : ''}">${esc(playerById(id).short)}</span>`;
  const bracket = bv ? `<div class="bracket">${bv.map((rnd, r) => `<div><small>${['Quarter-finals', 'Semi-finals', 'Final'][r]}</small>${rnd.map((x) => `<p class="${x.w ? 'done' : ''}">${nameOf(x.a)} <i>v</i> ${nameOf(x.b)}${x.w ? ` <u>→ ${esc(playerById(x.w).short)}</u>` : ''}</p>`).join('') || '<p class="done">…</p>'}</div>`).join('')}</div>` : '';
  const table = `<table class="rank">${st2.map((x) => `<tr class="${x.id === tour.you ? 'me' : ''}"><td>${x.pos}</td><td>${esc(playerById(x.id).name)}</td><td>${x.pts}</td></tr>`).join('')}</table>`;
  let head, actions;
  const name = isSlamTour(tour) ? 'Grand Slam tour' : 'Career';
  if (tour.done) {
    const sum = seasonSummary(tour);
    head = `<h1><small>${tour.year} season complete</small>${sum.calendarSlam ? 'Calendar Grand Slam!' : sum.yearEndNo1 ? 'Year-end No. 1' : `Finished No. ${sum.pos}`}</h1><div class="note">${esc(you.name)}: ${sum.titles} title${sum.titles === 1 ? '' : 's'} (${sum.slams} Grand Slam), ${sum.pts} ranking points. ${sum.calendarSlam ? 'All four slams in one year. A perfect season.' : sum.yearEndNo1 ? 'The top of the table.' : `${esc(playerById(sum.champion).name)} finished on top.`}</div>`;
    actions = `<button class="big" id="tNext" type="button">Play the ${tour.year + 1} season</button><button class="big alt" id="tNew" type="button">${isSlamTour(tour) ? 'New tour' : 'New career'}</button>${back}`;
  } else {
    head = `<h1><small>${tour.year} · ${esc(you.name)}</small>${name}</h1>`;
    actions = `<button class="big" id="tPlay" type="button">Play the ${esc(nx.roundName.toLowerCase())} vs ${esc(playerById(nx.opp).name)} (seed ${nx.oppSeed})</button><button class="big alt" id="tAbandon" type="button">Abandon season</button>${back}`;
  }
  el.innerHTML = `${head}${tourNote ? `<div id="venue">${esc(tourNote)}</div>` : ''}<div class="slams">${slamCards}</div>${bracket}<div class="cols"><div><small class="cap">Ranking</small>${table}</div></div><div class="row">${actions}</div>`;
  $('tBack').onclick = toMenu;
  if ($('tPlay')) $('tPlay').onclick = () => { $('tour').style.display = 'none'; begin({ ...randomGame({ you: tour.you, opp: nx.opp, venue: nx.venue, format: cfg.format }), kind: 'tour', human: 0, mode: 'singles', tour: { slam: nx.slam, round: nx.round, roundName: nx.roundName } }); };
  if ($('tAbandon')) $('tAbandon').onclick = () => { tour = null; tourNote = ''; saveTour(); renderTour(); };
  if ($('tNew')) $('tNew').onclick = () => { tour = null; tourNote = ''; saveTour(); renderTour(); };
  // next year: the same player and calendar, seeded by last season's table
  if ($('tNext')) $('tNext').onclick = () => { tour = newTour({ you: tour.you, year: tour.year + 1, calendar: isSlamTour(tour) ? 'slams' : 'full', seedPoints: tour.points }); tourNote = ''; saveTour(); renderTour(); };
}

// ------------------------------------------------------------ line-call challenges
/** Where the ball mark sits against the nearest line, for the zoomed graphic. */
function markInfo(e) {
  const serve = e.kind === 'fault' || e.kind === 'ace', hW = serve ? COURT.halfW : m.halfX, ax = Math.abs(e.x), az = Math.abs(e.z);
  const dSide = ax - hW, dBase = az - (serve ? COURT.serviceZ : COURT.halfL), side = Math.abs(dSide) <= Math.abs(dBase);
  const mag = Math.min(0.16, Math.abs(side ? dSide : dBase));
  return { kind: e.truthIn ? 'in' : 'out', line: side ? 'side' : 'base', signed: e.truthIn ? -mag : mag, along: 0, mm: e.close * 1000, off: 0 };
}
function onChallenge(e) {
  bc.hideLineCall(); $('chp').classList.remove('show'); $('cap').classList.remove('show'); sound.ping();
  bc.banner(`${nm(e.team).short} challenges`, 'bad', 1500);
  const verdict = () => challengeVerdict(e);
  if (NO_REVIEW || !startReplay(1.1, verdict)) { verdict(); return; }
  director.cut('challengeCam', { at: [e.x, e.z] }); bc.replayTag(true, 'REVIEW');
}
function challengeVerdict(e) {
  const who = nm(e.team), over = e.calledIn !== e.truthIn;
  director.cut('challengeCam', { at: [e.x, e.z] });
  const done = () => { bc.hideBumper(); bc.hideLineCall(); m.resolveReview(); refreshBug(); if (!st.lock) director.cut(over ? playShot(st.camera) : serveCam()); };
  if (NO_REVIEW) { done(); return; }
  scene_({
    block: true, dur: 6.2,
    steps: [
      { at: 0.05, fn: () => { bc.bumper(`<h2>${esc(who.short)} challenges the call</h2><h1>Reviewing</h1>`, 0, 'clear'); sound.sting('open'); } },
      { at: 1.8, fn: () => { bc.hideBumper(); bc.lineCall(markInfo(e), venue); sound.ping(); if (e.close < 0.05) crowd('close', { e: { close: e.close } }); } },
      { at: 3.3, fn: () => { bc.banner(over ? 'Call overruled' : 'Call stands', over ? 'good' : 'bad', 2300); (crowd('verdict', { e: { team: e.team, overturn: over } }), talk('verdict', { team: e.team, overturn: over, truthIn: e.truthIn, close: e.close, left: e.left }, {}, 3200)) || bc.caption(`${e.truthIn ? 'IN' : 'OUT'} by ${Math.round(e.close * 1000)} mm. ${over ? 'The call is overturned.' : `${who.short} loses a challenge.`}`, 2800); } },
    ],
    onEnd: done,
  });
}
/** While a call can be challenged and a person could do it, the prompt says which key. */
function drawChallengePrompt() {
  const el = $('chp'); let show = false;
  if (m && state === 'game' && !st.cutscene && m.phase === 'result' && m.result && m.result.call) {
    const c = m.result.call, humans = m.humans.filter((i) => m.pl[i].team === c.team);
    if (!c.used && humans.length && m.chal[c.team] > 0) { show = true; el.textContent = versus() ? `${c.team === 0 ? 'P1: press X' : 'P2: press Enter'} to challenge` : (isTouch() ? 'Tap here to challenge the call' : 'Press X to challenge the call'); }
  }
  el.classList.toggle('show', show);
}

// ------------------------------------------------------------ the frame
function resize() { renderer.setSize(innerWidth, innerHeight, false); if (post) post.setSize(innerWidth, innerHeight); }
addEventListener('resize', resize); resize();

function simulate(dtSim) {
  if (listOpen && m.drill) { acc = 0; return; }      // the lesson list holds the drill still
  acc += dtSim; let n = 0;
  while (acc >= 1 / 120 && n++ < 24) {
    m.step(); simT += 1 / 120; acc -= 1 / 120; simAdvanced += 1 / 120;
    for (const e of m.drain()) onEvent(e);
    if (m.phase === 'flight') m.pl.forEach((p, i) => { const k = feet.step(i, simT, p.vx, p.vz); if (k) sound.slide(surfaceId(), k); });
    if (rec.recording && recEnd > 0 && simT > recEnd) { markReplayFlags(); rec.end(); recEnd = -1; }
    if (state !== 'game' && state !== 'over') break;
    if (m.phase === 'between' || st.cutscene) { acc = 0; break; }
  }
}
function updateInput() {
  if (!m || m.human < 0) return;
  const on = humanTurn();
  const read = (l, r, u, d) => { let x = 0, y = 0; if (keys.has(l)) x -= 1; if (keys.has(r)) x += 1; if (keys.has(u)) y += 1; if (keys.has(d)) y -= 1; return [x, y]; };
  const fill = (who, x, y) => { const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; } const inp = m.inputs[who]; inp.x = x; inp.y = y; inp.aimX = x; inp.aimY = y; };
  if (versus()) { const p1 = on ? read('a', 'd', 'w', 's') : [0, 0], p2 = on ? read('arrowleft', 'arrowright', 'arrowup', 'arrowdown') : [0, 0]; fill(0, p1[0], p1[1]); fill(1, p2[0], p2[1]); return; }
  let [x, y] = on ? [read('arrowleft', 'arrowright', 'arrowup', 'arrowdown'), read('a', 'd', 'w', 's')].reduce((q, v) => [q[0] + v[0], q[1] + v[1]], [0, 0]) : [0, 0];
  if (on && stick.on) { x = stick.x; y = stick.y; }
  fill(m.human, x, y);
}

const camCtx = () => {
  const b = rplay ? stage.ball.group.position : m ? m.ball : { x: 0, y: 0, z: 0 };
  return { aspect: innerWidth / innerHeight, span: rplay ? sideSpan(plog.hits, rplay.t, b.z) : null, ball: { x: b.x, y: b.y, z: b.z }, flip: m ? humanEnd(m) : 1, srv: m ? m.pl[m.server].end : 1, m, pl: m ? m.pl : [{ x: 0, z: 12, end: 1 }, { x: 0, z: -12, end: -1 }] };
};

function frame(now) {
  pollPad();
  const gap = now - last, raw = FIXED_DT || Math.min(0.1, gap / 1000); last = now;
  if (watching() && state === 'game' && !flying && !paused && !document.hidden && watch.step(gap)) stepDown();
  fpsMeter?.(gap);
  const f = fx.step(raw), tsec = now / 1000;
  if (state === 'menu') {
    if (arena) { showCity(true); director.update(raw, { aspect: innerWidth / innerHeight, ball: { x: 0, y: 0, z: 0 }, flip: 1, srv: 1, m: null, pl: [{ x: 0, z: 12, end: 1 }, { x: 0, z: -12, end: -1 }] }); mood && mood.step(raw, { pressure: 0.3 }); arena.step(now, mood ? mood.v : { a: 0.2, b: 0.1, neutral: 0.15 }, -9, raw, camera, acts.step(raw)); if (arena.rain) arena.rain.update(tsec, camera.position); }
  } else if (m && !paused) {
    if (state === 'game' || state === 'over') {
      runScenes(raw);
      if (cardT > 0 && (cardT -= raw) <= 0) hideNames();
      if (state === 'game' && !st.cutscene) { updateInput(); simulate(f.dt); } else if (state === 'over') simulate(f.dt);
      stage.update(m, st.cutscene && m.phase === 'between' ? raw : f.dt, arena);
      if (splashT >= 0) { splashT += raw; st.lock = true; showCity(reduceMotion); }
      if (!st.cutscene && state === 'game') { st.aspect = innerWidth / innerHeight; chooseShot(director, m, st); }
      if (rec.recording && simAdvanced > 0) { const slot = rec.frame(simAdvanced, flags); if (slot) { capture(nodes, slot); plog.sample(rec.t, m.ball); } flags = 0; simAdvanced = 0; } else { simAdvanced = 0; flags = 0; }
      if (autoReplayAt > 0 && state === 'game' && m.phase === 'result') { autoReplayAt -= raw; if (autoReplayAt <= 0) { autoReplayAt = -1; startReplay(); } }
      else if (autoReplayAt > 0 && m.phase !== 'result') autoReplayAt = -1;
    } else if (state === 'replay' && rplay) { stepReplay(raw); stage.update(m, 0, arena); if (rplay) { apply(nodes, rplay.tmp); stage.redrape(); } }
    director.update(raw, camCtx());
    if (mood) { const wv = mood.step(raw, { pressure: R.leverage(m.sc), allowWave: m.phase === 'ready' && state === 'game' && !st.cutscene }); if (wv) { waveT = 0; waveDur = wv; } }
    if (waveT >= 0) { waveT += raw; if (waveT > waveDur) waveT = -1; }
    // the hush: once the server has had a moment to settle, until the ball is struck
    const hush = state === 'game' && !st.cutscene && (m.phase === 'toss' || (m.phase === 'ready' && m.timer > 0.6));
    sound.hush(hush);
    arena.step(now, mood.v, waveT >= 0 ? -3.14 + (waveT / waveDur) * 6.28 : -9, raw, camera, acts.step(raw, { hush }));
    if (arena.rain) arena.rain.update(tsec, camera.position);
    if (tsec > thunderAt && weather === 'rain') { $('flash').style.opacity = 0.8; setTimeout(() => { $('flash').style.opacity = 0; sound.thunder(); }, 140); thunderAt = tsec + 18 + Math.random() * 30; }
    drawMeter(); drawChallengePrompt();
    if (m.drill) { drillView.update(m, stage, tsec); renderDrill(); }
  }
  const aspect = innerWidth / innerHeight;
  director.apply(camera, aspect);
  if (arena) arena.crowd.uni.uHide.value = nearSeatsHidden(director.name, aspect);
  // under the play camera the big board sits half out of the picture and repeats the score box: it shows in the flyover, cutaways and replays only
  if (arena && arena.board) arena.board.group.visible = !(director.name === 'broadcast' && state === 'game');
  if (arena && arena.scenery) { arena.scenery.group.visible = sceneryT < 2 || !sceneryHidden(director.name); sceneryT++; }   // two frames first, so its shaders are ready when a replay or the flyover needs them
  if (f.shake[0] || f.shake[1]) { camera.position.x += f.shake[0] * 0.08; camera.position.y += f.shake[1] * 0.08; }
  if (f.zoom) { camera.fov *= 1 - f.zoom; camera.updateProjectionMatrix(); }
  if (f.flash) $('flash').style.opacity = Math.max(+($('flash').style.opacity || 0), f.flash * 0.6);
  else if (weather !== 'rain') $('flash').style.opacity = 0;
  { const on = state === 'game' && m && m.human >= 0 && !versus() && !rplay && !st.cutscene && !paused; if (on || aids.mark.visible || aids.tgt.visible || aids.wordT > 0) { camera.updateMatrixWorld(); aids.update(m, camera, level, on, raw); } }
  if (rim.visible) { rim.target.position.set(0, 1, 0); rim.position.set(-camera.position.x, 0, -camera.position.z).setLength(30).setY(14); } // behind the court as the camera sees it
  tickCoach(raw);
  if (tier === 'high') post.render(raw); else renderer.render(scene, camera);
  if (!venueDrawn && arena) { venueDrawn = true; document.body.classList.add('ptg-venue'); }   // the intro may now show the venue behind its logo
  requestAnimationFrame(frame);
}

// `?fps=1`: frame time, tier and pixel ratio on screen, for reading on a real phone
const fpsMeter = params.get('fps') ? (() => {
  const el = document.body.appendChild(document.createElement('div'));
  el.id = 'fps'; el.style.cssText = 'position:fixed;left:50%;bottom:env(safe-area-inset-bottom,0px);transform:translateX(-50%);z-index:99;padding:2px 8px;font:12px/1.4 ui-monospace,monospace;color:#fff;background:rgba(0,0,0,.7);pointer-events:none;white-space:nowrap';
  let n = 0, sum = 0, worst = 0;
  return (ms) => {
    n++; sum += ms; worst = Math.max(worst, ms);
    if (sum < 500) return;
    el.textContent = `${(sum / n).toFixed(1)} ms · worst ${worst.toFixed(0)} · ${tier}${slow ? ' (dropped)' : ''} · ${renderer.getPixelRatio()}x`;
    n = 0; sum = 0; worst = 0;
  };
})() : null;

// ------------------------------------------------------------ boot
const linked = gameFromLink(location.hash);
if (linked) {
  if (linked.you) cfg.you = linked.you; if (linked.opp) cfg.opp = linked.opp; if (linked.venue) cfg.venue = linked.venue; if (linked.format) cfg.format = linked.format;
  $('menuNote').textContent = shareNote({ kind: 'shared', seed: linked.seed, build: linked.build }, BUILD);
  const sh = document.createElement('button'); sh.type = 'button'; sh.id = 'shared'; sh.className = 'tile gold wide'; sh.innerHTML = '<b>Play shared match</b><span>The same match your friend played</span>'; sh.onclick = () => begin({ ...linked, kind: 'shared', human: 0 });
  $('tiles').prepend(sh); $('qm').className = 'tile'; $('qm').querySelector('b').style.fontSize = ''; renderMenu();
}
let splashT = -1, venueDrawn = false;
/** For tools/sceneryhidden.cjs: how many pixels change in this very frame when the scenery round the venue is drawn. */
function sceneryDiff() {
  const g = arena && arena.scenery && arena.scenery.group; if (!g) return -1;
  const gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, was = g.visible;
  const grab = (on) => { g.visible = on; renderer.render(scene, camera); const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; };
  const a = grab(false), c = grab(true); g.visible = was; let n = 0;
  for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - c[i]) + Math.abs(a[i + 1] - c[i + 1]) + Math.abs(a[i + 2] - c[i + 2]) > 6) n++;
  return n;
}
window.__tennis = {
  sceneryDiff,
  get acts() { return acts; },
  comment: (l, ms) => bc.comment(l, ms), hideComment: () => bc.hideComment(), showCoach, get comm() { return comm; },
  aids, drill: startDrill, get level() { return level; }, get tour() { return tour; }, showTour, get records() { return records; }, get m() { return m; }, get state() { return state; }, get tier() { return tier; }, get stage() { return stage; }, get arena() { return arena; }, director, cfg, scenes: () => scenes, camera, scene, bc, sound,
  lock(name, opts) { st.lock = !!name; if (name) director.cut(name, opts); }, start: (o) => begin(o), replay: startReplay, replayCtl, rpPrefs, get rp() { return rplay && { t: rplay.t, hitAt: rplay.hitAt, hold: rplay.hold, shot: director.name, review: rplay.review, plan: rplay.plan }; }, plog,
  until(fn, max = 120 * 900) { let i = 0; if (m) while (i++ < max && !fn(m)) { m.step(); simT += 1 / 120; for (const e of m.drain()) onEvent(e); if (m.phase === 'between' && !st.cutscene) m.resume(); } return i; },
  step(n = 1) { if (m) { for (let i = 0; i < n; i++) { m.step(); simT += 1 / 120; for (const e of m.drain()) onEvent(e); if (m.phase === 'between' && !st.cutscene) m.resume(); } } },
};
renderMenu(); buildPreview(); toMenu();
// offline play: the built game keeps its own files (src/sw.template.js). Not in development, and `?sw=off` leaves it out.
if (import.meta.env.PROD && 'serviceWorker' in navigator && params.get('sw') !== 'off') navigator.serviceWorker.register('./sw.js').catch(() => { /* no offline play here */ });
if (params.get('autostart')) setTimeout(() => $(params.get('autostart') === 'watch' ? 'watch' : 'play').click(), 400);
if (!params.get('autostart') && !params.has('nosplash') && !linked) { splashT = 0; $('watch').click(); playIntro('tennis', () => document.getElementById('splash')?.dispatchEvent(new PointerEvent('pointerup'))); showSplash(() => { sound.init(); sound.setVolume(cfg.volume); splashT = -1; st.lock = false; toMenu(); }); }
requestAnimationFrame(frame);
