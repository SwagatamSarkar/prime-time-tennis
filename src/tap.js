// A browser only sends `click` for the first finger down. With a thumb on the touch stick, a second finger on a button gets pointer events but no
// click, so every click-only button (the tools, the replay bar, the pause and result panels) was dead. This turns that second finger's tap into a click.
// The first finger is left to the browser. No DOM globals: the document is passed in (test/tap.test.js).
export const GHOST_MS = 700;   // a browser that does click for a second finger must not press the button twice

export function secondFingerTaps(doc, now = () => performance.now()) {
  const held = new Map();                       // pointer id -> the button it went down on
  let made = null;                              // the click made here last: { btn, t }
  const buttonOf = (el) => (el && el.closest ? el.closest('button') : null);
  doc.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch' || e.isPrimary) return; const b = buttonOf(e.target); if (b) held.set(e.pointerId, b); }, true);
  doc.addEventListener('pointercancel', (e) => held.delete(e.pointerId), true);  // the finger became a scroll
  doc.addEventListener('pointerup', (e) => {
    const b = held.get(e.pointerId); if (!b) return; held.delete(e.pointerId);
    if (b.disabled || buttonOf(doc.elementFromPoint(e.clientX, e.clientY)) !== b) return;   // slid off: no press
    b.click(); made = { btn: b, t: now() };
  }, true);
  doc.addEventListener('click', (e) => { if (e.isTrusted && made && now() - made.t < GHOST_MS && buttonOf(e.target) === made.btn) { e.stopImmediatePropagation(); e.preventDefault(); made = null; } }, true);
}
