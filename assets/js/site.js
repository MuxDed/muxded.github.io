// The page's light (a coronal loop at the edge of a star, rendered once behind everything), the veil that dims it
// as you read down, and the text that develops as it comes on screen.
// ?v= is the site's asset version: bump it everywhere it appears (see DESIGN.md) so a deploy reaches
// browsers at once instead of after GitHub Pages' 10-minute cache. fx.js must carry the same version
// here and in the effect, or the page would load two copies of it.
import fx, { config } from './fx/fx.js?v=20261211';
import coronalLoop from './fx/coronal-loop/effect.js?v=20261211';
import { attachMagnet } from './magnet.js?v=20261211';

// on a narrow screen the text spans the full width, so the light stays a little dimmer behind it
const narrow = matchMedia('(max-width: 700px)').matches;
// the loops are fine threads, so they need about one shader pixel per CSS pixel; on a big screen a
// little under that keeps scrolling smooth, and a phone has few enough pixels to afford full detail
config.maxDpr = narrow ? 1 : 0.6;
fx.mount(document.getElementById('leak'), coronalLoop, {
  seed: 7,
  params: narrow
    ? { intensity: 0.85, radius: 0.7, reach: 0.07, height: 0.2, loops: 1.1, corona: 0.6, disk: 3.5, calm: 0.85, calmX: 0.3, calmY: 0.42 }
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
