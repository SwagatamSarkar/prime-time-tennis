// Kit contrast (pass C): how far apart two colours look, and which of a player's kits to wear at a venue. Pure: no three.js, no DOM.
const lin = (v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
export function lab(hex) {
  const r = lin((hex >> 16) & 255), g = lin((hex >> 8) & 255), b = lin(hex & 255);
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
/** CIEDE2000 colour difference of two 0xrrggbb colours: about 2 is just visible, 100 is black against white. */
export function deltaE(h1, h2) {
  const [L1, a1, b1] = lab(h1), [L2, a2, b2] = lab(h2), rad = Math.PI / 180;
  const C = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2, G = 0.5 * (1 - Math.sqrt(C ** 7 / (C ** 7 + 25 ** 7)));
  const A1 = (1 + G) * a1, A2 = (1 + G) * a2, C1 = Math.hypot(A1, b1), C2 = Math.hypot(A2, b2);
  const hue = (b, a) => (a === 0 && b === 0 ? 0 : (Math.atan2(b, a) / rad + 360) % 360), h1d = hue(b1, A1), h2d = hue(b2, A2);
  let dh = C1 * C2 === 0 ? 0 : h2d - h1d; if (dh > 180) dh -= 360; else if (dh < -180) dh += 360;
  const dL = L2 - L1, dC = C2 - C1, dH = 2 * Math.sqrt(C1 * C2) * Math.sin(dh / 2 * rad);
  const Lm = (L1 + L2) / 2, Cm = (C1 + C2) / 2;
  let hm = h1d + h2d; if (C1 * C2 !== 0) { if (Math.abs(h1d - h2d) > 180) hm += hm < 360 ? 360 : -360; hm /= 2; }
  const T = 1 - 0.17 * Math.cos((hm - 30) * rad) + 0.24 * Math.cos(2 * hm * rad) + 0.32 * Math.cos((3 * hm + 6) * rad) - 0.2 * Math.cos((4 * hm - 63) * rad);
  const SL = 1 + 0.015 * (Lm - 50) ** 2 / Math.sqrt(20 + (Lm - 50) ** 2), SC = 1 + 0.045 * Cm, SH = 1 + 0.015 * Cm * T;
  const RT = -2 * Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)) * Math.sin(60 * rad * Math.exp(-(((hm - 275) / 25) ** 2)));
  return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH));
}

/** A shirt is clear at a venue when it is this far (deltaE) from both the court and its surround; two teams' shirts must be this far apart. */
export const CLEAR = 25, APART = 20;
export const clearAt = (shirt, venue) => Math.min(deltaE(shirt, venue.look.court), deltaE(shirt, venue.look.surround));
/** For when neither of a player's own kits will do: white and pink stand out on every court. */
const SPARE = [{ kit: 0xf4f4f4, kit2: 0x17233f }, { kit: 0xff5fa2, kit2: 0x17171d }];
/** The kit a player wears at `venue`: their own, else their second, else a spare; `other` is the other team's shirt. */
export function kitAt(look, venue, other = null) {
  const own = { kit: look.kit, kit2: look.kit2 };
  if (venue.whites) return own;   // a dress code: everyone is in white, whatever their colours
  const kits = [own, ...(look.alt ? [look.alt] : []), ...SPARE];
  return kits.find((k) => clearAt(k.kit, venue) >= CLEAR && (other === null || deltaE(k.kit, other) >= APART)) || own;
}
const worn = (p, k) => ({ ...p, look: { ...p.look, ...k } });
/** Both teams' leads dressed for the venue, as copies of the roster entries: the first keeps first choice. */
export function dressedFor(venue, a, b) {
  const first = worn(a, kitAt(a.look, venue));
  return [first, worn(b, kitAt(b.look, venue, first.look.kit))];
}
