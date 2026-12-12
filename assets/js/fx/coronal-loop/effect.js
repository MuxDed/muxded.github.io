// coronal-loop: the edge of a star just off one side of the frame, with arcades of glowing plasma
// loops rising from it, the way a solar telescope sees the limb in extreme ultraviolet. The loops are
// field lines of a magnetic field from poles under the surface, drawn as many fine threads with
// plasma flowing along them, and the cursor carries a small magnet of its own (see ../../magnet.js).
// Written for muxded.github.io on the fx runtime vendored from the design-taste-frontend skill; its
// colour ramp follows that skill's film-light-leak effect, the page's earlier light.
import { shader, color, grainCSS } from '../fx.js?v=20261212d';

const params = {
  intensity: { default: 1.02,  min: 0,    max: 1.6,  step: 0.01 },  // overall exposure
  radius:    { default: 1.98,  min: 0.5,  max: 2,    step: 0.01 },  // the star's radius, in frame heights
  reach:     { default: 0.2, min: -0.2, max: 0.5,  step: 0.01 },  // how far the limb comes into the frame
  loops:     { default: 0.88,    min: 0,    max: 1.5,  step: 0.01 },  // brightness of the loops
  density:   { default: 6.5,  min: 0.5,  max: 20,   step: 0.1 },   // threads per unit of magnetic flux
  streams:   { default: 6,  min: 1,    max: 6,    step: 0.1 },   // density of the fine internal streams
  shear:     { default: 0.8,    min: -2,   max: 2,    step: 0.05 },  // how far the arcade leans
  depth:     { default: 0.032, min: 0.02, max: 0.4,  step: 0.005 }, // how deep the poles sit: deeper gives rounder, smoother loops
  span:      { default: 0.215, min: 0.05, max: 0.6,  step: 0.005 }, // half the distance between the two main poles
  balance:   { default: 0.87, min: 0.3,  max: 1.3,  step: 0.01 },  // strength of the second main pole; below 1 some lines open into a fan
  satellite: { default: 0.3, min: 0,    max: 0.8,  step: 0.01 },  // strength of the smaller pole pair beside the arcade
  wiggle:    { default: 0.009, min: 0,   max: 0.1,  step: 0.001 }, // how much the strands drift apart and bunch
  wiggleScale: { default: 10.7, min: 0.5,   max: 15,   step: 0.1 },   // how quickly that drift changes across strands
  along:     { default: 1.4,  min: 0,    max: 6,    step: 0.1 },   // how quickly a strand's drift changes along its length
  bend:      { default: 0.004, min: 0,   max: 0.04, step: 0.001 }, // slow bend of the whole picture
  width:     { default: 1.55,    min: 0.3,  max: 4,    step: 0.05 },  // thread width
  streamGlow:{ default: 0.99, min: 0,    max: 1.5,  step: 0.01 },  // brightness of the internal streams
  knots:     { default: 0.35,  min: 0,    max: 1.5,  step: 0.01 },  // how blobby the plasma flow is
  cutoff:    { default: 0.62,  min: 0,    max: 6,    step: 0.05 },  // hides weak (outer, open) field lines
  haze:      { default: 0.1, min: 0,    max: 1,    step: 0.01 },  // soft glow of unresolved threads
  moss:      { default: 3.5,  min: 0,    max: 4,    step: 0.05 },  // bright footpoints
  cursor:    { default: 0.02856, min: -0.15, max: 0.15, step: 0.00001 }, // the cursor's own magnet; sign flips it
  cursorSize:{ default: 0.245, min: 0.01, max: 0.3,  step: 0.005 }, // how far the cursor's field spreads
  disk:      { default: 0.54,  min: 0,    max: 5,    step: 0.01 },  // brightness of the star's face
  granules:  { default: 0.45,  min: 0,    max: 1,    step: 0.01 },  // contrast of the boiling surface cells
  granuleSize: { default: 1, min: 0.3, max: 4,    step: 0.05 },  // size of the surface cells
  spots:     { default: 1.04,    min: 0,    max: 1.5,  step: 0.01 },  // darkness of the sunspots under the loops
  spotSize:  { default: 1.05,    min: 0.3,  max: 3,    step: 0.05 },  // size of the sunspots
  mx:        { default: -9,   min: -9,   max: 9,    step: 0.0001 }, // cursor position (set by the page)
  my:        { default: -9,   min: -9,   max: 9,    step: 0.0001 },
  trailX:    { default: -9,   min: -9,   max: 9,    step: 0.0001 },
  trailY:    { default: -9,   min: -9,   max: 9,    step: 0.0001 },
  cpres:     { default: 0,    min: 0,    max: 1,    step: 0.0001 }, // cursor presence, eased in and out
  height:    { default: 0.49, min: 0.1,  max: 0.6,  step: 0.01 },  // tallest loop, in frame heights
  corona:    { default: 0.38, min: 0,    max: 1.2,  step: 0.01 },  // the soft halo around the limb
  flow:      { default: 0.35,    min: 0,    max: 3,    step: 0.05 },  // speed of the plasma along the loops
  grain:     { default: 0.016, min: 0,   max: 0.06, step: 0.002 }, // film grain, kept very light
  calm:      { default: 0.55,  min: 0,    max: 1,    step: 0.01 },  // holds the light back from the text
  calmX:     { default: 0.67,  min: 0,    max: 1,    step: 0.01 },
  calmY:     { default: 0.48,  min: 0,    max: 1,    step: 0.01 },
};

const frag = /* glsl */ `
// The loops are field lines of a real (2D, potential) magnetic field. Magnetic poles sit just under
// the surface, paired like the sunspots of an active region, and the field lines arch from one pole to
// its partner. In 2D every field line is a contour of the flux function A, and the magnetic scalar
// potential P runs along the lines, so plasma can flow along them as P changes. Both have closed forms
// for a line pole, so nothing is simulated step by step: each pixel evaluates the field directly.
//   pole of strength q at x0:  A = q * angle(r),  P = q * log|r|,  r = x - x0
// (the angle is measured so its branch cut points straight down, into the star, where it can't be seen)

vec2 pole(vec2 x, vec2 x0, float q) {
  vec2 r = x - x0;
  return q * vec2(atan(r.x, r.y), 0.5 * log(max(dot(r, r), 1e-6)));   // (A, P)
}
// the active region: a main pair of opposite poles (slightly unequal, so some lines open out into a
// fan, as in real arcades), and a smaller pair beside it. Positions are arc length along the limb and
// depth below it, in frame heights; u_shear leans the arcade by offsetting the pair's depths.
vec2 xm_, trail_;

// Tilted, softened dipole in limb coordinates. Clamp the falloff at the
// outer edge so the pointer can't create a detached loop in empty sky.
float cursorFlux(vec2 x, vec2 source) {
  float reach = max(0.06, u_cursorSize);
  vec2 q = (x - source) / reach;
  float strength = u_cursor * u_cpres * smoothstep(0.0, 0.14, x.y)
                 * (1.0 - smoothstep(0.37, 0.56, source.y));
  return strength * (q.y + 0.43 * q.x + 0.014)
       / (reach * (3.8 * q.x * q.x + 1.32 * q.y * q.y + 0.40));
}
vec2 field(vec2 x) {
  float d = u_depth;
  vec2 f = pole(x, vec2(-u_span + 0.02, -d - 0.02 * u_shear), 1.0);
  f += pole(x, vec2(u_span, -d + 0.02 * u_shear), -u_balance);
  f += pole(x, vec2(u_span + 0.14, -d * 0.4), u_satellite);
  f += pole(x, vec2(u_span + 0.25, -d * 0.4), -u_satellite * 0.87);
  return f;
}
// granulation: bright convection cells parted by dark lanes (distance to the nearest cell edge, F2 - F1)
float cells(vec2 p, float t) {
  vec2 i = floor(p), f = fract(p);
  float d1 = 8.0, d2 = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    vec2 o = fx_hash2(i + g);
    o = 0.5 + 0.4 * sin(t * 0.25 + FX_TAU * o);              // cells slowly churn
    float d = length(g + o - f);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return d2 - d1;
}
// a sunspot: a dark umbra inside a lighter, filamented penumbra. q is the offset from its centre on the
// star's face, already foreshortened, and r its radius
float spot(vec2 q, float r) {
  if (dot(q, q) > 2.56 * r * r) return 0.0;
  float d = length(q) / r + 0.16 * fx_fbm(q * 42.0);
  float fil = 0.75 + 0.25 * sin(atan(q.y, q.x) * 38.0 + 3.0 * fx_noise(q * 60.0));
  float pen = (1.0 - smoothstep(0.85, 1.05, d)) * 0.5 * fil;
  float umb = 1.0 - smoothstep(0.35, 0.5, d);
  // Bright faculae around a dark, irregular core.
  float fringe = (1.0 - smoothstep(0.94, 1.52, d)) * smoothstep(0.55, 1.1, d);
  return min(0.94, pen + umb * 0.58 - fringe * (0.32 + 0.4 * fil));
}
vec2 flat_(vec2 p, vec2 c) { vec2 rel = p - c; return vec2(atan(rel.y, -rel.x) * u_radius, length(rel) - u_radius); }

float band(float x, float width) {
  float d = x / width;
  return exp(-d * d);
}

// A semicircle turned almost edge-on. Its projected half-span is small
// compared with its height. Widen the bundle above the two narrow roots.
float edgeLoop(vec2 x, float center, float span, float height, float lean,
               float depth, float horizon) {
  // Independent, slow changes of height and inclination, pivoting at the feet.
  float clock = u_time * u_flow;
  float swell = fx_noise(vec2(center * 39.0, clock * 0.39));
  height *= 1.0 + 0.145 * swell;
  lean += 0.085 * fx_noise(vec2(center * 23.0, clock * 0.31));
  // Both feet project inside the disk. Only the foreground leg can cross the rim.
  float v = (x.y + depth) / (height + depth);
  // A tilted ribbon with a bowed axis. Its projected width opens up above
  // the closely grouped roots, and the back leg recedes into the glow.
  float bend = v * (1.42 - 0.52 * v);
  float axis = center + 0.11 * depth + lean * (x.y + depth) * (1.52 - 0.52 * bend);
  float width = span * (1.0 + 0.61 * bend);
  float u = (x.x - axis) / width;
  if (v < -0.08 || v > 1.65 || abs(u) > 2.2) return 0.0;
  // In the loop plane the flux from poles at (+/-1, 0) is the angle
  // atan(2v, u² + v² - 1). The unperturbed arch is its pi/2 contour.
  // Estimate distance along the line of sight from the projected span,
  // placing the pointer in front of the arch, closer to its near leg.
  float radius = length(vec2(u, v));
  float reach = height + depth;
  float z = sqrt(max(reach * reach - span * span, 0.0));
  float dz = z * (1.0 - u);
  vec2 r = x - mix(trail_, xm_, smoothstep(-0.7, 0.8, u));
  float soft = u_cursorSize * 0.78;
  float dipole = u_cursor * u_cpres * r.y / (dot(r, r) + dz * dz + soft * soft);
  // Add the dipole angle before projecting back to the strand coordinate.
  // The factor v anchors both roots, even as the crest moves.
  // Limit the tangent smoothly so a strong magnet cannot flip the arch.
  float slope = 2.0 * dipole * inversesqrt(1.0 + 25.0 * dipole * dipole);
  float offset = radius - 1.0 - 2.0 * max(v, 0.0) * slope / (radius + 1.0);
  // Width increases from the anchored feet to the crown. Clamp at the
  // crest so the outer strands stay bounded when the magnet lifts them.
  float rise = smoothstep(0.0, 1.0, v);
  float shell = offset / mix(0.155, 0.135, rise);
  float ripple = fx_noise(vec2(u * 1.6 + center * 11.0, v * 4.5 - clock * 0.95));
  shell += 0.14 * rise * ripple;
  // Stretch small variations in strand spacing around the entire bend.
  // Keep the displacement below the spacing so the layers stay ordered.
  float grouping = fx_noise(vec2(shell * 1.25, center * 13.0 + u * 0.37 - clock * 0.06));
  shell += 0.25 * grouping;
  float flow = fx_noise(vec2(shell * 2.8, u * 0.65 - clock * 0.15));
  float nearLeg = smoothstep(-0.5, 0.6, u);
  float light = (0.30 + 0.70 * nearLeg) * (0.83 + 1.8 * exp(-v * 3.8));
  float visible = smoothstep(-0.002, 0.002, horizon);
  // Give each arch its own stable, uneven set of neighbouring roots.
  float seed = fx_hash(vec2(center, 7.0));
  float left = 1.65 + 0.65 * seed;
  float right = 2.45 - 0.85 * seed;
  float base = (u - 1.0) / 0.155;
  float foot = (2.1 + flow) * band(base, 1.28) * band(v, 0.035)
             + 1.48 * band(base + left, 0.86) * band(v - 0.048, 0.031)
             + 1.12 * band(base - right, 0.73) * band(v + 0.021, 0.024)
             + 0.42 * band(base, 4.2) * band(v, 0.068);
  // Keep the inner and outer layers on opposite sides of the core.
  // Projection already magnifies their separation at the crown.
  float fan = mix(left, 1.17 + 0.51 * u + 0.28 * ripple, rise);
  float rear = mix(right, 1.34 - 0.33 * u + 0.2 * swell, rise);
  float silk = fx_noise(vec2(3.9 * (shell + fan), u - clock * 0.12));
  float threads = fx_noise(vec2(7.5 * shell, u * 0.8 - clock * 0.21));
  float core = band(shell, 0.48) * exp(1.85 * flow + 0.9 * threads);
  // Grazing sightlines pick out a few bright filaments at the turn.
  float tangent = band(u - 0.21, 0.32) * rise;
  float veil = fx_noise(vec2((shell - rear) * 2.4, u * 1.5 + clock * 0.13));
  core += (0.27 + tangent) * band(shell - 0.33, 0.21);
  light *= 1.0 + 0.42 * tangent;
  float layers = 0.61 * band(shell + fan, 0.88) * exp(1.8 * silk)
               + 0.32 * band(shell - rear, 0.86) * exp(2.1 * veil) + 0.13 * band(shell, 2.45);
  // Let the far side dissolve into fine, incomplete strands.
  layers += (1.0 - nearLeg) * band(shell + fan * 0.38, 1.45) * exp(2.1 * threads) * 0.30;
  // Stagger the visible endpoints along the face of the star.
  float start = 0.048 * band(base + left, 1.1) - 0.021 * band(base - right, 1.1);
  visible = mix(visible, smoothstep(start - 0.018, start + 0.012, v), nearLeg);
  float shade = fx_noise(vec2(shell * 0.76 + u, v * 6.0 - clock * 1.5));
  light *= 1.0 + 0.32 * ripple - 0.56 * smoothstep(0.14, 0.50, shade);
  return foot + visible * light * (core + layers) * (1.0 - smoothstep(1.48, 1.65, v));
}

// Skip field and strand evaluation in the dark sky and deep inside the disk.
// Fade the faintest outer threads before the boundary, including under the cursor.
float arcade(vec2 x, float hgt, float t, out float moss) {
  moss = 0.0;
  if (hgt > 0.75 || hgt < -0.10) return 0.0;

  // A local dipole can make neighbouring contours pinch off and
  // rejoin at a saddle. Use the undisturbed strength for emissivity so
  // a field null doesn't extinguish the entire bundle.
  float magnet = cursorFlux(x, xm_);
  float lag = cursorFlux(x, trail_);
  float shear = magnet - lag;

  // the field, and its strength from a finite difference (also gives the threads an even width)
  float e = 0.0015;
  vec2 f0 = field(x);
  float ax = (field(x + vec2(e, 0.0)).x - f0.x) / e;
  float ay = (field(x + vec2(0.0, e)).x - f0.x) / e;
  float B = length(vec2(ax, ay));

  // threads: contours of A, u_density per unit of flux, so stronger field packs them closer. A little
  // slow noise in the flux makes the spacing uneven, the way real strands bunch and part.
  // the drift follows the field itself (across strands by A, along them by P), so strands stay smooth
  float jitter = u_wiggle * fx_fbm(vec2(f0.x * u_wiggleScale, f0.y * u_along + t * 0.02));
  // Noise sampled across flux, stretched along the potential. Fade fine detail
  // where many strands converge within one pixel near the surface.
  // Low-frequency noise across flux lets neighbouring tubes rise together.
  // Advect finer ripples outwards from both feet, leaving the roots anchored.
  float clock = t * u_flow;
  float lift = smoothstep(0.0, 0.25, hgt);
  float heave = fx_noise(vec2(f0.x * 2.8, clock * 0.34));
  float ripple = fx_noise(vec2(f0.x * 6.0 + x.x, hgt * 8.0 - clock * 1.1));
  float flux = f0.x + magnet + jitter + lift * (0.076 * heave + 0.006 * ripple);
  // Near a saddle the flux gradient vanishes. Keep a little emission
  // there, but narrow the lit contour to avoid a solid patch of light.
  float focus = 1.0;
  if (u_cpres > 0.001 && hgt > 0.0 && hgt < 0.65) {
    vec2 grad = vec2(cursorFlux(x + vec2(e, 0.0), xm_),
                     cursorFlux(x + vec2(0.0, e), xm_)) - magnet;
    float ratio = length(vec2(ax, ay) + grad / e) / max(B, 0.001);
    focus = mix(0.42, 1.0, smoothstep(0.06, 0.77, ratio));
  }
  // Vary the density between adjacent groups without introducing kinks.
  float across = (flux + 0.025 * fx_noise(vec2(flux * 14.0, f0.y * 0.36))) * u_density;
  float along = f0.y - t * u_flow * 0.12;
  float resolved = 1.0 - smoothstep(0.25, 0.85, B * u_density * u_streams / u_res.y);
  float veil = fx_noise(vec2(across * 1.9, along * 0.7));
  float silk = fx_noise(vec2(across * u_streams, along * 0.4));
  float fine = fx_noise(vec2(across * u_streams * 2.4 / u_width, along * 0.65));
  float knots = fx_noise(vec2(across, along * 3.0));
  float thread = exp(1.05 * veil + u_streamGlow * resolved * (1.45 * silk + 0.9 * fine)
                     + u_knots * knots) * 0.5;
  // brightest low in the legs, fading toward the tops; only where the field is strong (closed loops)
  float legs = exp(-max(hgt, 0.0) / (0.2 * u_height / 0.26));
  float strong = smoothstep(u_cutoff, u_cutoff * 3.55 + 0.1, B);
  // Light only selected bundles of field lines, with a bright outer arcade.
  float bundle = 0.042 + 0.84 * band(flux - 0.97, 0.065 * focus)
               + 0.62 * band(flux - 1.10, 0.10 * focus) + 0.26 * band(flux - 1.52, 0.15 * focus);
  float L = (thread + 0.20) * sqrt(focus) * bundle * (0.5 + 0.8 * legs) * strong * step(0.0, hgt) * u_loops;
  vec2 roots = mix(vec2(-0.041, 0.026), vec2(0.029, -0.048), smoothstep(-0.15, 0.15, x.x));
  // Trace the low parts of the neighbouring bundles to separate patches
  // on either side of each pole. Their projected crowns keep their own tilt.
  float spread = smoothstep(0.0, 0.42, hgt);
  if (hgt >= 0.0 && strong > 0.0) {
    float outer = flux - magnet + 0.49 * lag + spread * (0.075 + 0.21 * f0.y + 0.012 * ripple);
    float inner = flux - 0.20 * magnet + 0.29 * shear - spread * (0.175 + 0.18 * f0.y - 0.05 * heave);
    if (hgt < 0.23) {
      float low = 1.0 - smoothstep(0.0, 0.23, hgt);
      outer += field(x - vec2(roots.x * low, 0.0)).x - f0.x;
      inner += field(x - vec2(roots.y * low, 0.0)).x - f0.x;
    }
    float fibers = fx_noise(vec2(outer * u_density * u_streams, along * 0.48));
    float crossing = fx_noise(vec2(inner * u_density * u_streams, along * 0.64));
    L += u_loops * strong * (0.73 + 0.27 * spread) * (
         0.50 * band(outer - 0.965, 0.055) * exp(1.85 * fibers)
       + 0.53 * band(inner - 1.09, 0.09) * exp(1.65 * crossing));
  }
  // A second arcade seen at an angle, rooted a little closer together.
  vec2 back = field(vec2(x.x * 1.32 + x.y * 0.59 + 0.016, x.y * 1.15));
  back.x += lag * 0.28;
  float strands = fx_noise(vec2(back.x * 24.0, back.y - t * u_flow * 0.09));
  L += u_loops * step(0.0, hgt) * legs * exp(1.65 * strands)
       * (0.43 * band(back.x - 1.14, 0.08) + 0.28 * band(back.x - 1.63, 0.16));
  if (hgt > 0.0 && hgt < 0.60) {
    float wake = fx_noise(vec2(flux * 13.0 + 3.0 * x.x, hgt * 17.0 - clock * 1.8));
    L *= 1.0 + 0.18 * ripple - 0.55 * smoothstep(0.14, 0.49, wake);
  }
  // A faint, distant sheet stays visible through gaps in the near arch.
  L += u_loops * strong * step(0.0, hgt) * 0.24 * band(flux - magnet - 1.07, 0.21)
     * smoothstep(0.015, 0.14, abs(magnet));
  // Briefly pick out the parting strands as the slower layer catches up.
  L *= 1.0 + 0.36 * smoothstep(0.055, 0.23, abs(shear)) * band(flux - 1.08, 0.30);
  // Each projected arcade samples the magnet in its own plane.
  if (hgt > -0.098 && hgt < 0.55) {
    float depth = min(0.068, u_reach * 0.30);
    L += u_loops * (edgeLoop(x, u_span + 0.099, 0.056, 0.279, 0.205, depth, hgt)
                 + 0.92 * edgeLoop(x, -u_span - 0.043, 0.046, 0.195, -0.105, 0.0, hgt));
  }
  // a soft glow of unresolved threads, following the same field
  L += u_haze * smoothstep(1.0, 8.0, B) * legs * u_loops * step(0.0, hgt);
  // bright, mottled footpoints ("moss") where the strongest field meets the surface
  moss = exp(-abs(hgt) / 0.012) * smoothstep(8.0, 30.0, B) * (0.6 + 0.6 * fx_noise(x * 90.0 + t * 0.05));

  // Scattered light around the two active regions, streaked along the field.
  vec2 root = vec2(abs(x.x - 0.01) - (u_span - 0.01), hgt);
  // Short, open plumes flicker and lengthen independently around the roots.
  float gust = fx_noise(vec2(f0.x * 4.0, clock * 0.72 + x.x * 8.0));
  float rays = fx_fbm(vec2(f0.x * 8.0 + gust * 0.47, hgt * 16.0 - clock * 1.65));
  float patches = 0.55 * band(root.x, 0.016)
                + 0.44 * band(root.x - abs(roots.x), 0.011)
                + 0.38 * band(root.x + abs(roots.y), 0.014);
  if (hgt > 0.0 && hgt < 0.32) {
    // Faint sprays follow the open lines above each active region.
    float brush = fx_noise(vec2(f0.x * 23.0 + gust * 0.33, hgt * 6.0 - clock * 0.72));
    float spray = exp(2.6 * brush + 1.55 * rays - hgt * (15.0 - 4.0 * gust));
    L += 0.55 * u_loops * spray * band(root.x, 0.078 + 0.34 * hgt)
       * (1.0 - smoothstep(0.16, 0.32, hgt));
  }
  moss *= 0.45 + patches;
  moss += (0.31 + patches) * exp(-length(root * vec2(10.0, 21.0 - 11.0 * gust)) + 1.95 * rays)
        * smoothstep(-0.02, 0.004, hgt);
  return L * (1.0 - smoothstep(0.60, 0.75, hgt));
}

void main() {
  vec2 uv = fx_uv();
  vec2 p = fx_p();
  float t = u_time;
  float asp = u_res.x / u_res.y;

  // the star's centre sits beyond the right edge, so only its limb shows
  vec2 c = vec2(0.5 * asp + u_radius - u_reach, -0.115);
  // a very slow, small bend, so the field never looks drawn with a compass
  vec2 w = vec2(fx_fbm(p * 2.0 + vec2(t * 0.015, 1.7)), fx_fbm(p * 2.0 + vec2(4.3, -t * 0.012)));
  vec2 rel = p + w * u_bend - c;
  xm_ = flat_(vec2((u_mx - 0.5) * asp, 0.5 - u_my), c);
  trail_ = u_trailX < -5.0 ? xm_ : flat_(vec2((u_trailX - 0.5) * asp, 0.5 - u_trailY), c);
  float hgt = length(rel) - u_radius;       // height above the limb (negative inside the star)
  float th = atan(rel.y, -rel.x);           // 0 points straight back into the frame
  vec2 x = vec2(th * u_radius, hgt);        // flattened: arc length along the limb, height above it

  // A ragged silhouette at the limb, fading out before the arch.
  hgt += 0.009 * band(hgt, 0.036) * fx_fbm(x * vec2(65.0, 12.0) + t * 0.008);

  float moss;
  float L = arcade(x, hgt, t, moss);

  // the limb: a bright rim, the chromosphere just above it, then a soft, streaky corona
  float above = max(hgt, 0.0);
  float rim = exp(-abs(hgt) / 0.006) * 0.45;
  float on = step(0.0, hgt);
  float chromo = exp(-above / 0.025) * on * 0.38;
  float corona = on * exp(-above / 0.11) * u_corona * (0.75 + 0.5 * fx_noise(vec2(th * 9.0 + u_seed * 0.01, above * 3.0 - t * 0.02)));
  float below = max(-hgt, 0.0);
  // the star's face, in surface coordinates: arc length along the limb, and arc length over the sphere
  // away from the limb. Cells and spots drawn in those coordinates squash toward the edge on screen,
  // as they do on the real Sun, which also darkens toward its limb. The granules churn slowly; the
  // sunspots sit under the two main poles, where the loops are rooted.
  float inside = 0.0;
  if (hgt < 0.0) {
    float phi = acos(clamp(1.0 + hgt / u_radius, 0.0, 1.0));
    float mu = sin(phi);
    vec2 sp = vec2(th * u_radius, phi * u_radius);
    float gran = cells(sp * 48.0 / u_granuleSize, t);
    float g = mix(1.0, 0.62 + 0.6 * smoothstep(0.0, 0.7, gran), u_granules * smoothstep(0.03, 0.2, mu));
    float sup = 0.88 + 0.24 * fx_fbm(sp * 10.0 + u_seed * 0.01);
    // Locate the spots just inside the projected roots. Convert distance
    // from the limb to surface arc length, including on the smaller mobile disk.
    float depth = min(0.068, u_reach * 0.30);
    float arc = u_radius * acos(1.0 - depth / u_radius);
    vec2 q = sp + 0.006 * vec2(sin(sp.y * 64.0), cos(sp.x * 92.0));
    float spots = spot(q - vec2(-u_span + 0.02, arc), 0.079 * u_spotSize);
    float upper = spot(q - vec2(u_span, arc * 0.84), 0.059 * u_spotSize);
    float front = spot(q - vec2(u_span + 0.131, arc + 0.055), 0.055 * u_spotSize);
    float small = spot(q - vec2(-u_span - 0.062, arc * 0.81), 0.033 * u_spotSize);
    spots = max(max(spots, upper), max(front, small)) + min(min(spots, upper), min(front, small));
    float limbDark = 0.8 + 0.2 * pow(mu, 0.5);
    float plage = fx_fbm(sp * vec2(12.0, 18.0) + t * 0.004);
    inside = u_disk * (0.8 + 1.35 * exp(-below / 0.025)) * exp(1.35 * plage) * limbDark * g * sup * max(0.0, 1.0 - spots * u_spots);
  }

  float br = 1.0 + 0.06 * sin(FX_TAU * t / 13.0) + 0.04 * sin(FX_TAU * t / 21.0 + 1.3);
  float m = fx_calm(uv, vec2(u_calmX, u_calmY), 0.3 + 0.55 * u_calm) * u_calm;
  float E = u_intensity * br * (rim + chromo + corona + inside + L + moss * u_moss) * (1.0 - 0.9 * m);
  float H = u_intensity * (exp(-above / 0.3) * 0.45 + L * 0.15) * (1.0 - 0.8 * m);

  float frame = floor(t * 24.0);
  float g = fx_grain(gl_FragCoord.xy, frame);
  E = max(E * (1.0 + g * u_grain * 2.0), 0.0);
  float ee = E / (1.0 + E);

  vec3 col = u_ground;
  col = mix(col, u_halo, clamp(H, 0.0, 1.0) * 0.6);
  col = mix(col, u_deep, smoothstep(0.03, 0.42, ee));
  col = mix(col, u_glow, smoothstep(0.30, 0.70, ee));
  col = mix(col, u_hot, smoothstep(0.60, 0.92, ee));
  col.x += g * u_grain * (1.0 - 0.6 * smoothstep(0.85, 1.0, col.x));

  // A faint rolling exposure band and line noise in the solar signal.
  // Time is frozen by the runtime when reduced motion is requested.
  float row = fx_hash(vec2(floor(gl_FragCoord.y), frame)) - 0.5;
  float sweep = band(uv.y - (fract(t / 16.0) * 1.6 - 0.3), 0.105);
  vec3 signal = fx_rgb(col) * (1.0 + 0.032 * row + 0.055 * sweep);
  fxColor = vec4(fx_dither(signal), 1.0);
}
`;

// the same warm ramp as the fx film-light-leak effect: ground, halo, a red-leaning deep fringe, the glow, a near-white core
function tones(P) {
  const { bg, accent } = P;
  const [Lb] = color.lch(bg);
  let glow = color.adjust(accent, { c: 1.12, h: 8 });
  const [L2, C2, h2] = color.lch(glow);
  const toRed = ((28 - h2 + 540) % 360) - 180;
  const hr = (h2 + Math.sign(toRed) * Math.min(7, Math.abs(toRed)) + 360) % 360;
  const mid = Lb + (L2 - Lb) * 0.5;
  const deep = color.fromLch([mid, Math.min(0.2, C2 * 1.25), hr]);
  const hot = color.fromLch([Math.max(0.95, L2 + 0.06), 0.055, Math.min(h2 + 24, 100)]);
  const [Ld] = color.lab(deep);
  const halo = color.adjust(color.withLightness(deep, Lb + (Ld - Lb) * 0.55), { c: 1.15 });
  return { ground: bg, halo, deep, glow, hot };
}

function uniforms({ palette }) {
  const T = tones(palette);
  return {
    u_ground: color.labVec(T.ground),
    u_halo: color.labVec(T.halo),
    u_deep: color.labVec(T.deep),
    u_glow: color.labVec(T.glow),
    u_hot: color.labVec(T.hot),
  };
}

export default {
  id: 'coronal-loop',
  name: 'Coronal loop',
  family: 'grain',
  params,
  mount(el, { palette, params: given, seed }) {
    return shader(el, {
      frag,
      noiseTile: true,
      schema: params,
      params: given,
      palette,
      seed,
      uniforms,
      fps: 30,
      still: 6,
      fallback: ({ palette: P }) => {
        const T = tones(P);
        return `${grainCSS(0.03, 1)}, radial-gradient(60% 90% at 115% 52%, ${T.hot} 0 36%, ${T.glow} 40%, ${T.deep} 52%, transparent 80%), ${P.bg}`;
      },
    });
  },
};
