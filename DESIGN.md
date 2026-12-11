---
name: Mikhail Dyuldin
description: One dark page lit by a coronal loop at the edge of a star, switched on like an old TV. Text develops like a print and carries a light CRT colour fringe.
colors:
  bg: "#0d0c0b"
  surface: "#161412"
  ink: "#f1ebe2"
  muted: "#a59c90"
  rule: "#2a2622"
  accent: "#ff9447"
  action: "#f1ebe2"
  ca-red: "rgba(255, 50, 90, 0.55)"
  ca-cyan: "rgba(40, 210, 255, 0.5)"
typography:
  family: "Onest (self-hosted variable, 400 to 600)"
  display: "clamp(44px, 6.4vw, 96px) / 500 / -0.04em / line-height 1"
  title: "clamp(22px, 2vw, 28px) / 500 / -0.02em"
  lede: "clamp(18px, 1.5vw, 21px) / 400, muted"
  body: "18px / 1.55"
  label: "15px / 500, muted"
---

# Design System: Mikhail Dyuldin

Designed with Mikhail in December 2026, replacing the Departures Board look. He wanted it dark and professional, with personality kept to a few physical-media touches: film, a darkroom print, an old CRT.

## World

- **One light for the page.** A coronal loop (vendored `assets/js/fx` runtime, custom effect `coronal-loop`, seed 7) sits in a fixed layer behind everything, so the page never splits into separate sections. The limb of a star comes in from the right edge with arcades of fine glowing threads rising from it, and the left side, where the text sits, stays calm. On narrow screens it is a little dimmer and the calm area is stronger, so the text over it stays readable.
- **The loops are a magnetic field.** They are field lines of a 2D potential field from magnetic poles under the surface, computed per pixel in closed form (threads are contours of the flux function; plasma flows along the scalar potential). The defaults in `effect.js` are Mikhail's own tuning. Tune them live with the panel in the gitignored sketch (`.taste-skill/sketches/a4/tune.html`) and copy the result into the defaults.
- **The star's face.** Granulation (slowly churning Voronoi cells), limb darkening and sunspots, drawn in surface coordinates so they foreshorten toward the limb. The spots sit under the two main poles, where the loops are rooted. `disk`, `granules` and `spots` tune them.
- **Cursor magnet.** `assets/js/magnet.js` puts a small softened dipole at the mouse, so the loops bend around the cursor. It eases in and out, is mouse-only, and is off under reduced motion. A coronal mass ejection triggered by tearing a loop exists in the sketch but is not shipped yet.
- **Old TV switching on.** On load, the light opens from a thin bright line to the full picture (`tv-open`, 950 ms), and its brightness cools over 2.8 s (`tv-cool`). Both animations end with no transform or filter left on the layer.
- **Text develops like a print.** Each `[data-develop]` block starts faint, blurred, warm and overexposed with a wide colour split, then sharpens (`develop`, 1.5 s). Hero blocks wait for the TV to open (about 1 s). Blocks already on screen at load wait for it too. Later blocks develop when they are 20% on screen, staggered by 160 ms.
- **CRT chromatic aberration.** A red fringe to the left and a cyan fringe to the right, at three strengths: headline 1.6px, titles and the closing note 1px, body 0.7px. The primary button carries it as a 2px box-shadow split (3px on hover).
- **Dimming as you read.** A veil of the ground colour fades to 0.45 opacity over the first screen of scroll. Only the veil's opacity changes, so scrolling costs no shader work.

## Performance rules

- The light renders at `maxDpr 0.6` on wide screens (the fix for jittery scrolling) and `maxDpr 1` on narrow ones, where the fine threads looked pixelated at 0.6 and a phone has few enough pixels to afford it.
- Never change shader params on scroll. Use the veil.
- Animations must end with `filter: none` and `transform: none` so the fixed layer isn't re-filtered every frame.

## Layout

- Single column, max width 1280px, gutter `clamp(20px, 5vw, 72px)`.
- Hero: one full screen. Headline, a two-sentence lede, then the button and the plain email address.
- Work: a 1:2 grid with a small muted label on the left and a ruled list on the right (name, place, then two or three sentences). The closing note sits below the list in the same column. Below 860px everything stacks.

## Copy rules

Plain first-person sentences, the way real engineers write their sites. No slogans, no tricolons, no clever section headings. Facts only, following PRODUCT.md.

## Fallbacks

- Reduced motion: no TV, no develop. Text shows at once and the light shows a still frame.
- No JavaScript: text shows as normal (the hiding is gated on `.js`) and the ground is plain dark.
- If the script fails: `.dev-safe` shows all text after 4 s.
- No WebGL: the fx runtime shows its CSS fallback in the same colours.

## Extending

New sections follow the work pattern: a muted label in the left column, content in the right, and `data-develop` on each block. Interactive project demos can sit in the right column as their own blocks.

## Asset versions

GitHub Pages lets browsers cache files for about 10 minutes, so a deploy can take that long to reach someone who visited recently. To make changes show up at once, `site.css`, `site.js`, `magnet.js`, `fx.js` and the coronal-loop effect are loaded with `?v=<version>`. Bump the version in every place it appears whenever any of those files change. `fx.js` must have the same version in `site.js` and in the effect, or the page loads two copies of it. To bump it:

    grep -rl '?v=OLD' index.html privacy.html assets/js | xargs sed -i 's/?v=OLD/?v=NEW/g'

## Legal

`privacy.html` is a short privacy notice: no cookies or tracking, GitHub Pages logs visitor IPs, and emails are used only to reply. The footer names the trademarks the work section mentions and says none of those companies endorse the site.
