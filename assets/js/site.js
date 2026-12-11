// The page's light (a coronal loop at the edge of a star, rendered once behind everything), the veil that dims it
// as you read down, and the text that develops as it comes on screen.
import fx, { config } from './fx/fx.js';
import { attachMagnet } from './magnet.js';

// the light is soft, so it renders well under screen resolution: far less GPU work per frame
config.maxDpr = 0.6;
// on a narrow screen the text spans the full width, so the light reaches in less and stays dimmer
const narrow = matchMedia('(max-width: 700px)').matches;
fx.mount(document.getElementById('leak'), 'coronal-loop', {
  seed: 7,
  params: narrow
    ? { intensity: 0.55, reach: 0.02, height: 0.12, loops: 0.7, calmX: 0.4, calm: 0.85 }
    : {},
}).then(attachMagnet);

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
// Anything on screen while the TV is still switching on waits until the picture is open (~1 s after load).
const tvOn = 1000;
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
document.querySelectorAll('[data-develop]').forEach(el => io.observe(el));
