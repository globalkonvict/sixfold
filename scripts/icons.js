// Sixfold Icons: the product icon set (brief §7.1), drawn here as geometry and compiled to a WOFF font.
// Original glyphs on a 16-unit grid (y down), one 1.25 stroke, square ends, mitred corners. Two house marks:
// a single 45° cut on the top-right corner of every container (the "fold"), and hexagons where codicons use
// circles (search lens, settings, dots, dirty marker). Error/warning/info differ by outline shape (octagon,
// triangle, circle), not only by color. Icons not drawn here fall back to the editor's own codicons.
//   node scripts/icons.js  →  packages/themes/icons/sixfold-icons.{woff,json}
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { ROOT } from './lib/tokens.js';

const require = createRequire(import.meta.url);
const svg2ttf = require('svg2ttf');
const ttf2woff = require('ttf2woff');

const W = 1.25;
const rad = (d) => (d * Math.PI) / 180;
const area = (p) => p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0) / 2;
const orient = (p, positive) => ((area(p) > 0) === positive ? p : [...p].reverse());

// Points on a circle or arc (degrees, 0 = east, clockwise on screen because y points down).
function arcPts(cx, cy, r, a0 = 0, a1 = 360, step = 10) {
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / step));
  return Array.from({ length: n + (a1 - a0 === 360 ? 0 : 1) }, (_, i) => { const a = rad(a0 + ((a1 - a0) * i) / n); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
}
const hexPts = (cx, cy, r, rot = 30) => arcPts(cx, cy, r, rot, rot + 360, 60);
const octPts = (cx, cy, r) => arcPts(cx, cy, r, 22.5, 382.5, 45);

// Offset a polyline by d with mitred joins (limit 3); closed polylines wrap around.
function offset(pts, d, closed) {
  const n = pts.length, out = [];
  const seg = (i) => { const [a, b] = [pts[i], pts[(i + 1) % n]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  for (let i = 0; i < n; i++) {
    const hasPrev = closed || i > 0, hasNext = closed || i < n - 1;
    const t0 = hasPrev ? seg((i - 1 + n) % n) : seg(i), t1 = hasNext ? seg(i) : t0;
    const n0 = [-t0[1], t0[0]], n1 = [-t1[1], t1[0]];
    const m = [n0[0] + n1[0], n0[1] + n1[1]], ml = Math.hypot(...m) || 1;
    const k = Math.min(3, 1 / Math.max(1e-6, (m[0] * n0[0] + m[1] * n0[1]) / ml));
    out.push([pts[i][0] + (m[0] / ml) * d * k, pts[i][1] + (m[1] / ml) * d * k]);
  }
  return out;
}
// A stroked polyline as filled contours: closed → outer and inner ring (opposite windings), open → one outline with square ends.
function line(pts, closed = false, w = W) {
  if (!closed) {
    const ext = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + ((a[0] - b[0]) / l) * (w / 2), a[1] + ((a[1] - b[1]) / l) * (w / 2)]; };
    pts = [ext(pts[0], pts[1]), ...pts.slice(1, -1), ext(pts.at(-1), pts.at(-2))];
    if (pts.length === 2) pts = [pts[0], pts[1]];
    return [orient([...offset(pts, w / 2, false), ...offset(pts, -w / 2, false).reverse()], true)];
  }
  const a = offset(pts, w / 2, true), b = offset(pts, -w / 2, true);
  const [outer, inner] = Math.abs(area(a)) > Math.abs(area(b)) ? [a, b] : [b, a];
  return [orient(outer, true), orient(inner, false)];
}
const fill = (pts) => [orient(pts, true)];
const ring = (pts) => line(pts, true);
// Rectangle outline with the house fold: the top-right corner cut at 45° by c.
const rectPts = (x0, y0, x1, y1, c = 2) => (c ? [[x0, y0], [x1 - c, y0], [x1, y0 + c], [x1, y1], [x0, y1]] : [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
const box = (x0, y0, x1, y1, c = 2) => ring(rectPts(x0, y0, x1, y1, c));
const hexDot = (cx, cy, r) => fill(hexPts(cx, cy, r));
// A filled arrowhead at the tip of a path, pointing along the angle (degrees).
const head = (x, y, deg, s = 3) => { const a = rad(deg); const p = (d, o) => [x + Math.cos(a + rad(o)) * d, y + Math.sin(a + rad(o)) * d]; return fill([[x, y], p(s, 150), p(s, 210)]); };
const rotate = (contours, deg) => { const a = rad(deg), c = Math.cos(a), s = Math.sin(a); return contours.map((p) => p.map(([x, y]) => [8 + (x - 8) * c - (y - 8) * s, 8 + (x - 8) * s + (y - 8) * c])); };
const chevron = (deg) => rotate(line([[6, 3.5], [10.5, 8], [6, 12.5]]), deg);
const arrow = (deg) => rotate([...line([[2.75, 8], [13.75, 8]]), ...line([[6.75, 3.75], [2.5, 8], [6.75, 12.25]])], deg + 180);
const window = (extra = []) => [...box(1.75, 2.75, 14.25, 13.25), ...extra];
const plus = (cx, cy, s) => [...line([[cx - s, cy], [cx + s, cy]]), ...line([[cx, cy - s], [cx, cy + s]])];
const bell = () => [...line([[2.5, 12], [4.25, 10], [4.25, 6.5], ...arcPts(8, 6.5, 3.75, 180, 360), [11.75, 10], [13.5, 12]], true), ...line([[6.5, 14.25], [9.5, 14.25]])];
const branch = () => [...ring(arcPts(4.5, 3.5, 1.75)), ...ring(arcPts(4.5, 12.5, 1.75)), ...ring(arcPts(11.5, 4.5, 1.75)), ...line([[4.5, 5.25], [4.5, 10.75]]), ...line([[11.5, 6.25], [11.5, 7.5], [5.75, 10.75]])];
const play = (x0 = 4) => ring([[x0, 2.5], [x0 + 9, 8], [x0, 13.5]]);
const doc = (x0, y0, x1, y1) => box(x0, y0, x1, y1, 3);

// codicon id(s) → glyph. Shared glyphs list several ids.
const GLYPHS = [
  [['files'], [...doc(2.75, 4.25, 10.75, 14.25), ...line([[5.25, 4.25], [5.25, 1.75], [10.25, 1.75], [13.25, 4.75], [13.25, 11.75], [10.75, 11.75]])]],
  [['search'], [...ring(hexPts(6.75, 6.75, 4.75)), ...line([[10.25, 10.25], [14.25, 14.25]])]],
  [['source-control', 'git-branch'], branch()],
  [['debug-alt'], [...ring([[2.5, 2.25], [10.5, 7.25], [2.5, 12.25]]), ...ring(hexPts(12, 12, 2.5)), ...hexDot(12, 12, 0.9)]],
  [['extensions'], [...box(1.75, 5.25, 6.75, 10.25, 0), ...box(1.75, 10.25, 6.75, 15.25, 0), ...box(6.75, 10.25, 11.75, 15.25, 0), ...ring([[11.75, 0.75], [15.25, 4.25], [11.75, 7.75], [8.25, 4.25]])]],
  [['account'], [...ring(arcPts(8, 5.25, 3)), ...line(arcPts(8, 15, 5.75, 200, 340))]],
  [['settings-gear', 'gear'], [...ring(hexPts(8, 8, 6.25)), ...ring(hexPts(8, 8, 2.25))]],
  [['layout-sidebar-left'], window(fill([[1.75, 2.75], [6.25, 2.75], [6.25, 13.25], [1.75, 13.25]]))],
  [['layout-sidebar-left-off'], window(line([[6.25, 2.75], [6.25, 13.25]]))],
  [['layout-panel'], window(fill([[1.75, 9], [14.25, 9], [14.25, 13.25], [1.75, 13.25]]))],
  [['layout-panel-off'], window(line([[1.75, 9], [14.25, 9]]))],
  [['layout-sidebar-right'], window(fill([[9.75, 4.75], [12.25, 2.75], [14.25, 4.75], [14.25, 13.25], [9.75, 13.25]]))],
  [['layout-sidebar-right-off'], window(line([[9.75, 2.75], [9.75, 13.25]]))],
  [['layout'], window([...line([[6.25, 2.75], [6.25, 13.25]]), ...line([[6.25, 8.5], [14.25, 8.5]])])],
  [['chevron-right'], chevron(0)], [['chevron-down'], chevron(90)], [['chevron-left'], chevron(180)], [['chevron-up'], chevron(270)],
  [['arrow-right'], arrow(0)], [['arrow-down'], arrow(90)], [['arrow-left'], arrow(180)], [['arrow-up'], arrow(270)],
  [['close'], [...line([[3.5, 3.5], [12.5, 12.5]]), ...line([[12.5, 3.5], [3.5, 12.5]])]],
  [['circle-filled'], hexDot(8, 8, 4.25)],
  [['split-horizontal'], window(line([[8, 2.75], [8, 13.25]]))],
  [['ellipsis'], [...hexDot(2.75, 8, 1.4), ...hexDot(8, 8, 1.4), ...hexDot(13.25, 8, 1.4)]],
  [['kebab-vertical'], [...hexDot(8, 2.75, 1.4), ...hexDot(8, 8, 1.4), ...hexDot(8, 13.25, 1.4)]],
  [['pinned', 'pin'], [...line([[4.5, 1.75], [11.5, 1.75]]), ...line([[6, 1.75], [6, 6.25], [3.75, 9.25], [12.25, 9.25], [10, 6.25], [10, 1.75]]), ...line([[8, 9.25], [8, 14.75]])]],
  [['new-file'], [...line([[7.75, 14.25], [2.25, 14.25], [2.25, 1.75], [7, 1.75], [10, 4.75], [10, 7.25]]), ...plus(11.75, 11.75, 3)]],
  [['new-folder'], [...line([[7.5, 13.25], [1.25, 13.25], [1.25, 2.75], [5.5, 2.75], [7, 4.5], [14.25, 4.5], [14.25, 7.5]]), ...plus(11.75, 11.75, 3)]],
  [['refresh'], [...line(arcPts(8, 8, 5.5, -50, 230)), ...head(13.25, 3.25, -60, 3.25)]],
  [['collapse-all'], [...box(4.75, 4.75, 14.25, 14.25, 2), ...line([[2, 11.5], [2, 2], [11.5, 2]]), ...line([[7.25, 9.5], [11.75, 9.5]])]],
  [['case-sensitive'], [...line([[1.25, 13], [4.5, 3.5], [7.75, 13]]), ...line([[2.5, 10], [6.5, 10]]), ...ring(arcPts(11.5, 10.25, 2.5)), ...line([[14.25, 7], [14.25, 13]])]],
  [['whole-word'], [...ring(arcPts(4, 7.75, 2)), ...line([[6, 5.75], [6, 9.75]]), ...line([[9.5, 2.75], [9.5, 9.75]]), ...ring(arcPts(11.5, 7.75, 2)), ...line([[1.25, 11.75], [1.25, 13.75], [14.75, 13.75], [14.75, 11.75]])]],
  [['regex'], [...line([[11, 1.5], [11, 8.5]]), ...line([[8, 3.25], [14, 6.75]]), ...line([[14, 3.25], [8, 6.75]]), ...fill([[2, 10.5], [5.75, 10.5], [5.75, 14.25], [2, 14.25]])]],
  [['replace'], [...box(1.75, 1.75, 7.25, 7.25, 1.5), ...fill([[8.75, 8.75], [12.75, 8.75], [14.25, 10.25], [14.25, 14.25], [8.75, 14.25]]), ...line([[9.75, 3], [12.75, 3], [12.75, 5.5]]), ...head(12.75, 7.5, 90, 2.5)]],
  [['filter'], ring([[1.5, 2.75], [14.5, 2.75], [9.5, 8.5], [9.5, 14], [6.5, 12.25], [6.5, 8.5]])],
  [['clear-all'], [...line([[1.5, 4], [12, 4]]), ...line([[1.5, 8], [9, 8]]), ...line([[1.5, 12], [6.5, 12]]), ...line([[9.5, 9.5], [14, 14]]), ...line([[14, 9.5], [9.5, 14]])]],
  [['check'], line([[2.25, 8.5], [6.25, 12.5], [13.75, 4]])],
  [['git-commit'], [...ring(hexPts(8, 8, 3)), ...line([[0.75, 8], [5.25, 8]]), ...line([[10.75, 8], [15.25, 8]])]],
  [['sync'], [...line(arcPts(8, 8, 5.5, 200, 340)), ...head(13.6, 6.5, 70, 3), ...line(arcPts(8, 8, 5.5, 20, 160)), ...head(2.4, 9.5, 250, 3)]],
  [['discard'], [...line([[3, 6], [10, 6], ...arcPts(10, 9.5, 3.5, 270, 450).slice(1), [5, 13]]), ...head(1.75, 6, 180, 3)]],
  [['add'], plus(8, 8, 5.75)],
  [['remove'], line([[2.25, 8], [13.75, 8]])],
  [['debug-start', 'play', 'run'], play()],
  [['debug-continue'], [...line([[2.75, 2.5], [2.75, 13.5]]), ...play(6)]],
  [['debug-pause'], [...box(3.25, 2.75, 6.5, 13.25, 0), ...box(9.5, 2.75, 12.75, 13.25, 0)]],
  [['debug-stop'], box(2.75, 2.75, 13.25, 13.25, 2.5)],
  [['debug-restart'], [...line(arcPts(8, 8, 5.5, -40, 250)), ...head(9.9, 2.83, 0, 3)]],
  [['debug-step-over'], [...line(arcPts(8, 8.5, 5.25, 180, 340)), ...head(13.1, 7.8, 100, 3), ...hexDot(8, 13.25, 1.6)]],
  [['debug-step-into'], [...line([[8, 1.25], [8, 7.5]]), ...head(8, 9.75, 90, 3.25), ...hexDot(8, 13.5, 1.6)]],
  [['debug-step-out'], [...line([[8, 10], [8, 4]]), ...head(8, 1.5, 270, 3.25), ...hexDot(8, 13.5, 1.6)]],
  [['error'], [...ring(octPts(8, 8, 6.75)), ...line([[5.5, 5.5], [10.5, 10.5]]), ...line([[10.5, 5.5], [5.5, 10.5]])]],
  [['warning'], [...ring([[8, 1.5], [14.75, 14], [1.25, 14]]), ...line([[8, 6], [8, 9.75]]), ...fill([[7.25, 11.25], [8.75, 11.25], [8.75, 12.75], [7.25, 12.75]])]],
  [['info'], [...ring(arcPts(8, 8, 6.5)), ...fill([[7.25, 4.25], [8.75, 4.25], [8.75, 5.75], [7.25, 5.75]]), ...line([[8, 7.25], [8, 12]])]],
  [['bell'], bell()],
  [['bell-dot'], [...bell(), ...hexDot(12.75, 3.25, 2.5)]],
  [['terminal'], [...line([[2.25, 3.75], [6.5, 8], [2.25, 12.25]]), ...line([[8, 12.25], [14, 12.25]])]],
  [['trash'], [...line([[1.75, 3.75], [14.25, 3.75]]), ...line([[6, 3.75], [6, 1.5], [10, 1.5], [10, 3.75]]), ...line([[3.5, 3.75], [4.5, 14.5], [11.5, 14.5], [12.5, 3.75]]), ...line([[6.75, 6.75], [6.75, 11.5]]), ...line([[9.25, 6.75], [9.25, 11.5]])]],
  [['screen-full'], [[[1.75, 5.5], [1.75, 1.75], [5.5, 1.75]], [[10.5, 1.75], [14.25, 1.75], [14.25, 5.5]], [[14.25, 10.5], [14.25, 14.25], [10.5, 14.25]], [[5.5, 14.25], [1.75, 14.25], [1.75, 10.5]]].flatMap((p) => line(p))],
  [['screen-normal'], [[[1.5, 5.25], [5.25, 5.25], [5.25, 1.5]], [[10.75, 1.5], [10.75, 5.25], [14.5, 5.25]], [[14.5, 10.75], [10.75, 10.75], [10.75, 14.5]], [[5.25, 14.5], [5.25, 10.75], [1.5, 10.75]]].flatMap((p) => line(p))],
  [['edit'], [...ring([[10.75, 1.75], [14.25, 5.25], [5.5, 14], [1.75, 14.25], [2, 10.5]]), ...line([[8.75, 3.75], [12.25, 7.25]])]],
  [['copy'], [...box(5.25, 5.25, 14.25, 14.25, 2), ...line([[3, 10.75], [1.75, 10.75], [1.75, 1.75], [9, 1.75], [10.75, 3.5]])]],
  [['lock'], [...box(2.75, 7, 13.25, 14.5, 0), ...line([[4.75, 7], ...arcPts(8, 4.75, 3.25, 180, 360), [11.25, 7]]), ...fill([[7.25, 9.75], [8.75, 9.75], [8.75, 11.75], [7.25, 11.75]])]],
  [['eye'], [...ring([[1, 8], [4, 4.5], [8, 3.25], [12, 4.5], [15, 8], [12, 11.5], [8, 12.75], [4, 11.5]]), ...ring(hexPts(8, 8, 2.5))]],
  [['history'], [...ring(arcPts(8, 8, 6.5)), ...line([[8, 4.25], [8, 8.25], [10.75, 10]])]],
  [['list-tree'], [...line([[1.75, 3], [6.5, 3]]), ...line([[3.25, 3], [3.25, 12.75], [6.5, 12.75]]), ...line([[3.25, 8], [6.5, 8]]), ...line([[8.5, 8], [14.25, 8]]), ...line([[8.5, 12.75], [14.25, 12.75]]), ...line([[8.5, 3], [14.25, 3]])]],
  [['list-flat'], [...line([[1.75, 3.5], [14.25, 3.5]]), ...line([[1.75, 8], [14.25, 8]]), ...line([[1.75, 12.5], [14.25, 12.5]])]],
  [['menu'], [...line([[1.75, 3.5], [14.25, 3.5]]), ...line([[1.75, 8], [14.25, 8]]), ...line([[1.75, 12.5], [9.25, 12.5]])]],
  [['beaker'], [...line([[4.5, 1.75], [11.5, 1.75]]), ...line([[6.25, 1.75], [6.25, 6.25], [2, 14.25], [14, 14.25], [9.75, 6.25], [9.75, 1.75]]), ...line([[4.25, 10.25], [11.75, 10.25]])]],
  [['remote'], [...line([[6.5, 2.5], [2, 7], [6.5, 11.5]]), ...line([[9.5, 4.5], [14, 9], [9.5, 13.5]])]],
];

// Font: 1000 units per em, ascent 1000, descent 0, so a 16px/1 line box holds the 16-unit grid exactly.
const U = 1000 / 16;
const toPath = (contours) => contours.map((p) => 'M' + p.map(([x, y]) => `${(x * U).toFixed(1)} ${((16 - y) * U).toFixed(1)}`).join('L') + 'Z').join('');
const BASE = 0xe000;
const glyphs = GLYPHS.map(([ids, contours], i) => ({ ids, code: BASE + i, d: toPath(contours) }));
const svgFont = `<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg"><defs><font id="sixfold-icons" horiz-adv-x="1000">
<font-face font-family="sixfold-icons" units-per-em="1000" ascent="1000" descent="0"/><missing-glyph horiz-adv-x="1000"/>
${glyphs.map((g) => `<glyph glyph-name="${g.ids[0]}" unicode="&#x${g.code.toString(16)};" horiz-adv-x="1000" d="${g.d}"/>`).join('\n')}
</font></defs></svg>`;
const ttf = Buffer.from(svg2ttf(svgFont, { copyright: 'Sixfold authors, MIT', description: 'Sixfold product icons', url: 'https://github.com/globalkonvict/sixfold', version: '1.0', ts: 1764806400 }).buffer); // fixed timestamp: identical bytes on every build
const woff = Buffer.from(ttf2woff(new Uint8Array(ttf)).buffer);

const theme = {
  fonts: [{ id: 'sixfold-icons', src: [{ path: './sixfold-icons.woff', format: 'woff' }], weight: 'normal', style: 'normal' }],
  iconDefinitions: Object.fromEntries(glyphs.flatMap((g) => g.ids.map((id) => [id, { fontCharacter: `\\${g.code.toString(16).toUpperCase()}` }]))),
};
const out = join(ROOT, 'packages/themes/icons');
mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'sixfold-icons.woff'), woff);
writeFileSync(join(out, 'sixfold-icons.json'), JSON.stringify(theme, null, 2) + '\n');
// Specimen for review (design/icons/specimen.html): every glyph at 16, 24 and 48px.
mkdirSync(join(ROOT, 'design/icons'), { recursive: true });
writeFileSync(join(ROOT, 'design/icons/specimen.html'), `<!DOCTYPE html><meta charset="utf-8"><title>Sixfold Icons</title><style>
@font-face { font-family: sfi; src: url(data:font/woff;base64,${woff.toString('base64')}) format('woff'); }
body { margin: 0; padding: 24px; background: #15131C; color: #EDEAF4; font: 12px/1.3 system-ui, sans-serif; }
main { display: grid; grid-template-columns: repeat(8, 1fr); gap: 10px; width: 1200px; }
figure { margin: 0; padding: 10px; background: #211E2B; border-radius: 6px; display: flex; flex-direction: column; gap: 6px; }
.i { font-family: sfi; line-height: 1; } .row { display: flex; gap: 12px; align-items: end; } figcaption { color: #A39FB2; font-size: 11px; }
</style><main>${glyphs.map((g) => `<figure><div class="row">${[16, 24, 48].map((s) => `<span class="i" style="font-size:${s}px">&#x${g.code.toString(16)};</span>`).join('')}</div><figcaption>${g.ids.join(', ')}</figcaption></figure>`).join('')}</main>`);
console.log(`${glyphs.length} glyphs, ${Object.keys(theme.iconDefinitions).length} icon ids → packages/themes/icons/sixfold-icons.woff (${woff.length} bytes)`);
