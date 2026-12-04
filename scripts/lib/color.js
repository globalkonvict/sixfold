// Color math for the generator and the checks: parse, mix, composite, WCAG contrast, OKLab distance, CVD simulation.

/** '#rgb' | '#rrggbb' | '#rrggbbaa' -> { r, g, b, a } with r,g,b in 0..255 and a in 0..1. */
export function parse(hex) {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(hex);
  if (!m) throw new Error(`not a hex color: ${hex}`);
  let h = m[1];
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  const n = (i) => parseInt(h.slice(i, i + 2), 16);
  return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? n(6) / 255 : 1 };
}

const hx = (v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0');
export function toHex({ r, g, b, a = 1 }) {
  return `#${hx(r)}${hx(g)}${hx(b)}${a < 1 ? hx(a * 255) : ''}`.toUpperCase();
}

/** Same color with alpha multiplied by `alpha` (0..1). */
export const withAlpha = (hex, alpha) => { const c = parse(hex); return toHex({ ...c, a: c.a * alpha }); };

/** Linear mix in sRGB: t=0 -> a, t=1 -> b. Alpha mixes too. */
export function mix(a, b, t) {
  const x = parse(a), y = parse(b);
  return toHex({ r: x.r + (y.r - x.r) * t, g: x.g + (y.g - x.g) * t, b: x.b + (y.b - x.b) * t, a: x.a + (y.a - x.a) * t });
}

/** Paint `top` (may be translucent) over an opaque `bottom`; returns an opaque color. */
export function over(top, bottom) {
  const t = parse(top), b = parse(bottom);
  return toHex({ r: t.r * t.a + b.r * (1 - t.a), g: t.g * t.a + b.g * (1 - t.a), b: t.b * t.a + b.b * (1 - t.a) });
}

const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
export function luminance(hex) {
  const { r, g, b } = parse(hex);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** WCAG 2 contrast ratio. A translucent foreground is composited over the background first. */
export function contrast(fg, bg) {
  const f = luminance(over(fg, bg)), b = luminance(bg);
  return (Math.max(f, b) + 0.05) / (Math.min(f, b) + 0.05);
}

export function oklab(hex) {
  const { r, g, b } = parse(hex);
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
export const distance = (a, b) => { const x = oklab(a), y = oklab(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };

// Machado, Oliveira & Fernandes (2009), severity 1.0, applied in linear RGB.
const CVD = {
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
};
const unlin = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
export function simulate(hex, kind) {
  const { r, g, b } = parse(hex);
  const v = [lin(r), lin(g), lin(b)];
  const [x, y, z] = CVD[kind].map((row) => row[0] * v[0] + row[1] * v[1] + row[2] * v[2]);
  return toHex({ r: unlin(Math.max(0, x)), g: unlin(Math.max(0, y)), b: unlin(Math.max(0, z)) });
}
export const CVD_KINDS = Object.keys(CVD);
