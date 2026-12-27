// Which graphics tier runs (step H, 3.8; pass A). Pure. A phone starts on Standard and drops to Low if frames stay slow; an Xbox stays on Low; a laptop runs
// Standard unless High was chosen in Settings. `?quality=` beats all of it (the look tools and testing use it).
import { normalizeTier, autoStep, newAutoState, smooth } from '@prime-time/engine/render/quality.js';

export const GRAPHICS = [['standard', 'Standard'], ['high', 'High']];
export const tierFor = ({ url, saved, phone, xbox = false, slow = false }) => (url ? normalizeTier(url) : xbox || (phone && slow) ? 'low' : !phone && saved === 'high' ? 'high' : 'standard');
/** Is the Graphics switch offered? Not on a phone, and not while the address bar fixes the tier. */
export const canChooseGraphics = ({ url, phone }) => !url && !phone;
/** The sun's shadow map per tier: High is twice as fine each way, with a wider soft edge. */
export const sunShadowFor = (tier) => (tier === 'high' ? { w: 2048, h: 4096, radius: 4 } : { w: 1024, h: 2048, radius: 2.5 });
/** High's grade and vignette darken stands and corners (they are the engine's, tuned for a cricket ground), so the exposure is lifted to keep the picture as bright. */
export const exposureLift = (tier, time) => (tier !== 'high' ? 1 : time === 'day' ? 1.12 : 1.22);
/** High's post chain: 1.5 pixels per CSS pixel, smoothed by FXAA, so a little softer than Standard on Retina. Measured on an Apple M2 (pass A): 1440x900 takes about 14 ms a frame (2x with FXAA about 16), 1728x1117 about 17 (2x: 21); 2x with 4x MSAA took 31 to 34. */
export const POST_OPTS = { maxRatio: 1.5, samples: 0, fxaa: true };

/** A frame this long is a stall (a tab coming back, a scene being built), not the device's speed: it is left out. */
export const STALL_MS = 250;
/** The first seconds of play after a scene is built compile shaders and upload textures: they are left out too. */
export const WARMUP_S = 3;
/**
 * A phone's frame watch (pass A). `step(ms)` takes one frame of play and returns true, once, when the smoothed frame time has stayed above the engine's
 * limit (20 ms for 4 s): time to drop to Low. It never raises the tier again. `rest()` starts the warm-up over (after a scene is built).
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
