// The cursor's magnet. The cursor carries a small magnet whose field adds to the coronal loops' own,
// so the loops bend around it as it moves. It eases in when the pointer arrives and out when it
// leaves. Mouse only (a touch has no hover), and off under reduced motion.
export function attachMagnet(ctl) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let target = { x: -9, y: -9, on: 0 }, raf = 0, last = 0;
  const cur = { x: -9, y: -9, on: 0 };
  const trail = { x: -9, y: -9 };

  const frame = now => {
    raf = 0;
    const dt = last ? Math.min(80, now - last) : 16;
    last = now;
    if (cur.on === 0) {
      cur.x = trail.x = target.x;
      cur.y = trail.y = target.y;
    }
    // Two relaxation times in milliseconds, independent of display refresh rate.
    const fast = 1 - Math.exp(-dt / 48), slow = 1 - Math.exp(-dt / 175);
    cur.x += (target.x - cur.x) * fast;
    cur.y += (target.y - cur.y) * fast;
    trail.x += (cur.x - trail.x) * slow;
    trail.y += (cur.y - trail.y) * slow;
    cur.on += (target.on - cur.on) * (1 - Math.exp(-dt / 130));
    const settling = Math.abs(target.on - cur.on) > 0.003 ||
      Math.hypot(target.x - cur.x, target.y - cur.y, target.x - trail.x, target.y - trail.y) > 0.0005;
    if (!settling) { cur.on = target.on; last = 0; }
    ctl.set({ mx: cur.x, my: cur.y, trailX: trail.x, trailY: trail.y, cpres: cur.on });
    if (settling) raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    target = { x: e.clientX / innerWidth, y: e.clientY / innerHeight, on: 1 };
    kick();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { target.on = 0; kick(); });
}
