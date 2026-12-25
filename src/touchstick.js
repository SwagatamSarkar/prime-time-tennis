// The touch stick's maths (pure): it starts wherever the thumb lands, and its centre follows a thumb that runs past the edge, so turning back is immediate.
export const STICK_R = 48;       // CSS px from the centre to full speed
export const STICK_DEAD = 0.12;  // a resting thumb does not move the player

export function stickDown(x, y) { return { ox: x, oy: y, x: 0, y: 0 }; }
/** Returns the new state; `x` is right and `y` is up, both -1 to 1. */
export function stickMove(s, px, py, r = STICK_R) {
  let { ox, oy } = s; const dx = px - ox, dy = py - oy, d = Math.hypot(dx, dy);
  if (d > r) { ox += dx / d * (d - r); oy += dy / d * (d - r); }
  const k = Math.min(1, d / r), m = k <= STICK_DEAD ? 0 : (k - STICK_DEAD) / (1 - STICK_DEAD);
  return { ox, oy, x: m ? dx / d * m : 0, y: m ? -dy / d * m : 0 };
}
