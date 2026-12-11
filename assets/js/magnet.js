// The cursor's magnet. The cursor carries a small magnet whose field adds to the coronal loops' own,
// so the loops bend around it as it moves. It eases in when the pointer arrives and out when it
// leaves. Mouse only (a touch has no hover), and off under reduced motion.
export function attachMagnet(ctl) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let target = { x: -9, y: -9, on: 0 }, cur = { x: -9, y: -9, on: 0 }, raf = 0;

  const frame = () => {
    raf = 0;
    if (cur.x < -5) { cur.x = target.x; cur.y = target.y; }
    cur.x += (target.x - cur.x) * 0.25; cur.y += (target.y - cur.y) * 0.25; cur.on += (target.on - cur.on) * 0.12;
    ctl.set({ mx: cur.x, my: cur.y, cpres: cur.on });
    const settling = Math.abs(target.on - cur.on) > 0.003 || Math.abs(target.x - cur.x) > 0.0005 || Math.abs(target.y - cur.y) > 0.0005;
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
