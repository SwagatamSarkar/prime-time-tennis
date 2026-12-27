// The commentary card must never cover the player at the near end: not head, legs or feet, wherever they stand. Rather than wait for the player to
// stand in the worst place, this projects the whole near half of the doubles court (ground to head height, out to the camera's near edge) with the
// live camera and looks for any of those points under the card. The card must be up when it is called. Returns null, or how much is covered.
module.exports = async function cardCoversCourt(page, id = 'cap', what = 'the commentary card', hint = '') {
  return page.evaluate(([id, what, hint]) => {
    if (hint) window.__tennis.showCoach(hint);   // in the same step: the frame loop takes a forced hint down again
    const T = window.__tennis, cam = T.camera, m = T.m, el = document.getElementById(id), c = el.getBoundingClientRect();
    if (!el.classList.contains('show') || !c.width) return what + ' is not showing';
    cam.updateMatrixWorld();
    const end = Math.sign(m.pl[m.human].z) || 1, v = cam.position.clone();
    let n = 0;
    for (let x = -5.49; x <= 5.5; x += 0.25) for (let z = 0.5; z <= 13.6; z += 0.25) for (const y of [0, 0.5, 1, 1.5, 1.9]) {
      v.set(x, y, z * end).project(cam);
      const sx = (v.x * 0.5 + 0.5) * innerWidth, sy = (0.5 - v.y * 0.5) * innerHeight;
      if (sx > c.left && sx < c.right && sy > c.top && sy < c.bottom) n++;
    }
    return n ? `${what} covers the near half of the court (${n} points; card ${Math.round(c.left)},${Math.round(c.top)} to ${Math.round(c.right)},${Math.round(c.bottom)})` : null;
  }, [id, what, hint]);
};
