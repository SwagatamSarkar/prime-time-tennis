// The tennis sounds on top of the engine's synth: strings and frame, the bounce on each surface, the net, the line judges' calls, the umpire's
// announcement chime and the broadcast stings. Volume, mute, cheers, groans, applause and the crowd bed come from the engine's SoundFX.
import { SoundFX as BaseSoundFX } from '@prime-time/engine/audio/audio.js';

/** The recorded CC0 pack (step F): sound name -> file (or variants) under public/assets/sfx/ (each needs rows in ASSET_MANIFEST.md and CREDITS.md). A name with no loaded file falls back to the synth. */
export const SAMPLE_PACK = {
  hit: ['hit-1.mp3', 'hit-2.mp3', 'hit-3.mp3'], serve: 'serve.mp3', bounce: ['bounce-1.mp3', 'bounce-2.mp3', 'bounce-3.mp3'],
  slide: 'slide.mp3', squeak: ['squeak-1.mp3', 'squeak-2.mp3', 'squeak-3.mp3'],
  bed: 'crowd-bed.mp3', applause: 'applause.mp3', cheer: 'cheer.mp3', gasp: 'gasp.mp3', ooh: 'ooh.mp3', groan: 'groan.mp3',
};
/** One bounce and one slide recording stand for three surfaces: a lowpass (Hz) and a level for each. */
export const SURFACE_TONE = {
  bounce: { hard: { f: 9000, g: 1 }, clay: { f: 2200, g: 0.75 }, grass: { f: 1100, g: 0.6 } },
  slide: { hard: { name: 'squeak', f: 9000, g: 0.35 }, clay: { name: 'slide', f: 7000, g: 0.6 }, grass: { name: 'slide', f: 1500, g: 0.3 } },
};
/** The crowd bed file holds its loop with this much (s) of itself either side, so the MP3 encoder's padding cannot open a gap. */
export const BED = { pad: 0.25, loop: 8, gain: 1.6 };
/** The file for `name` (a list of variants is rotated by `n`), or null when the pack has none. Pure. */
export function sampleFor(pack, name, n = 0) { const v = pack && pack[name]; if (!v) return null; return Array.isArray(v) ? v[Math.abs(n) % v.length] || null : v; }

export class SoundFX extends BaseSoundFX {
  /** Fetch and decode the pack in the background; a file that fails to load is skipped and its sound stays synthesised. */
  loadPack(pack = SAMPLE_PACK, base = './assets/sfx/') {
    this._pack = pack; this._bufs = this._bufs || {}; this._turn = this._turn || {};
    if (!this.ctx) { this._packWant = { pack, base }; return; }
    for (const f of new Set(Object.values(pack).flat())) {
      if (this._bufs[f]) continue;
      fetch(base + f).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status)))).then((b) => this.ctx.decodeAudioData(b))
        .then((buf) => { this._bufs[f] = buf; if (f === pack.bed) this._startBed(buf); }).catch(() => { /* stays synth */ });
    }
  }
  init() { const r = super.init(); if (this._packWant) { const w = this._packWant; this._packWant = null; this.loadPack(w.pack, w.base); } return r; }
  /** Play a loaded sample; true when one played (so the caller can skip the synth). `lowpass` in Hz softens it. */
  _sample(name, gain = 1, lowpass = 0, rate = 1) {
    if (!this.ctx || !this._pack) return false;
    const n = this._turn[name] || 0, f = sampleFor(this._pack, name, n), buf = f && this._bufs[f]; if (!buf) return false;
    this._turn[name] = n + 1;
    const src = this.ctx.createBufferSource(), g = this.ctx.createGain(); src.buffer = buf; src.playbackRate.value = rate; g.gain.value = gain;
    let out = src;
    if (lowpass) { const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = lowpass; src.connect(lp); out = lp; }
    out.connect(g); g.connect(this.master); src.start(); return true;
  }
  /** The recorded murmur, looped under the synth bed: it goes through `crowdGain`, so it follows pressure, suspense and the Crowd setting. */
  _startBed(buf) {
    if (this._bed || !this.crowdGain) return;
    const src = this.ctx.createBufferSource(), g = this.ctx.createGain(); src.buffer = buf; src.loop = true; src.loopStart = BED.pad; src.loopEnd = BED.pad + BED.loop;
    g.gain.value = BED.gain * this._amb() * (this._hush || 1); src.connect(g); g.connect(this.crowdGain); src.start(0, BED.pad); this._bed = g;
  }
  setAmbience(a) { super.setAmbience(a); if (this._bed) this._bed.gain.value = BED.gain * this._amb() * (this._hush || 1); }
  /** The house goes quiet for the serve: the recorded murmur drops to under half, and comes back when the ball is struck. */
  hush(on) {
    const k = on ? 0.45 : 1; if (k === (this._hush || 1)) return;
    this._hush = k; if (this._bed) this._bed.gain.setTargetAtTime(BED.gain * this._amb() * k, this.ctx.currentTime, on ? 0.35 : 0.1);
  }

  /** A racket meeting the ball: q 0..1 is how cleanly (a crisp pock for a good one, a dull frame shot for a poor one); speed in m/s. */
  hit(q = 0.7, speed = 30, serve = false) {
    if (!this.ctx) return;
    // a poor contact is duller and lower; a harder one louder
    if (this._sample(serve ? 'serve' : 'hit', Math.max(0.25, Math.min(1, speed / 40)), q < 0.35 ? 1400 : 2500 + 7000 * q, q < 0.35 ? 0.85 : 1)) return;
    const t = this._t(), k = Math.max(0.1, Math.min(1, q)), v = Math.max(0.3, Math.min(1.3, speed / 35));
    this._noise(t, 0.045, { type: 'bandpass', f: 1800 + 1400 * k, f2: 1100, q: 1.8, gain: (0.16 + 0.3 * k) * v });
    this._tone(t, 0.08, { f: 320 + 260 * k, f2: 170, type: 'triangle', gain: (0.1 + 0.22 * k) * v });
    if (q < 0.35) this._tone(t, 0.06, { f: 900, f2: 700, type: 'square', gain: 0.05 });          // the frame
    if (serve) this._noise(t, 0.14, { type: 'lowpass', f: 1400, f2: 500, q: 0.6, gain: 0.08 });
  }
  /** The ball on the court: harder and brighter on hard courts, a soft thud on clay, a muffled one on grass. */
  bounce(surface = 'hard', vol = 0.7) {
    if (!this.ctx) return;
    const tone = SURFACE_TONE.bounce[surface] || SURFACE_TONE.bounce.hard;
    if (this._sample('bounce', 0.6 * vol * tone.g, tone.f)) return;
    const t = this._t(), P = { hard: [1900, 160, 0.16], clay: [700, 110, 0.11], grass: [500, 90, 0.07] }[surface] || [1500, 140, 0.12];
    this._noise(t, 0.03, { type: 'bandpass', f: P[0], f2: P[0] * 0.6, q: 1.2, gain: P[2] * vol * 1.6 });
    this._tone(t, 0.06, { f: P[1], f2: P[1] * 0.6, gain: P[2] * vol });
  }
  /** A player's feet on a hard stop: a slide on clay, a softer one on grass, a shoe squeak on a hard court. `k` 0..1 is how hard. */
  slide(surface = 'hard', k = 0.7) {
    if (!this.ctx) return;
    const tone = SURFACE_TONE.slide[surface] || SURFACE_TONE.slide.hard;
    if (this._sample(tone.name, tone.g * k, tone.f)) return;
    const t = this._t();
    if (tone.name === 'squeak') this._tone(t, 0.09, { f: 1900, f2: 2400, type: 'triangle', gain: 0.025 * k });
    else this._noise(t, 0.3, { type: 'bandpass', f: surface === 'clay' ? 1600 : 700, f2: 500, q: 0.8, gain: 0.08 * k, attack: 0.04 });
  }
  /** The ball in the net tape, or through the net. */
  net(cord = false) {
    if (!this.ctx) return;
    const t = this._t();
    this._noise(t, cord ? 0.05 : 0.12, { type: 'bandpass', f: cord ? 3200 : 900, f2: 500, q: 1.1, gain: cord ? 0.16 : 0.14 });
    if (cord) this._tone(t, 0.05, { f: 2100, f2: 1600, type: 'triangle', gain: 0.04 });
  }
  /** The ball into a ball kid's hands or off a back wall (a quieter thud). */
  thud(vol = 0.5) { if (!this.ctx) return; const t = this._t(); this._tone(t, 0.09, { f: 120, f2: 60, gain: 0.14 * vol }); this._noise(t, 0.05, { type: 'lowpass', f: 380, q: 0.8, gain: 0.08 * vol }); }
  /** A line judge's shout: "Out!" or "Fault!" (a short two-note bark). */
  lineCall(kind = 'out') {
    if (!this.ctx) return;
    const t = this._t(), f = kind === 'fault' ? 250 : 300;
    this._tone(t, 0.18, { f, f2: f * 0.82, type: 'sawtooth', gain: 0.06 });
    this._tone(t + 0.02, 0.18, { f: f * 1.5, f2: f * 1.2, type: 'triangle', gain: 0.03 });
  }
  /** "Quiet, please": a soft hush from the stands as the server steps up. */
  quiet() { if (!this.ctx) return; const t = this._t(); this._noise(t, 0.5, { type: 'bandpass', f: 3200, f2: 2500, q: 0.9, gain: 0.05, attack: 0.1 }); }
  /** The score announcement: a rising two-note chime. */
  chime() { if (!this.ctx) return; const t = this._t(); [659, 880].forEach((f, i) => this._tone(t + 0.14 * i, 0.4, { f, f2: f, type: 'sine', gain: 0.06, attack: 0.01 })); }
  /** A challenge sting: the electronic ping before the line-call graphic. */
  ping() { if (!this.ctx) return; const t = this._t(); this._tone(t, 0.25, { f: 1480, f2: 1480, type: 'sine', gain: 0.05, attack: 0.005 }); this._tone(t + 0.12, 0.3, { f: 1976, f2: 1976, type: 'sine', gain: 0.045, attack: 0.005 }); }
  /** Rain on the roof or the stands: a looping hiss. Call again with 0 to stop. */
  rain(amount = 0) {
    if (!this.ctx) { this._rainWant = amount; return; }
    const ctx = this.ctx;
    if (!this._rain) {
      const src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1400;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7500;
      const g = ctx.createGain(); g.gain.value = 0; src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(this.master); src.start();
      this._rain = g;
    }
    this._rain.gain.setTargetAtTime(0.11 * amount, ctx.currentTime, 0.4);
  }
  /** The roof motor: a low rumble while the panels slide. */
  roof(on = true) { if (!this.ctx || !on) return; const t = this._t(); this._tone(t, 6.5, { f: 55, f2: 62, type: 'sawtooth', gain: 0.03, attack: 0.8 }); this._noise(t, 6.5, { type: 'lowpass', f: 240, q: 0.7, gain: 0.05, attack: 1 }); }
  /** The broadcast sting that opens and closes a segment. */
  sting(kind = 'open') {
    if (!this.ctx) return;
    const t = this._t();
    this._noise(t, 0.5, { type: 'bandpass', f: 300, f2: 3600, q: 1.1, gain: 0.13, attack: 0.25 });
    [392, 523, 659, 784].forEach((f, i) => this._tone(t + 0.3 + 0.07 * i, 0.9, { f, f2: f, type: 'triangle', gain: kind === 'open' ? 0.08 : 0.06, attack: 0.01 }));
    this._tone(t + 0.3, 0.9, { f: 98, f2: 98, type: 'sine', gain: 0.12 });
  }
  /** A fanfare for the trophy: original brass-like chords, not any known tune. */
  fanfare() {
    if (!this.ctx) return;
    const t = this._t(), chords = [[392, 494, 587], [440, 554, 659], [494, 622, 740], [587, 740, 880]];
    chords.forEach((ch, i) => ch.forEach((f) => this._tone(t + 0.34 * i, i === 3 ? 1.6 : 0.42, { f, f2: f, type: 'sawtooth', gain: 0.032, attack: 0.03 })));
  }
  /** Thunder, for a stormy day. */
  thunder() { if (!this.ctx) return; const t = this._t(); this._noise(t, 1.8, { type: 'lowpass', f: 420, f2: 90, q: 0.7, gain: 0.35, attack: 0.05 }); }
  // The crowd: where a recording has loaded it replaces the synth burst (fewer layers); the engine still sets the crowd level.
  _lift(x, ms) { this.setExcite(x); this._hotUntil = Date.now() + ms; setTimeout(() => this.setExcite(this._base ?? 0.1), ms); }
  cheer(level = 0.5) {
    const v = Math.min(1, level) * (this.ctx ? this._amb() : 0);
    if (v > 0 && this._sample('cheer', 0.85 * v)) { this._lift(0.4 + 0.6 * v, 1800 + 1800 * v); this._clapAt = Date.now() + 1500; return; }
    super.cheer(level);
  }
  /** A round of applause. The recording is not restarted while the last one (or a cheer, which has its own) is still sounding. */
  clap(n = 8, span = 0.9) {
    if (!this.ctx) return;
    const now = Date.now();
    if (now < (this._clapAt || 0)) return;
    if (this._amb() > 0 && this._sample('applause', Math.min(1, 0.2 + n / 12) * this._amb())) { this._clapAt = now + 1500; return; }
    super.clap(n, span);
  }
  gasp() { if (this.ctx && this._amb() > 0 && this._sample('gasp', 0.6 * this._amb())) return; super.gasp(); }
  ooh(level = 0.5) { if (this.ctx && this._amb() > 0 && this._sample('ooh', (0.25 + 0.5 * level) * this._amb())) return; super.ooh(level); }
  groan() { if (this.ctx && this._amb() > 0 && this._sample('groan', 0.65 * this._amb())) { this._lift(0.35, 1500); return; } super.groan(); }
}
