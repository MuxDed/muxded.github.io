// coronal-loop: the edge of a star just off one side of the frame, with arcades of glowing plasma
// loops rising from it, the way a solar telescope sees the limb in extreme ultraviolet. The loops are
// field lines of a magnetic field from poles under the surface, drawn as many fine threads with
// plasma flowing along them, and the cursor carries a small magnet of its own (see ../../magnet.js).
// Written for muxded.github.io on the fx runtime vendored from the design-taste-frontend skill; its
// colour ramp follows that skill's film-light-leak effect, the page's earlier light.
import { shader, color, grainCSS } from '../fx.js?v=20261211';

const params = {
  intensity: { default: 1.02,  min: 0,    max: 1.6,  step: 0.01 },  // overall exposure
  radius:    { default: 1.98,  min: 0.5,  max: 2,    step: 0.01 },  // the star's radius, in frame heights
  reach:     { default: 0.2, min: -0.2, max: 0.5,  step: 0.01 },  // how far the limb comes into the frame
  loops:     { default: 1.03,    min: 0,    max: 1.5,  step: 0.01 },  // brightness of the loops
  density:   { default: 1.5,  min: 0.5,  max: 20,   step: 0.1 },   // threads per unit of magnetic flux
  streams:   { default: 6,  min: 1,    max: 6,    step: 0.1 },   // density of the fine internal streams
  shear:     { default: 1.15,    min: -2,   max: 2,    step: 0.05 },  // how far the arcade leans
  depth:     { default: 0.045, min: 0.02, max: 0.4,  step: 0.005 }, // how deep the poles sit: deeper gives rounder, smoother loops
  span:      { default: 0.215, min: 0.05, max: 0.6,  step: 0.005 }, // half the distance between the two main poles
  balance:   { default: 0.68, min: 0.3,  max: 1.3,  step: 0.01 },  // strength of the second main pole; below 1 some lines open into a fan
  satellite: { default: 0.47, min: 0,    max: 0.8,  step: 0.01 },  // strength of the smaller pole pair beside the arcade
  wiggle:    { default: 0.042, min: 0,   max: 0.1,  step: 0.001 }, // how much the strands drift apart and bunch
  wiggleScale: { default: 10.7, min: 0.5,   max: 15,   step: 0.1 },   // how quickly that drift changes across strands
  along:     { default: 3.3,  min: 0,    max: 6,    step: 0.1 },   // how quickly a strand's drift changes along its length
  bend:      { default: 0.012, min: 0,   max: 0.04, step: 0.001 }, // slow bend of the whole picture
  width:     { default: 4,    min: 0.3,  max: 4,    step: 0.05 },  // thread width
  streamGlow:{ default: 0.99, min: 0,    max: 1.5,  step: 0.01 },  // brightness of the internal streams
  knots:     { default: 0.63,  min: 0,    max: 1.5,  step: 0.01 },  // how blobby the plasma flow is
  cutoff:    { default: 1.15,  min: 0,    max: 6,    step: 0.05 },  // hides weak (outer, open) field lines
  haze:      { default: 0.59, min: 0,    max: 1,    step: 0.01 },  // soft glow of unresolved threads
  moss:      { default: 2.4,  min: 0,    max: 4,    step: 0.05 },  // bright footpoints
  cursor:    { default: 0.112, min: -0.15, max: 0.15, step: 0.002 }, // the cursor's own magnet; sign flips it
  cursorSize:{ default: 0.245, min: 0.01, max: 0.3,  step: 0.005 }, // how far the cursor's field spreads
  disk:      { default: 2.64,  min: 0,    max: 5,    step: 0.01 },  // brightness of the star's face
  granules:  { default: 0.21,  min: 0,    max: 1,    step: 0.01 },  // contrast of the boiling surface cells
  granuleSize: { default: 1, min: 0.3, max: 4,    step: 0.05 },  // size of the surface cells
  spots:     { default: 0.79,    min: 0,    max: 1.5,  step: 0.01 },  // darkness of the sunspots under the loops
  spotSize:  { default: 1.05,    min: 0.3,  max: 3,    step: 0.05 },  // size of the sunspots
  mx:        { default: -9,   min: -9,   max: 9,    step: 0.0001 }, // cursor position (set by the page)
  my:        { default: -9,   min: -9,   max: 9,    step: 0.0001 },
  cpres:     { default: 0,    min: 0,    max: 1,    step: 0.0001 }, // cursor presence, eased in and out
  height:    { default: 0.49, min: 0.1,  max: 0.6,  step: 0.01 },  // tallest loop, in frame heights
  corona:    { default: 0.83, min: 0,    max: 1.2,  step: 0.01 },  // the soft halo around the limb
  flow:      { default: 1.65,    min: 0,    max: 3,    step: 0.05 },  // speed of the plasma along the loops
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
// the cursor carries a small magnet (a 2D dipole lying along the limb), softened so it never spikes
vec2 xm_;
vec2 field(vec2 x) {
  float d = u_depth;
  vec2 f = pole(x, vec2(-u_span + 0.02, -d - 0.02 * u_shear), 1.0);
  f += pole(x, vec2(u_span, -d + 0.02 * u_shear), -u_balance);
  f += pole(x, vec2(u_span + 0.14, -d * 0.4), u_satellite);
  f += pole(x, vec2(u_span + 0.25, -d * 0.4), -u_satellite * 0.87);
  vec2 r = x - xm_;
  float k = u_cursor * u_cpres / (dot(r, r) + u_cursorSize * u_cursorSize);
  f += k * vec2(r.y, r.x);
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
  float d = length(q) / r;
  float fil = 0.75 + 0.25 * sin(atan(q.y, q.x) * 38.0 + 3.0 * fx_noise(q * 60.0));
  float pen = (1.0 - smoothstep(0.85, 1.05, d)) * 0.5 * fil;
  float umb = 1.0 - smoothstep(0.35, 0.5, d);
  return clamp(pen + umb * 0.45, 0.0, 0.92);
}
vec2 flat_(vec2 p, vec2 c) { vec2 rel = p - c; return vec2(atan(rel.y, -rel.x) * u_radius, length(rel) - u_radius); }

void main() {
  vec2 uv = fx_uv();
  vec2 p = fx_p();
  float t = u_time;
  float asp = u_res.x / u_res.y;

  // the star's centre sits beyond the right edge, so only its limb shows
  vec2 c = vec2(0.5 * asp + u_radius - u_reach, -0.04);
  // a very slow, small bend, so the field never looks drawn with a compass
  vec2 w = vec2(fx_fbm(p * 2.0 + vec2(t * 0.015, 1.7)), fx_fbm(p * 2.0 + vec2(4.3, -t * 0.012)));
  vec2 rel = p + w * u_bend - c;
  xm_ = flat_(vec2((u_mx - 0.5) * asp, 0.5 - u_my), c);
  float hgt = length(rel) - u_radius;       // height above the limb (negative inside the star)
  float th = atan(rel.y, -rel.x);           // 0 points straight back into the frame
  vec2 x = vec2(th * u_radius, hgt);        // flattened: arc length along the limb, height above it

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
  float Bd = max(B * u_density, 1e-3);
  float line = f0.x * u_density + jitter * u_density;
  float idx = floor(line + 0.5);
  float dl = abs(line - idx) / Bd;                           // distance to the nearest thread, in frame units
  float wdt = (0.0014 + 0.0014 * fx_hash(vec2(idx, 3.1))) * u_width;    // thread half-width
  float thread = exp(-(dl * dl) / (wdt * wdt)) + 0.18 * exp(-(dl * dl) / (9.0 * wdt * wdt));
  // threads differ: most faint, a few bright, as in a real arcade
  float pick = fx_hash(vec2(idx, 7.7));
  float amp = 0.35 + 1.4 * pick * pick * pick;
  // plasma flowing along the line: knots that travel as the potential P changes
  float knots = 1.0 - 0.45 * u_knots + u_knots * fx_noise(vec2(f0.y * 3.0 - t * 0.25 * u_flow, idx * 1.37));
  thread *= amp * knots;
  // the finer internal streams inside each loop: a second, denser set of faint threads, flowing faster
  float line2 = (f0.x + jitter * 1.6) * u_density * u_streams;
  float idx2 = floor(line2 + 0.5);
  float dl2 = abs(line2 - idx2) / max(B * u_density * u_streams, 1e-3);
  float w2 = (0.0009 + 0.0007 * fx_hash(vec2(idx2, 1.9))) * u_width;
  float knots2 = 1.0 - 0.6 * u_knots + 1.33 * u_knots * fx_noise(vec2(f0.y * 5.0 - t * 0.45 * u_flow, idx2 * 2.11));
  thread += u_streamGlow * exp(-(dl2 * dl2) / (w2 * w2)) * knots2 * (0.3 + 0.7 * fx_hash(vec2(idx2, 5.3)));
  // brightest low in the legs, fading toward the tops; only where the field is strong (closed loops)
  float legs = exp(-max(hgt, 0.0) / (0.2 * u_height / 0.26));
  float strong = smoothstep(u_cutoff, u_cutoff * 5.0 + 0.1, B);
  float L = thread * (0.35 + 0.65 * legs) * strong * step(0.0, hgt) * u_loops * 1.6;
  // a soft glow of unresolved threads, following the same field
  L += u_haze * smoothstep(1.0, 8.0, B) * legs * u_loops * step(0.0, hgt);
  // bright, mottled footpoints ("moss") where the strongest field meets the surface
  float moss = exp(-abs(hgt) / 0.012) * smoothstep(8.0, 30.0, B) * (0.6 + 0.6 * fx_noise(x * 90.0 + t * 0.05));

  // the limb: a bright rim, the chromosphere just above it, then a soft, streaky corona
  float above = max(hgt, 0.0);
  float rim = exp(-abs(hgt) / 0.006) * 2.2;
  float on = step(0.0, hgt);
  float chromo = exp(-above / 0.025) * on;
  float corona = on * exp(-above / 0.11) * u_corona * (0.75 + 0.5 * fx_noise(vec2(th * 9.0 + u_seed * 0.01, above * 3.0 - t * 0.02)));
  float below = max(-hgt, 0.0);
  // the star's face, in surface coordinates: arc length along the limb, and arc length over the sphere
  // away from the limb. Cells and spots drawn in those coordinates squash toward the edge on screen,
  // as they do on the real Sun, which also darkens toward its limb. The granules churn slowly; the
  // sunspots sit under the two main poles, where the loops are rooted.
  float inside = 0.0;
  if (hgt < 0.0) {
    float rr = length(rel);
    float phi = acos(clamp(rr / u_radius, 0.0, 1.0));
    float mu = sin(phi);
    vec2 sp = vec2(th * u_radius, phi * u_radius);
    float gran = cells(sp * 48.0 / u_granuleSize, t);
    float g = mix(1.0, 0.62 + 0.6 * smoothstep(0.0, 0.7, gran), u_granules * smoothstep(0.03, 0.2, mu));
    float sup = 0.88 + 0.24 * fx_fbm(sp * 10.0 + u_seed * 0.01);
    float spots = spot(sp - vec2(-u_span + 0.02, 0.3), 0.07 * u_spotSize);
    spots = max(spots, spot(sp - vec2(u_span, 0.25), 0.05 * u_spotSize));
    spots = max(spots, spot(sp - vec2(u_span + 0.1, 0.3), 0.022 * u_spotSize));
    float limbDark = 0.4 + 0.6 * pow(mu, 0.5);
    inside = u_disk * (1.0 + 1.2 * exp(-below / 0.015)) * limbDark * g * sup * (1.0 - spots * u_spots);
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

  fxColor = vec4(fx_dither(fx_rgb(col)), 1.0);
}
`;

// the same warm ramp as the fx film-light-leak effect: ground, halo, a red-leaning deep fringe, the glow, a near-white core
function tones(P) {
  const { bg, accent } = P;
  const [Lb] = color.lch(bg);
  let glow = color.adjust(accent, { c: 1.12 });
  const [L2, C2, h2] = color.lch(glow);
  const toRed = ((28 - h2 + 540) % 360) - 180;
  const hr = (h2 + Math.sign(toRed) * Math.min(18, Math.abs(toRed)) + 360) % 360;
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
