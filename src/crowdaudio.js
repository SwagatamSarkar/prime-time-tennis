// The crowd's sound for a match moment (slice 3.5). Pure: no random, no clock, no audio. `reaction(kind, ctx)` returns a list of steps
// ({ do: 'cheer', v } and so on) that `perform` plays on a SoundFX and a CrowdMood, so main.js has one place instead of ad hoc calls.
// The crowd leans to the human's player: full voice for their points, AWAY_SCALE for the other side's, NEUTRAL_SCALE in watch mode.
export const AWAY_SCALE = 0.55;
export const NEUTRAL_SCALE = 0.85;

/** How loud the crowd is for a moment that favours team `side` (0 or 1); `human` is the human's team, or -1 / null when watching. */
export function sideScale(side, human) {
  if (human === null || human === undefined || human < 0) return NEUTRAL_SCALE;
  return side === human ? 1 : AWAY_SCALE;
}
const q = (v) => Math.round(v * 100) / 100;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const goodMood = (side, big) => (big ? 'big' : 'good') + (side === 0 ? 'A' : 'B');
const standFor = (side, sec) => ({ do: 'stand', who: side === 0 ? 'A' : 'B', sec });

/**
 * kind: 'point' | 'game' | 'set' | 'match' | 'ready' | 'fault' | 'cord' | 'rally' | 'close' | 'verdict' | 'bigserve'
 * ctx: { human, e (the event), lev (0..1 match pressure), flags (pressure flags) }.
 */
export function reaction(kind, ctx = {}) {
  const { human = -1, e = {}, lev = 0.3 } = ctx, push = (a, o) => a.push(o), out = [];
  const heat = 0.85 + 0.3 * clamp01(lev);                        // a tight match gets a louder house
  const loud = (side, v) => q(clamp01(v * sideScale(side, human) * heat));
  switch (kind) {
    case 'point': {
      const w = e.winner, why = e.reason, shots = e.shots || 0;
      if (why === 'double') { push(out, { do: 'groan' }); push(out, { do: 'mood', k: 'groan' }); break; }
      const ace = why === 'ace', big = ace || shots >= 13, win = why === 'winner' || why === 'passed';
      const v = ace ? 0.8 : big ? 0.75 : win ? (shots >= 9 ? 0.55 : 0.4) : 0;
      if (e.flags && e.flags.who === w && (e.flags.matchPoint || e.flags.setPoint)) { /* the deciding point of a set or match is always big */
        push(out, { do: 'cheer', v: loud(w, Math.max(v, 0.7)) }); push(out, { do: 'clap', n: 6, span: 0.9 }); push(out, { do: 'mood', k: goodMood(w, true) }); push(out, standFor(w, 4)); break;
      }
      if (v > 0) push(out, { do: 'cheer', v: loud(w, v) });
      push(out, { do: 'clap', n: big ? 6 : 4, span: big ? 0.9 : 0.6, ...(shots >= 13 ? { show: 3.5 } : {}) });
      push(out, { do: 'mood', k: goodMood(w, big) });
      if (shots >= 13) push(out, { do: 'stand', who: 'all', sec: 3 });
      break;
    }
    case 'game':
      push(out, { do: 'clap', n: 4, span: 0.7 });
      if (e.hold) push(out, { do: 'mood', k: goodMood(e.winner, false) });
      else { push(out, { do: 'cheer', v: loud(e.winner, 0.6) }); push(out, { do: 'mood', k: goodMood(e.winner, true) }); push(out, standFor(e.winner, 2.5)); }
      break;
    case 'set': push(out, { do: 'cheer', v: loud(e.winner, 0.8) }); push(out, { do: 'clap', n: 5, span: 0.8 }); push(out, { do: 'mood', k: goodMood(e.winner, true) }); push(out, standFor(e.winner, 4)); break;
    case 'match': push(out, { do: 'cheer', v: 1 }); push(out, { do: 'mood', k: goodMood(e.winner, true) }); push(out, { do: 'stand', who: 'all', sec: 9 }); push(out, { do: 'clap', n: 8, span: 1.4, show: 8 }); break;
    case 'ready': {
      const f = ctx.flags; if (!f || f.who === null || f.who === undefined) break;
      push(out, { do: 'suspense', sec: f.matchPoint ? 2.6 : f.setPoint ? 2.2 : 1.8 }); push(out, { do: 'mood', k: 'tense' }); break;
    }
    case 'fault': break;                                          // too common for a reaction (Sego, on a phone: too many oohs)
    case 'cord': push(out, { do: 'ooh', v: 0.35 }); break;
    case 'rally': if (e.n >= 9) push(out, { do: 'mood', k: 'tense' }); if (e.n === 16) push(out, { do: 'ooh', v: 0.4 }); break;   // once a rally, not on every later shot
    case 'bigserve': push(out, { do: 'mood', k: 'tense' }); break;
    case 'close': push(out, { do: 'gasp' }); break;                // a line call within 5 cm
    case 'verdict':                                              // e.team challenged; overturned means they were right
      if (e.overturn) { push(out, { do: 'cheer', v: loud(e.team, 0.5) }); push(out, { do: 'clap', n: 3, span: 0.5 }); } else push(out, { do: 'groan' });
      break;
    default: break;
  }
  return out;
}

/** Play steps on `sound` (the SoundFX), `mood` (the CrowdMood) and `acts` (the CrowdActs: what the seated figures do); any may be missing. */
export function perform(steps, sound, mood, acts) {
  for (const s of steps) {
    if (s.do === 'mood') { mood && mood.hit(s.k); continue; }
    if (s.do === 'stand') { acts && acts.stand(s.who, s.sec); continue; }
    if (s.do === 'clap' && acts) acts.clap(s.show ?? s.span + 0.8);
    if (!sound) continue;
    if (s.do === 'cheer') sound.cheer(s.v); else if (s.do === 'clap') sound.clap(s.n, s.span); else if (s.do === 'groan') sound.groan();
    else if (s.do === 'gasp') sound.gasp(); else if (s.do === 'ooh') sound.ooh(s.v); else if (s.do === 'suspense') sound.suspense(s.sec);
  }
}
