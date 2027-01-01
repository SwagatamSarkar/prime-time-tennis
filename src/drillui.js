// The drill's card: which lesson, what to do, how far along, and the buttons (skip, machine, exit). Plain DOM; main.js owns what they do.
import { STEPS, MACHINE_OPTIONS, MACHINE_LABELS } from './drill.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const WHY = { in: 'In', 'serve-in': 'Serve in', rally: 'Rally!', there: 'Good', missed: 'Missed: get to the ball, then swing', out: 'Out: aim inside the lines', net: 'Into the net', timeout: 'Again' };
/** A word for how a rep ended. */
export function repNote(e) {
  if (e.reason.startsWith('fault')) return 'Fault: toss again and hit at the top';
  if (e.reason === 'missed' && e.shots > 2) return `${e.shots} shots. Once more`;
  return WHY[e.reason] || 'Again';
}
const btn = (act, label) => `<button type="button" data-d="${act}">${label}</button>`;

/** The lesson list: every lesson, ticked once passed; picking one plays it on its own. */
export function listHtml(passed = []) {
  return `<small>Lessons · ${passed.length} of ${STEPS.length} passed</small><div class="dlist">${STEPS.map((s, i) => `<button type="button" data-d="go" data-step="${s.id}"${passed.includes(s.id) ? ' class="ok"' : ''}>${i + 1}. ${esc(s.title)}</button>`).join('')}</div><div class="dbtns">${btn('close', 'Back')}${btn('quit', 'Leave tutorial')}</div>`;
}

/** The card's HTML for match `m`. */
export function cardHtml(m, { touch = false, note = '' } = {}) {
  if (m.finished && m.single) return `<small>Lesson done</small><h3>${esc(m.lesson.title)}</h3><div class="dbtns">${btn('list', 'Lessons')}${btn('play', 'Play a match')}${btn('exit', 'Menu')}</div>`;
  if (m.finished) return `<small>Tutorial done</small><h3>You are ready</h3><p>You can move, hit, serve, return, volley and keep score. Also in a match: X challenges a line call, and doubles is under Match setup.</p><div class="dbtns">${btn('play', 'Play a match')}${btn('practice', 'Practice')}${btn('list', 'Lessons')}${btn('exit', 'Menu')}</div>`;
  if (m.drill === 'practice') {
    const c = m.machine, t = m.tally, serve = c.drill === 'serve';
    const what = serve ? `Serve practice. ${touch ? 'Tap a button to toss, tap again at the top.' : 'J, K or L to toss, press again at the top.'}` : [MACHINE_LABELS.pace[c.pace], MACHINE_LABELS.ball[c.ball], MACHINE_LABELS.side[c.side]].map((x, i) => (x === 'Random' ? `random ${['pace', 'spin', 'side'][i]}` : x.toLowerCase())).join(', ');
    const tally = serve ? `${t.in} serve${t.in === 1 ? '' : 's'} in` : `${t.balls} ball${t.balls === 1 ? '' : 's'} · ${t.in} in · ${t.timed} well timed`;
    return `<small>Practice</small><p>${esc(what[0].toUpperCase() + what.slice(1))}</p><p class="dn">${esc(tally)}${note ? ` · ${esc(note)}` : ''}</p><div class="dbtns">${btn('machine', 'Settings')}${btn('exit', 'Exit')}</div>`;
  }
  const L = m.lesson, of = L.goal > 1 ? `${m.count} of ${L.goal}` : '';
  const q = m.question, ask = q ? `<p class="dq">${esc(q.q)}</p><div class="dbtns">${q.a.map((a, i) => btn(`a${i}`, esc(a))).join('')}</div>` : '';
  const tip = !m.passed && m.misses >= 2 ? `<p class="dtip">Tip: ${esc(L.tip)}</p>` : '';
  const said = note || (m.passed ? 'Well done' : '');
  return `<small>Step ${m.stepNo + 1} of ${STEPS.length}</small><h3>${esc(L.title)}${of ? ` <em>${of}</em>` : ''}</h3><p>${esc(touch ? L.touch : L.keys)}</p>${ask}${tip ? `<p class="dtip">${esc(said)} Tip: ${esc(L.tip)}</p>` : `<p class="dn">${esc(said)}</p>`}<div class="dbtns">${btn('skip', 'Skip step')}${btn('list', 'Lessons')}${btn('quit', 'Leave')}</div>`;
}

/** The machine's settings, for the pause panel. */
export function machineHtml(c) {
  const row = (k, label) => `<div class="seg" role="group" aria-label="${label}"><span class="lbl">${label}</span><div>${MACHINE_OPTIONS[k].map((v) => `<button type="button" data-mk="${k}" data-mv="${v}" aria-pressed="${v === c[k]}">${MACHINE_LABELS[k][v]}</button>`).join('')}</div></div>`;
  return row('drill', 'Practise') + (c.drill === 'serve' ? '' : row('pace', 'Pace') + row('side', 'Side') + row('ball', 'Ball'));
}
