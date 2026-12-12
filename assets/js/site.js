// The page's light (a coronal loop at the edge of a star, rendered once behind everything), the veil that dims it
// as you read down, and the text that develops as it comes on screen.
// ?v= is the site's asset version: bump it everywhere it appears (see DESIGN.md) so a deploy reaches
// browsers at once instead of after GitHub Pages' 10-minute cache. fx.js must carry the same version
// here and in the effect, or the page would load two copies of it.
const screenEl = document.getElementById('leak');
const poster = screenEl.querySelector('img');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

async function startSolarFeed() {
  // A single WebP is sufficient for the still view.
  if (reduced.matches && poster.naturalWidth) {
    reduced.addEventListener('change', startSolarFeed, { once: true });
    return;
  }
  const [{ default: fx, config }, { default: coronalLoop }, { attachMagnet }] = await Promise.all([
    import('./fx/fx.js?v=20261212d'),
    import('./fx/coronal-loop/effect.js?v=20261212d'),
    import('./magnet.js?v=20261212d'),
  ]);
  const narrow = matchMedia('(max-width: 700px)').matches;
  config.maxDpr = narrow ? 1 : 0.6;
  const ctl = await fx.mount(screenEl, coronalLoop, {
    seed: 7,
    params: narrow
      ? { intensity: 0.85, radius: 0.96, reach: 0.125, height: 0.2, loops: 1.1, corona: 0.36, disk: 0.62, calm: 0.85, calmX: 0.3, calmY: 0.42 }
      : {},
  });
  attachMagnet(ctl);
}

// the light dims a little as you read down; only the veil's opacity changes, once per frame at most
const veil = document.getElementById('veil');
let queued = false;
const onScroll = () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; veil.style.opacity = (Math.min(1, scrollY / innerHeight) * 0.45).toFixed(3); });
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// each block develops once it is a little way on screen; blocks that arrive together are staggered.
// Time the first text reveal relative to the actual start of the TV opening.
let tvOn;
const io = new IntersectionObserver(entries => {
  let n = 0;
  const wait = Math.max(0, tvOn - performance.now());
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    const el = e.target;
    if (!el.style.getPropertyValue('--d')) el.style.setProperty('--d', `${Math.round(wait + n++ * 160)}ms`);
    el.classList.add('is-developing');
    io.unobserve(el);
  }
}, { threshold: 0.2 });
// Open on the shader's own first frame, then let its canvas fade in over it.
// Only the still and the font are needed to start the intro.
Promise.allSettled([poster.decode(), document.fonts.ready]).then(() => {
  tvOn = performance.now() + 700;
  document.documentElement.classList.add('tv-ready');
  document.querySelectorAll('[data-develop]').forEach(el => io.observe(el));
  startSolarFeed().catch(err => console.warn('Using still solar frame', err));
});
