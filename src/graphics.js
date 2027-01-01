// Which graphics tier runs. Pure. By default a laptop runs High and a phone Standard, and either steps down once if frames stay slow (High to
// Standard, Standard to Low); an Xbox starts on Low. A tier chosen in Settings is kept as chosen, and `?quality=` beats everything.
import { normalizeTier, autoStep, newAutoState, smooth } from '@prime-time/engine/render/quality.js';

export const GRAPHICS = [['low', 'Low'], ['standard', 'Standard'], ['high', 'High']];
const isTier = (v) => GRAPHICS.some(([id]) => id === v);
export const tierFor = ({ url, chosen, phone, xbox = false, slow = false }) => (url ? normalizeTier(url) : isTier(chosen) ? chosen : xbox ? 'low' : phone ? (slow ? 'low' : 'standard') : slow ? 'standard' : 'high');
/** Is the Graphics switch offered? Not while the address bar fixes the tier. */
export const canChooseGraphics = ({ url }) => !url;
/** The sun's shadow map per tier: High is twice as fine each way. `radius` is the soft edge in texels: about 13 cm on the court on both. */
export const sunShadowFor = (tier) => (tier === 'high' ? { w: 2048, h: 4096, radius: 10 } : { w: 1024, h: 2048, radius: 5 });
/** The warm light behind the players (engine `setBackLight`), by the hour: gentle by day, golden at dusk, the floodlights' own colour at night. */
export const backLightFor = (time, indoor = false) => (indoor ? { color: 0xffd29c, strength: 0.95 } : { day: { color: 0xffc47e, strength: 1.05 }, dusk: { color: 0xffa050, strength: 1.3 }, night: { color: 0xffc88a, strength: 1.1 } }[time] || { strength: 0.8 });   // warm, and strong enough to draw a lit edge between a player and a blue court
/** High's grade and vignette darken stands and corners (they are the engine's, tuned for a cricket ground), so the exposure is lifted to keep the picture as bright. */
export const exposureLift = (tier, time) => (tier !== 'high' ? 1 : time === 'day' ? 1.12 : 1.22);
/** High's post chain: 1.5 pixels per CSS pixel, smoothed by FXAA, so a little softer than Standard on Retina. Measured on an Apple M2 (pass A): 1440x900 takes about 14 ms a frame (2x with FXAA about 16), 1728x1117 about 17 (2x: 21); 2x with 4x MSAA took 31 to 34. */
export const POST_OPTS = { maxRatio: 1.5, samples: 0, fxaa: true };

/** A frame this long is a stall (a tab coming back, a scene being built), not the device's speed: it is left out. */
export const STALL_MS = 250;
/** The first seconds of play after a scene is built compile shaders and upload textures: they are left out too. */
export const WARMUP_S = 3;
/**
 * The frame watch (pass A). `step(ms)` takes one frame of play and returns true, once, when the smoothed frame time has stayed above the engine's
 * limit (20 ms for 4 s): time to step down a tier. It never raises the tier again. `rest()` starts the warm-up over (after a scene is built).
 */
export function makeFrameWatch() {
  let avg = 1000 / 60, warm = 0, state = newAutoState(), done = false;
  return {
    get ms() { return avg; },
    rest() { avg = 1000 / 60; warm = 0; state = newAutoState(); },
    step(ms) {
      if (done || !(ms > 0) || ms > STALL_MS) return false;
      if (warm < WARMUP_S) { warm += ms / 1000; return false; }
      avg = smooth(avg, ms);
      const r = autoStep(state, { dt: ms / 1000, ms: avg, tier: 'standard', ceiling: 'standard' });
      state = r.state; done = r.changed === 'lower';
      return done;
    },
  };
}
