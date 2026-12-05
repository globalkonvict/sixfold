// Load tokens/<id>.json, validate them, resolve palette references and derive every role the color map uses.
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parse, withAlpha, mix } from './color.js';

export const ROOT = resolve(import.meta.dirname, '../..');
export const THEME_ORDER = ['soft-serve', 'blockprint', 'hardwire', 'noble-gas', 'afterglow', 'liquid'];

// Roles every theme must set. Everything else is derived below and may be overridden in the token file.
export const CORE_UI = ['bg', 'fg', 'fgMuted', 'shell', 'chrome', 'raised', 'input', 'border', 'focus', 'accent', 'accentText',
  'accentFill', 'onAccentFill', 'selection', 'lineHighlight', 'error', 'warning', 'info', 'success', 'added', 'modified', 'removed', 'shadow'];
export const CORE_SYNTAX = ['comment', 'keyword', 'operator', 'punctuation', 'string', 'escape', 'number', 'function', 'type', 'variable',
  'parameter', 'property', 'tag', 'attribute', 'heading'];
export const ANSI = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white',
  'brightBlack', 'brightRed', 'brightGreen', 'brightYellow', 'brightBlue', 'brightMagenta', 'brightCyan', 'brightWhite'];

/** Derived UI roles: (resolved roles) -> color. A token file may override any of them. */
const DERIVED_UI = {
  fgSubtle: (r) => r.fgMuted,
  fgDisabled: (r) => withAlpha(r.fgMuted, 0.6),
  borderStrong: (r) => mix(r.border.length > 7 ? r.fgMuted : r.border, r.fg, 0.25),
  sash: (r) => r.focus,
  titleBg: (r) => r.shell, titleFg: (r) => r.fg, titleFgInactive: (r) => r.fgMuted,
  activityBg: (r) => r.shell, activityFg: (r) => r.fg, activityFgInactive: (r) => r.fgMuted, activityIndicator: (r) => r.accent,
  statusBg: (r) => r.shell, statusFg: (r) => r.fgMuted, statusHover: (r) => withAlpha(r.fg, 0.08),
  statusAccentBg: (r) => r.accentFill, statusAccentFg: (r) => r.onAccentFill,
  sideBg: (r) => r.chrome, sideFg: (r) => r.fg, sectionHeaderBg: (r) => r.chrome,
  panelBg: (r) => r.chrome,
  tabsBg: (r) => r.chrome, tabActiveBg: (r) => r.bg, tabActiveFg: (r) => r.fg, tabInactiveBg: (r) => r.chrome,
  tabInactiveFg: (r) => r.fgMuted, tabIndicator: (r) => r.accent,
  hover: (r) => withAlpha(r.fg, 0.06), hoverFg: (r) => r.fg,
  listActive: (r) => r.accentFill, listActiveFg: (r) => r.onAccentFill,
  listInactive: (r) => withAlpha(r.fg, 0.09), listInactiveFg: (r) => r.fg,
  listFocusOutline: (r) => r.focus, matchText: (r) => r.accentText,
  quickSelected: (r) => r.listActive, quickSelectedFg: (r) => r.listActiveFg,
  badgeBg: (r) => r.accentFill, badgeFg: (r) => r.onAccentFill,
  buttonBg: (r) => r.accentFill, buttonFg: (r) => r.onAccentFill, buttonHover: (r) => mix(r.accentFill, r.fg, 0.12), buttonBorder: () => '#00000000',
  button2Bg: (r) => withAlpha(r.fg, 0.07), button2Fg: (r) => r.fg, button2Hover: (r) => withAlpha(r.fg, 0.12),
  inputBorder: (r) => r.border, inputFg: (r) => r.fg, placeholder: (r) => r.fgMuted,
  widgetBorder: (r) => r.borderStrong,
  scrollbar: (r) => withAlpha(r.fgMuted, 0.22), scrollbarHover: (r) => withAlpha(r.fgMuted, 0.38), scrollbarActive: (r) => withAlpha(r.fgMuted, 0.55),
  link: (r) => r.accentText,
  errorBg: (r) => withAlpha(r.error, 0.12), warningBg: (r) => withAlpha(r.warning, 0.14), infoBg: (r) => withAlpha(r.info, 0.12), successBg: (r) => withAlpha(r.success, 0.12),
  addedBg: (r) => withAlpha(r.added, 0.13), removedBg: (r) => withAlpha(r.removed, 0.13),
  addedText: (r) => withAlpha(r.added, 0.26), removedText: (r) => withAlpha(r.removed, 0.26),
  selectionInactive: (r) => withAlpha(r.selection, 0.55),
  selectionHighlight: (r) => withAlpha(r.selection, 0.5),
  wordHighlight: (r) => withAlpha(r.fg, 0.08), wordHighlightStrong: (r) => withAlpha(r.accent, 0.16),
  findMatch: (r) => withAlpha(r.warning, 0.4), findMatchHighlight: (r) => withAlpha(r.warning, 0.18), findRange: (r) => withAlpha(r.accent, 0.08),
  cursor: (r) => r.accentText,
  lineNumber: (r) => r.fgMuted, lineNumberActive: (r) => r.fg,
  indentGuide: (r) => withAlpha(r.fgMuted, 0.18), indentGuideActive: (r) => withAlpha(r.fgMuted, 0.5),
  whitespace: (r) => withAlpha(r.fgMuted, 0.4), ruler: (r) => withAlpha(r.fgMuted, 0.2),
  inlayBg: (r) => withAlpha(r.fg, 0.06), inlayFg: (r) => r.fgMuted, ghost: (r) => r.fgMuted,
  bracketMatch: (r) => withAlpha(r.accent, 0.2),
  terminalBg: (r) => r.panelBg, terminalFg: (r) => r.fg,
  overlay: (r) => withAlpha(r.bg, 0.6),
};

const DERIVED_SYNTAX = {
  control: (s) => s.keyword, storage: (s) => s.keyword, regexp: (s) => s.escape, constant: (s) => s.number,
  builtin: (s) => s.constant, method: (s) => s.function, class: (s) => s.type, interface: (s) => s.type,
  namespace: (s) => s.type, decorator: (s) => s.function, label: (s) => s.property, link: (s) => s.string,
  bracket1: (s) => s.keyword, bracket2: (s) => s.function, bracket3: (s) => s.string,
};

/** "#hex" | "paletteName" | "paletteName / 40%" | "transparent" -> "#RRGGBB[AA]". */
export function resolveRef(value, palette, where) {
  if (typeof value !== 'string') throw new Error(`${where}: expected a color string`);
  if (value === 'transparent') return '#00000000';
  // mix(a, b, 30%): a moved 30% of the way to b. Lets roles be tints of a palette color that a variant can swap.
  const m = /^mix\((.+?),(.+?),\s*(\d+(?:\.\d+)?)%\s*\)$/.exec(value.trim());
  if (m) return mix(resolveRef(m[1].trim(), palette, where), resolveRef(m[2].trim(), palette, where), Number(m[3]) / 100).toUpperCase();
  const [name, alpha] = value.split('/').map((s) => s.trim());
  const base = name.startsWith('#') ? name : palette[name];
  if (!base) throw new Error(`${where}: unknown palette color "${name}"`);
  parse(base);
  if (!alpha) return parse(base) && base.toUpperCase();
  const pct = /^(\d+(?:\.\d+)?)%$/.exec(alpha);
  if (!pct) throw new Error(`${where}: alpha must look like "40%"`);
  return withAlpha(base, Number(pct[1]) / 100);
}

function deriveAll(explicit, derived, label) {
  const out = { ...explicit };
  // Derivations may depend on other derived roles; resolve in a few passes.
  for (let pass = 0; pass < 4; pass++) for (const [k, f] of Object.entries(derived)) if (!(k in explicit)) {
    try { out[k] = f(out); } catch { /* depends on a role not ready yet */ }
  }
  for (const k of Object.keys(derived)) if (!out[k]) throw new Error(`${label}: could not derive ${k}`);
  return out;
}

/** Validate and fully resolve one token file. Throws with a precise path on any problem. */
export function loadTheme(id, variant) {
  const file = join(ROOT, 'tokens', `${id}.json`);
  const t = JSON.parse(readFileSync(file, 'utf8'));
  const where = `tokens/${id}.json${variant ? ` (${variant})` : ''}`;
  if (t.variants) {
    const v = t.variants;
    if (!v.setting || !v.default || !v.options?.[v.default]) throw new Error(`${where}: variants needs setting, default and options.<default>`);
    const pick = variant || v.default;
    if (!v.options[pick]) throw new Error(`${where}: unknown variant "${pick}"`);
    t.color.palette = { ...t.color.palette, ...v.options[pick].palette };
    t.variant = pick;
  } else if (variant) throw new Error(`${where}: this theme has no variants`);
  const need = (cond, msg) => { if (!cond) throw new Error(`${where}: ${msg}`); };
  need(t.id === id, `id must be "${id}"`);
  need(typeof t.name === 'string' && t.name.length > 0, 'name is required');
  need(['light', 'dark'].includes(t.kind), 'kind must be "light" or "dark"');
  need(t.color && t.color.palette && t.color.ui && t.color.syntax && t.color.ansi, 'color.palette, color.ui, color.syntax and color.ansi are required');
  for (const k of CORE_UI) need(k in t.color.ui, `color.ui.${k} is required`);
  for (const k of CORE_SYNTAX) need(k in t.color.syntax, `color.syntax.${k} is required`);
  for (const k of ANSI) need(k in t.color.ansi, `color.ansi.${k} is required`);
  need(t.font && Array.isArray(t.font.ui) && Array.isArray(t.font.code), 'font.ui and font.code must be arrays of family names');
  need(t.shape && typeof t.shape.radius === 'number', 'shape.radius is required');
  need(t.motion && typeof t.motion.duration === 'number', 'motion.duration is required');
  const known = new Set([...CORE_UI, ...Object.keys(DERIVED_UI)]);
  for (const k of Object.keys(t.color.ui)) need(known.has(k), `color.ui.${k} is not a known role`);
  const knownSyntax = new Set([...CORE_SYNTAX, ...Object.keys(DERIVED_SYNTAX)]);
  for (const k of Object.keys(t.color.syntax)) need(knownSyntax.has(k) || k.startsWith('style:'), `color.syntax.${k} is not a known role`);

  const pal = t.color.palette;
  for (const [k, v] of Object.entries(pal)) { need(/^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(v), `color.palette.${k} must be #RRGGBB or #RRGGBBAA`); }
  const res = (group) => Object.fromEntries(Object.entries(t.color[group]).filter(([k]) => !k.startsWith('style:')).map(([k, v]) => [k, resolveRef(v, pal, `${where} color.${group}.${k}`)]));
  const ui = deriveAll(res('ui'), DERIVED_UI, where);
  const syntax = deriveAll(res('syntax'), DERIVED_SYNTAX, where);
  const ansi = res('ansi');
  const styles = Object.fromEntries(Object.entries(t.color.syntax).filter(([k]) => k.startsWith('style:')).map(([k, v]) => [k.slice(6), v]));
  return { ...t, ui, syntax, ansi, styles };
}

export const allThemeIds = () => THEME_ORDER.filter((id) => readdirSync(join(ROOT, 'tokens')).includes(`${id}.json`));
