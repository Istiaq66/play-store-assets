// Draws each Play Store asset onto a canvas. Every function takes the
// settings `s` and loaded assets `a`, and returns a list of problems
// (empty when the result is clean).
import { fitText } from './text.js';

export const SIZES = {
  icon: [512, 512],
  feature: [1024, 500],
  screenshot: [1080, 1920],
};

// ---------------------------------------------------------------- helpers

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? [...h].map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Mixes `a` toward `b` by `t` (0..1). */
export function mix(a, b, t) {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const c = (x, y) => Math.round(x + (y - x) * t).toString(16).padStart(2, '0');
  return `#${c(r1, r2)}${c(g1, g2)}${c(b1, b2)}`;
}

function font(s, weight, size) {
  return `${weight} ${size}px ${s.fontFamily ? `"${s.fontFamily}", ` : ''}system-ui, sans-serif`;
}

function setType(ctx, s, weight, size, tracking = 0) {
  ctx.font = font(s, weight, size);
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${tracking * size}px`;
}

const measureWith = (ctx, s, weight, tracking) => (size) => {
  setType(ctx, s, weight, size, tracking);
  return (str) => ctx.measureText(str).width;
};

/** Draws `img` scaled to fit inside the box, centred. */
function drawContain(ctx, { img, w, h }, x, y, bw, bh) {
  const k = Math.min(bw / w, bh / h);
  const dw = w * k;
  const dh = h * k;
  ctx.drawImage(img, x + (bw - dw) / 2, y + (bh - dh) / 2, dw, dh);
}

function circle(ctx, cx, cy, r, color) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

/** Upper half of an ellipse plus everything below it: a hill. */
function hill(ctx, cx, cy, rx, ry, bottom, color) {
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, 0);
  ctx.lineTo(cx + rx, bottom);
  ctx.lineTo(cx - rx, bottom);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function withShadow(ctx, color, blur, offsetY, draw) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  ctx.shadowOffsetY = offsetY;
  draw();
  ctx.restore();
}

function rgba(hex, alpha) {
  return `rgba(${hexToRgb(hex).join(',')},${alpha})`;
}

/** A small seeded PRNG (mulberry32), so scattered decorations stay put. */
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Up to `n` seeded points in W×H, kept only where `ok(x, y)`. */
function scatter(seed, n, W, H, ok) {
  const r = rng(seed);
  const pts = [];
  for (let tries = 0; pts.length < n && tries < n * 50; tries++) {
    const x = r() * W;
    const y = r() * H;
    if (ok(x, y)) pts.push({ x, y, k: r(), t: r() });
  }
  return pts;
}

/** A four-pointed star. */
function sparkle(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fillStyle = color;
  ctx.fill();
}

/** A circle with a bite taken out of its upper right. */
function crescent(ctx, cx, cy, r, color) {
  const bx = cx + r * 0.42;
  const by = cy - r * 0.28;
  const br = r * 0.86;
  ctx.save();
  ctx.beginPath();
  ctx.rect(cx - r * 2, cy - r * 2, r * 4, r * 4);
  ctx.moveTo(bx + br, by);
  ctx.arc(bx, by, br, 0, Math.PI * 2);
  ctx.clip('evenodd');
  circle(ctx, cx, cy, r, color);
  ctx.restore();
}

/** A sine wave across the full width, filled down (or up) to `edge`. */
function wave(ctx, W, y, amp, len, phase, edge, color) {
  ctx.beginPath();
  ctx.moveTo(0, edge);
  for (let x = 0; x <= W; x += 8) ctx.lineTo(x, y + amp * Math.sin((x / len) * Math.PI * 2 + phase));
  ctx.lineTo(W, edge);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function glow(ctx, cx, cy, r, color, alpha) {
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
}

/** Concentric outlines, thinning and fading outward. */
function rings(ctx, cx, cy, radii, width, color) {
  ctx.save();
  ctx.strokeStyle = color;
  const base = ctx.globalAlpha;
  radii.forEach((r, i) => {
    ctx.globalAlpha = base * (0.85 - (i * 0.6) / radii.length);
    ctx.lineWidth = width * (1 - (i * 0.5) / radii.length);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.restore();
}

/** A band slanting up to the right; `x` is where its left edge meets `bottom`. */
function slant(ctx, x, width, bottom, run, color) {
  ctx.beginPath();
  ctx.moveTo(x, bottom);
  ctx.lineTo(x + width, bottom);
  ctx.lineTo(x + width + run, 0);
  ctx.lineTo(x + run, 0);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

/** Square grid lines; `fade(x)` (0..1, clamped) scales each column's opacity. */
function gridLines(ctx, W, H, step, color, fade) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  const base = ctx.globalAlpha;
  for (let x = step / 2; x < W; x += step) {
    const f = Math.min(1, Math.max(0, fade(x)));
    if (!f) continue;
    ctx.globalAlpha = base * f;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
    for (let y = step / 2; y < H; y += step) {
      ctx.beginPath();
      ctx.moveTo(x - step / 2, y);
      ctx.lineTo(x + step / 2, y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function confettiPiece(ctx, p, size, colors) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.t * Math.PI);
  ctx.fillStyle = colors[Math.floor(p.t * colors.length)];
  ctx.beginPath();
  if (p.k < 0.4) ctx.arc(0, 0, size * 0.45, 0, Math.PI * 2);
  else if (p.k < 0.75) ctx.roundRect(-size * 0.25, -size * 0.6, size * 0.5, size * 1.2, size * 0.2);
  else {
    ctx.moveTo(0, -size * 0.55);
    ctx.lineTo(size * 0.5, size * 0.4);
    ctx.lineTo(-size * 0.5, size * 0.4);
    ctx.closePath();
  }
  ctx.fill();
  ctx.restore();
}

// ------------------------------------------------------------- background
// Keys match the <option> values of `bgStyle` in index.html. The second
// color is `s.background2`.

export const BACKGROUNDS = {
  solid: 'Solid color',
  linear: 'Top-to-bottom gradient',
  diagonal: 'Diagonal gradient',
  radial: 'Spotlight',
  split: 'Two-tone split',
};

/** Fills the canvas. On wide canvases the split runs down the phone side (`phoneLeft` mirrors it). */
function paintBackground(ctx, s, W, H, phoneLeft = false) {
  const a = s.background;
  const b = s.background2 || mix(a, '#000000', 0.35);
  let fill = a;
  if (s.bgStyle === 'linear' || s.bgStyle === 'diagonal') {
    fill = ctx.createLinearGradient(0, 0, s.bgStyle === 'diagonal' ? W : 0, H);
  } else if (s.bgStyle === 'radial') {
    const r = Math.hypot(W, H) * 0.65;
    fill = ctx.createRadialGradient(W * 0.5, H * 0.3, 0, W * 0.5, H * 0.3, r);
  }
  if (typeof fill !== 'string') {
    fill.addColorStop(0, a);
    fill.addColorStop(1, b);
  }
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, W, H);
  if (s.bgStyle === 'split') {
    ctx.beginPath();
    if (W > H) {
      const at = (x) => (phoneLeft ? W - x : x);
      ctx.moveTo(at(W * 0.7), 0);
      ctx.lineTo(at(W), 0);
      ctx.lineTo(at(W), H);
      ctx.lineTo(at(W * 0.6), H);
    } else {
      ctx.moveTo(0, H * 0.66);
      ctx.lineTo(W, H * 0.5);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
    }
    ctx.closePath();
    ctx.fillStyle = b;
    ctx.fill();
  }
}

// ------------------------------------------------------------ decorations
// Each style may draw on the feature graphic behind the phone (`feature`),
// in front of it (`featureFront`), and on the screenshots (`screenshot`).
// The feature graphic's copy sits left of FEATURE_TEXT_RIGHT, between
// y≈110 and y≈390, and the phone is centred on x=818. On screenshots the
// caption fills the top band. Decorations stay out of both.
// Keys match the <option> values in index.html. Draw through `paintDecor`,
// which resolves `s.decorColor` and applies the intensity.

const FEATURE_TEXT_RIGHT = 640;

function paintDecor(ctx, s, part, geometry, flip = {}) {
  const draw = (DECORATIONS[s.decor] ?? DECORATIONS.none)[part];
  if (!draw) return;
  ctx.save();
  // Layouts that move the copy to the other side mirror the decoration too.
  if (flip.x) ctx.setTransform(-1, 0, 0, 1, geometry.W, 0);
  if (flip.y) ctx.setTransform(1, 0, 0, -1, 0, geometry.H);
  ctx.globalAlpha = s.decorOpacity ?? 1;
  draw(ctx, { ...s, decorColor: s.decorMatchAccent === false ? s.decorColor : s.accent }, geometry);
  ctx.restore();
}

export const DECORATIONS = {
  sunrise: {
    feature(ctx, s) {
      circle(ctx, 790, 400, 150, s.decorColor);
      ctx.save();
      ctx.translate(790, 400);
      ctx.fillStyle = s.decorColor;
      for (const deg of [-60, -30, 0, 30, 60]) {
        ctx.save();
        ctx.rotate((deg * Math.PI) / 180);
        ctx.beginPath();
        ctx.roundRect(-5, -208, 10, 34, 5);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    },
    featureFront(ctx, s, { H }) {
      hill(ctx, 512, 522, 592, 130, H, mix(s.background, '#ffffff', 0.3));
      hill(ctx, 832, 550, 452, 130, H, mix(s.background, '#000000', 0.35));
    },
    screenshot(ctx, s, { W }) {
      circle(ctx, W * 0.87, 0, W * 0.065, s.decorColor);
    },
  },

  circle: {
    feature(ctx, s) {
      circle(ctx, 790, 400, 150, s.decorColor);
    },
    screenshot(ctx, s, { W }) {
      circle(ctx, W * 0.87, 0, W * 0.065, s.decorColor);
    },
  },

  rings: {
    feature(ctx, s, { W, H }) {
      rings(ctx, W, H, [130, 190, 250, 310, 370], 12, s.decorColor);
    },
    screenshot(ctx, s, { W }) {
      rings(ctx, W, 0, [W * 0.07, W * 0.11, W * 0.15], 10, s.decorColor);
    },
  },

  waves: {
    featureFront(ctx, s, { W, H }) {
      wave(ctx, W, 440, 12, 420, 0.5, H, mix(s.background, s.decorColor, 0.45));
      wave(ctx, W, 462, 10, 330, 2.4, H, s.decorColor);
      wave(ctx, W, 482, 7, 260, 4.1, H, mix(s.background, '#000000', 0.3));
    },
    screenshot(ctx, s, { W }) {
      wave(ctx, W, 52, 14, 560, 0.5, 0, mix(s.background, s.decorColor, 0.4));
      wave(ctx, W, 26, 10, 420, 2.4, 0, s.decorColor);
    },
  },

  dots: {
    feature(ctx, s, { W, H }) {
      // Halftone: dots grow toward the right edge.
      ctx.fillStyle = rgba(s.decorColor, 0.7);
      for (let x = FEATURE_TEXT_RIGHT + 11; x < W; x += 22) {
        const r = 1 + 5 * ((x - FEATURE_TEXT_RIGHT) / (W - FEATURE_TEXT_RIGHT));
        for (let y = 11; y < H; y += 22) {
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
    screenshot(ctx, s, { W }) {
      // Halftone triangle in the top-right corner.
      const reach = W * 0.3;
      ctx.fillStyle = rgba(s.decorColor, 0.75);
      for (let x = W - 14; x > W - reach; x -= 28) {
        for (let y = 14; y < reach; y += 28) {
          const d = (W - x + y) / reach;
          if (d >= 1) continue;
          ctx.beginPath();
          ctx.arc(x, y, 1.5 + 6 * (1 - d), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
  },

  glow: {
    feature(ctx, s) {
      glow(ctx, 0, 0, 340, mix(s.background, '#ffffff', 0.5), 0.18);
      glow(ctx, 818, 290, 380, s.decorColor, 0.6);
    },
    screenshot(ctx, s, { W, H }) {
      glow(ctx, W, 0, W * 0.5, s.decorColor, 0.5);
      glow(ctx, 0, H, W * 0.6, s.decorColor, 0.35);
    },
  },

  stripes: {
    feature(ctx, s, { H }) {
      slant(ctx, 560, 150, H, 300, s.decorColor);
      slant(ctx, 736, 26, H, 300, mix(s.background, s.decorColor, 0.5));
      slant(ctx, 790, 10, H, 300, mix(s.background, s.decorColor, 0.5));
    },
    screenshot(ctx, s, { W }) {
      ctx.save();
      ctx.translate(W, 0);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = s.decorColor;
      ctx.fillRect(-W, W * 0.11, W * 2, W * 0.06);
      ctx.fillStyle = mix(s.background, s.decorColor, 0.5);
      ctx.fillRect(-W, W * 0.2, W * 2, W * 0.015);
      ctx.restore();
    },
  },

  confetti: {
    feature(ctx, s, { W, H }) {
      const colors = [s.decorColor, mix(s.decorColor, '#ffffff', 0.45), mix(s.background, '#ffffff', 0.35)];
      const ok = (x, y) => x > FEATURE_TEXT_RIGHT || y < 60 || y > 440;
      for (const p of scatter(7, 36, W, H, ok)) confettiPiece(ctx, p, 14 + p.k * 10, colors);
    },
    screenshot(ctx, s, { W, H, side, band }) {
      const colors = [s.decorColor, mix(s.decorColor, '#ffffff', 0.45), mix(s.background, '#ffffff', 0.35)];
      const ok = (x, y) => y < 64 || (y > band && (x < side - 22 || x > W - side + 22));
      for (const p of scatter(11, 40, W, H, ok)) confettiPiece(ctx, p, 20 + p.k * 14, colors);
    },
  },

  night: {
    feature(ctx, s, { W, H }) {
      const star = mix(s.decorColor, '#ffffff', 0.5);
      const ok = (x, y) => (x > FEATURE_TEXT_RIGHT || y < 100) && Math.hypot(x - 660, y - 70) > 70;
      for (const p of scatter(3, 30, W, H, ok)) {
        if (p.k < 0.5) circle(ctx, p.x, p.y, 1.5 + p.t * 1.5, rgba(star, 0.7));
        else sparkle(ctx, p.x, p.y, 5 + p.t * 7, star);
      }
      crescent(ctx, 660, 70, 38, s.decorColor);
    },
    screenshot(ctx, s, { W, H, side, band }) {
      const star = mix(s.decorColor, '#ffffff', 0.5);
      const [mx, my] = [W * 0.88, 58];
      const ok = (x, y) =>
        (y < 80 || (y > band && (x < side - 16 || x > W - side + 16))) && Math.hypot(x - mx, y - my) > 70;
      for (const p of scatter(5, 34, W, H, ok)) {
        if (p.k < 0.5) circle(ctx, p.x, p.y, 2 + p.t * 2, rgba(star, 0.7));
        else sparkle(ctx, p.x, p.y, 7 + p.t * 9, star);
      }
      crescent(ctx, mx, my, 36, s.decorColor);
    },
  },

  grid: {
    feature(ctx, s, { W, H }) {
      gridLines(ctx, W, H, 40, rgba(s.decorColor, 0.22), (x) => (x - FEATURE_TEXT_RIGHT + 80) / (W - FEATURE_TEXT_RIGHT));
    },
    screenshot(ctx, s, { W, H }) {
      gridLines(ctx, W, H, 72, rgba(s.decorColor, 0.2), () => 1);
    },
  },

  blobs: {
    feature(ctx, s, { W, H }) {
      const light = mix(s.decorColor, '#ffffff', 0.35);
      circle(ctx, W - 40, 60, 170, rgba(s.decorColor, 0.35));
      circle(ctx, W - 160, H + 40, 200, rgba(light, 0.25));
      circle(ctx, 600, H + 10, 90, rgba(s.decorColor, 0.3));
    },
    screenshot(ctx, s, { W, H }) {
      const light = mix(s.decorColor, '#ffffff', 0.35);
      circle(ctx, W * 1.02, H * 0.4, W * 0.38, rgba(s.decorColor, 0.3));
      circle(ctx, -W * 0.05, H * 0.78, W * 0.42, rgba(light, 0.22));
      circle(ctx, W * 0.96, 0, W * 0.16, rgba(s.decorColor, 0.4));
    },
  },

  sparkles: {
    feature(ctx, s, { W, H }) {
      const light = mix(s.decorColor, '#ffffff', 0.3);
      const ok = (x, y) => x > FEATURE_TEXT_RIGHT || y < 90 || y > 420;
      for (const p of scatter(19, 22, W, H, ok)) sparkle(ctx, p.x, p.y, 6 + p.k * 12, p.t < 0.5 ? s.decorColor : light);
    },
    screenshot(ctx, s, { W, H, side, band }) {
      const light = mix(s.decorColor, '#ffffff', 0.3);
      const ok = (x, y) => y < 70 || (y > band && (x < side - 14 || x > W - side + 14));
      for (const p of scatter(23, 26, W, H, ok)) sparkle(ctx, p.x, p.y, 8 + p.k * 16, p.t < 0.5 ? s.decorColor : light);
    },
  },

  none: {},
};

// ------------------------------------------------------------------- icon

export function drawIcon(ctx, s, a) {
  const [W, H] = SIZES.icon;
  const problems = [];
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = s.iconBackground;
  ctx.fillRect(0, 0, W, H);
  const src = a.iconImage ?? a.logo;
  if (!src) return ['add a logo'];
  const pad = W * s.iconPadding;
  const box = W - pad * 2;
  drawContain(ctx, src, pad, pad, box, box);
  if (!src.vector && Math.max(src.w, src.h) < box * 0.9) {
    problems.push(`source image is ${src.w}×${src.h}px, so the icon will look soft; use an SVG or a ${Math.ceil(box)}px+ image`);
  }
  return problems;
}

// -------------------------------------------------------- feature graphic
// Keys match the <option> values of `featureLayout` in index.html.

export const FEATURE_LAYOUTS = {
  phoneRight: 'Copy left, phone right',
  phoneLeft: 'Phone left, copy right',
  twoPhones: 'Copy left, two phones',
  threePhones: 'Copy left, fan of three phones',
  tilted: 'Copy left, tilted phone',
  centered: 'Centered logo and copy, no phone',
};

const FEATURE_PHONE = { w: 236, h: 512, bezel: 9, radius: 34 };

/**
 * A phone at (x, y) on the feature graphic, with `shot` on its screen,
 * turned `deg` and scaled by `k` about its centre.
 */
function featurePhone(ctx, s, shot, x, y, deg = 0, k = 1) {
  const { w, h, bezel, radius } = FEATURE_PHONE;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate((deg * Math.PI) / 180);
  ctx.scale(k, k);
  ctx.translate(-w / 2, -h / 2);
  withShadow(ctx, 'rgba(0,0,0,0.35)', 48, 24, () => {
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, radius);
    ctx.fillStyle = s.frame;
    ctx.fill();
  });
  const sw = w - bezel * 2;
  ctx.beginPath();
  ctx.roundRect(bezel, bezel, sw, h - bezel * 2, radius - bezel + 1);
  ctx.clip();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(bezel, bezel, sw, h - bezel * 2);
  ctx.drawImage(shot.img, bezel, bezel, sw, (sw * shot.h) / shot.w);
  ctx.restore();
}

/** Wraps the tagline's paragraphs to `width` with the current font. */
function wrapTagline(ctx, tagline, width) {
  const lines = [];
  for (const para of (tagline || '').split('\n')) {
    if (!para.trim()) continue;
    let line = '';
    for (const w of para.trim().split(/\s+/)) {
      const next = line ? `${line} ${w}` : w;
      if (ctx.measureText(next).width <= width || !line) line = next;
      else {
        lines.push(line);
        line = w;
      }
    }
    lines.push(line);
  }
  return lines;
}

export function drawFeature(ctx, s, a) {
  const [W, H] = SIZES.feature;
  const problems = [];
  const layout = s.featureLayout in FEATURE_LAYOUTS ? s.featureLayout : 'phoneRight';
  const mirrored = layout === 'phoneLeft';
  const centered = layout === 'centered';
  const n = a.screens.length;
  const index = a.screens[s.featureScreen] ? s.featureScreen : 0;
  const shot = centered ? null : a.screens[index];
  const next = (k) => (n > k ? a.screens[(index + k) % n] : null);
  const phoneTop = s.decor === 'sunrise' ? 58 : 70;

  ctx.clearRect(0, 0, W, H);
  paintBackground(ctx, s, W, H, mirrored);
  // Decorations are laid out for copy on the left; mirror them with the copy.
  // With centred copy only the bottom-edge decorations stay clear of it.
  const decor = (part) => paintDecor(ctx, s, part, { W, H }, { x: mirrored });
  if (!centered) decor('feature');

  if (shot) {
    if (layout === 'twoPhones' && next(1)) {
      featurePhone(ctx, s, next(1), 850, phoneTop + 36);
      featurePhone(ctx, s, shot, 668, phoneTop);
    } else if (layout === 'threePhones' && next(2)) {
      // x is the unscaled phone's left edge; centres sit at 705, 820 and 935.
      const at = (cx) => cx - FEATURE_PHONE.w / 2;
      featurePhone(ctx, s, next(1), at(705), phoneTop + 30, -12, 0.88);
      featurePhone(ctx, s, next(2), at(935), phoneTop + 30, 12, 0.88);
      featurePhone(ctx, s, shot, at(820), phoneTop, 0, 0.88);
    } else if (layout === 'tilted') {
      featurePhone(ctx, s, shot, 730, phoneTop + 20, 12);
    } else {
      featurePhone(ctx, s, shot, mirrored ? W - 700 - FEATURE_PHONE.w : 700, phoneTop);
      if (layout === 'twoPhones') problems.push('add a second screenshot for the two-phone layout');
      if (layout === 'threePhones') problems.push('add three screenshots for the fan layout');
    }
  }

  decor('featureFront');

  const tile = a.logo ? (centered ? 92 : 76) : 0;
  const drawTile = (x, y) => {
    ctx.beginPath();
    ctx.roundRect(x, y, tile, tile, tile * 0.24);
    ctx.fillStyle = s.logoTile;
    ctx.fill();
    drawContain(ctx, a.logo, x + tile * 0.08, y + tile * 0.08, tile * 0.84, tile * 0.84);
  };

  if (centered) {
    const width = 860;
    const name = fitText(s.name || ' ', { max: 64, min: 36, maxWidth: width, maxLines: 1 }, measureWith(ctx, s, 800, -0.02));
    if (!name.fits) problems.push('app name is too long for the feature graphic');
    setType(ctx, s, 500, 30);
    const tag = wrapTagline(ctx, s.tagline, width);
    if (tag.length > 2) problems.push('tagline runs over 2 lines on the centered feature graphic');
    const shownTag = tag.slice(0, 2);
    const nameH = name.size * 1.1;
    const blockH = (tile ? tile + 22 : 0) + nameH + (shownTag.length ? 18 + shownTag.length * 39 : 0);
    let y = Math.round((H - blockH) / 2) - (s.decor === 'sunrise' || s.decor === 'waves' ? 24 : 0);
    if (tile) {
      drawTile((W - tile) / 2, y);
      y += tile + 22;
    }
    ctx.textAlign = 'center';
    setType(ctx, s, 800, name.size, -0.02);
    ctx.fillStyle = s.text;
    ctx.textBaseline = 'middle';
    ctx.fillText(name.lines[0] ?? '', W / 2, y + nameH / 2);
    setType(ctx, s, 500, 30);
    ctx.fillStyle = s.muted;
    ctx.textBaseline = 'top';
    shownTag.forEach((l, i) => ctx.fillText(l, W / 2, y + nameH + 18 + i * 39));
    ctx.textAlign = 'left';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    return problems;
  }

  // Copy block, centred vertically on the side away from the phone.
  // The fan of phones reaches further left, so its copy is narrower.
  const width = !shot ? 880 : layout === 'threePhones' ? 490 : 540;
  const left = shot && mirrored ? W - 72 - width : 72;
  const nameWidth = width - (tile ? tile + 18 : 0);
  const name = fitText(s.name || ' ', { max: 58, min: 34, maxWidth: nameWidth, maxLines: 1 }, measureWith(ctx, s, 800, -0.02));
  if (!name.fits) problems.push('app name is too long for the feature graphic');

  setType(ctx, s, 500, 30);
  const tagLines = wrapTagline(ctx, s.tagline, width);
  if (tagLines.length > 3) problems.push('tagline runs over 3 lines on the feature graphic');
  const shownTag = tagLines.slice(0, 3);

  const rowH = Math.max(tile, name.size * 1.05);
  const blockH = rowH + (shownTag.length ? 26 + shownTag.length * 39 : 0);
  const top = Math.round((H - blockH) / 2);

  if (tile) drawTile(left, top + (rowH - tile) / 2);
  setType(ctx, s, 800, name.size, -0.02);
  ctx.fillStyle = s.text;
  ctx.textBaseline = 'middle';
  ctx.fillText(name.lines[0] ?? '', left + (tile ? tile + 18 : 0), top + rowH / 2);

  setType(ctx, s, 500, 30);
  ctx.fillStyle = s.muted;
  ctx.textBaseline = 'top';
  shownTag.forEach((l, i) => ctx.fillText(l, left, top + rowH + 26 + i * 39));
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

  if (!shot) problems.push('no screenshot: the feature graphic shows text only');
  return problems;
}

// --------------------------------------------------- captioned screenshot
// Keys match the <option> values of `layout` in index.html.

export const SCREEN_LAYOUTS = {
  bleed: 'Caption above, screen runs off the bottom',
  bleedTop: 'Caption below, screen runs off the top',
  deviceBleed: 'Caption above, phone runs off the bottom',
  device: 'Caption above, whole phone',
  tilt: 'Caption above, phone tilted left',
  tiltRight: 'Caption above, phone tilted right',
  deviceBelow: 'Caption below, whole phone',
  fullWidth: 'Caption above, edge-to-edge screen',
};

/** Up to two balanced lines of caption, centred on `cy`. Returns problems. */
function drawCaption(ctx, s, text, { x, width, cy, align }) {
  const max = Math.round(SIZES.screenshot[0] * 0.07);
  const cap = fitText(
    text || ' ',
    { max, min: Math.round(max * 0.6), maxWidth: width, maxLines: 2 },
    measureWith(ctx, s, 800, -0.02),
  );
  setType(ctx, s, 800, cap.size, -0.02);
  ctx.fillStyle = s.text;
  ctx.textBaseline = 'middle';
  ctx.textAlign = align === 'center' ? 'center' : 'left';
  const tx = align === 'center' ? x + width / 2 : x;
  const lh = cap.size * 1.1;
  const firstY = cy - ((cap.lines.length - 1) * lh) / 2;
  cap.lines.forEach((l, i) => ctx.fillText(l, tx, firstY + i * lh));
  ctx.textAlign = 'left';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  return cap.fits ? [] : ['caption is too long to fit on two lines'];
}

/**
 * A phone body around a sw×sh screen at (x, y), with `shot` drawn on the
 * screen from the top (cropped at the bottom when the screen is shorter).
 * `fillH` scales the shot up, cropping its sides, until it covers that height.
 */
function devicePhone(ctx, s, shot, x, y, sw, sh, bezel, radius, fillH = 0) {
  withShadow(ctx, 'rgba(0,0,0,0.35)', 70, 24, () => {
    ctx.beginPath();
    ctx.roundRect(x - bezel, y - bezel, sw + bezel * 2, sh + bezel * 2, radius + bezel);
    ctx.fillStyle = s.frame;
    ctx.fill();
  });
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, sw, sh, radius);
  ctx.clip();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, sw, sh);
  const dw = Math.max(sw, (fillH * shot.w) / shot.h);
  ctx.drawImage(shot.img, x + (sw - dw) / 2, y, dw, (dw * shot.h) / shot.w);
  ctx.restore();
  // Punch-hole camera.
  circle(ctx, x + sw / 2, y + sw * 0.04, sw * 0.014, s.frame);
}

export function drawScreenshot(ctx, s, shot) {
  const [W, H] = SIZES.screenshot;
  const problems = [];
  const layout = s.layout in SCREEN_LAYOUTS ? s.layout : 'bleed';
  const side = Math.round(W * 0.0926);
  const band = Math.round(H * 0.185);
  const radius = W * 0.044;
  const imgH = (w) => (w * shot.h) / shot.w;
  // Screens taller than about 9:20 are cropped to that in a whole phone.
  const aspect = Math.min(shot.h / shot.w, 2.2);

  const captionBelow = layout === 'bleedTop' || layout === 'deviceBelow';

  ctx.clearRect(0, 0, W, H);
  paintBackground(ctx, s, W, H);
  // Decorations are laid out for a caption on top; flip them with it.
  paintDecor(ctx, s, 'screenshot', { W, H, side, band }, { y: captionBelow });

  const caption = (cy) =>
    problems.push(...drawCaption(ctx, s, shot.caption, { x: side, width: W - side * 2, cy, align: s.captionAlign }));
  let sw;

  if (layout === 'bleed' || layout === 'bleedTop') {
    // Screen runs off one edge; only the corners facing the caption are rounded.
    sw = W - side * 2;
    const atTop = layout === 'bleedTop';
    const frameH = H - band;
    const path = () => {
      ctx.beginPath();
      if (atTop) ctx.roundRect(side, -1, sw, frameH + 1, [0, 0, radius, radius]);
      else ctx.roundRect(side, band, sw, Math.max(imgH(sw), frameH), [radius, radius, 0, 0]);
    };
    withShadow(ctx, 'rgba(0,0,0,0.3)', 60, atTop ? 10 : -10, () => {
      path();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    });
    ctx.save();
    path();
    ctx.clip();
    ctx.drawImage(shot.img, side, atTop ? 0 : band, sw, imgH(sw));
    ctx.restore();
    caption(atTop ? H - band / 2 : band / 2);
    if (imgH(sw) < frameH - 2) problems.push('screenshot is shorter than the frame; the end will show white');
  } else if (layout === 'deviceBleed') {
    const bezel = Math.round(W * 0.022);
    sw = W - side * 2 - bezel * 2;
    const y = band + bezel;
    // Shots down to 9:16 are scaled to reach the bottom edge, losing a sliver at the sides.
    const fillH = H - y;
    devicePhone(ctx, s, shot, side + bezel, y, sw, fillH + W * 0.2, bezel, W * 0.06, fillH);
    caption(band / 2);
    if ((fillH * shot.w) / shot.h > sw * 1.1) problems.push('screenshot is wide for this layout; its sides will be cropped');
  } else if (layout === 'device' || layout === 'deviceBelow') {
    const bezel = Math.round(W * 0.022);
    const top = captionBelow ? 64 + bezel : band + bezel;
    const room = H - band - 64 - bezel * 2;
    sw = Math.min(W - side * 2 - bezel * 2, room / aspect);
    const sh = sw * aspect;
    devicePhone(ctx, s, shot, (W - sw) / 2, top + (room - sh) / 2, sw, sh, bezel, sw * 0.075);
    caption(captionBelow ? H - band / 2 : band / 2);
  } else if (layout === 'fullWidth') {
    // The screen spans the whole width, square-cornered, and runs off the bottom.
    sw = W;
    withShadow(ctx, 'rgba(0,0,0,0.3)', 50, -8, () => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, band, W, H - band);
    });
    ctx.drawImage(shot.img, 0, band, sw, imgH(sw));
    caption(band / 2);
    if (band + imgH(sw) < H - 2) problems.push('screenshot is shorter than the frame; the bottom will show white');
  } else {
    // Tilted phone, rotated about its centre and allowed to run off the bottom.
    const right = layout === 'tiltRight';
    const bezel = Math.round(W * 0.02);
    sw = W * 0.66;
    const sh = sw * aspect;
    ctx.save();
    ctx.translate(W * (right ? 0.47 : 0.53), band + 90 + sh / 2);
    ctx.rotate(((right ? 8 : -8) * Math.PI) / 180);
    devicePhone(ctx, s, shot, -sw / 2, -sh / 2, sw, sh, bezel, sw * 0.075);
    ctx.restore();
    caption(band / 2);
  }

  if (shot.w < sw * 0.9) problems.push(`screenshot is only ${shot.w}px wide and will look soft; capture at 1080px or wider`);
  return problems;
}
