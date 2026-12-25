// Which graphics tier runs (step H, 3.8). Pure. A phone stays on Low; a laptop runs Standard unless High was chosen in Settings.
// `?quality=` beats both (the look tools and testing use it).
import { normalizeTier } from '@prime-time/engine/render/quality.js';

export const GRAPHICS = [['standard', 'Standard'], ['high', 'High']];
export const tierFor = ({ url, saved, phone }) => (url ? normalizeTier(url) : phone ? 'low' : saved === 'high' ? 'high' : 'standard');
/** Is the Graphics switch offered? Not on a phone, and not while the address bar fixes the tier. */
export const canChooseGraphics = ({ url, phone }) => !url && !phone;
/** The sun's shadow map per tier: High is twice as fine each way, with a wider soft edge. */
export const sunShadowFor = (tier) => (tier === 'high' ? { w: 2048, h: 4096, radius: 4 } : { w: 1024, h: 2048, radius: 2.5 });
/** High's grade and vignette darken stands and corners (they are the engine's, tuned for a cricket ground), so the exposure is lifted to keep the picture as bright. */
export const exposureLift = (tier, time) => (tier !== 'high' ? 1 : time === 'day' ? 1.12 : 1.22);
/** High's post chain: 1.5 pixels per CSS pixel, smoothed by FXAA. Measured on an Apple M2 at a Retina laptop size: 2x with 4x MSAA took 31 to 34 ms a frame, this takes about 13. */
export const POST_OPTS = { maxRatio: 1.5, samples: 0, fxaa: true };
