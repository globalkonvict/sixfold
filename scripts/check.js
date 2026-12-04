// Build-time checks over the tokens and the generated themes. Exits non-zero on any failure. Run: npm run check
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, loadTheme, allThemeIds } from './lib/tokens.js';
import { MAP, INTENTIONALLY_UNSET } from './lib/color-map.js';
import { themeJson, evaluate } from './build.js';
import { contrast, over, simulate, distance, CVD_KINDS, parse } from './lib/color.js';

const failures = [];
const fail = (msg) => failures.push(msg);

// 1. Color key coverage: every key any target editor registers must be mapped (or deliberately left unset).
const { keys } = JSON.parse(readFileSync(join(ROOT, 'scripts/data/color-keys.json'), 'utf8'));
for (const key of Object.keys(keys)) if (!(key in MAP) && !INTENTIONALLY_UNSET.has(key)) fail(`coverage: no rule for "${key}" (registered by ${keys[key].join(', ')})`);

const TEXT = 4.5, NONTEXT = 3;
// [foreground role, background role(s) composited bottom-up, minimum]
const UI_PAIRS = [
  ['fg', ['bg']], ['fg', ['chrome']], ['fg', ['shell']], ['fg', ['raised']], ['fg', ['input']], ['fg', ['chrome', 'hover']], ['fg', ['chrome', 'listInactive']],
  ['fgMuted', ['bg']], ['fgMuted', ['chrome']], ['fgMuted', ['shell']], ['fgMuted', ['raised']], ['placeholder', ['input']],
  ['accentText', ['bg']], ['accentText', ['chrome']], ['accentText', ['raised']], ['matchText', ['raised']], ['matchText', ['chrome']], ['link', ['raised']],
  ['onAccentFill', ['raised', 'accentFill']], ['listActiveFg', ['chrome', 'listActive']], ['quickSelectedFg', ['raised', 'quickSelected']],
  ['badgeFg', ['badgeBg']], ['buttonFg', ['raised', 'buttonBg']], ['buttonFg', ['bg', 'buttonBg']], ['button2Fg', ['raised', 'button2Bg']],
  ['statusFg', ['statusBg']], ['statusAccentFg', ['statusBg', 'statusAccentBg']], ['titleFg', ['titleBg']], ['titleFgInactive', ['titleBg']],
  ['tabActiveFg', ['tabActiveBg']], ['tabInactiveFg', ['tabsBg', 'tabInactiveBg']], ['sideFg', ['sideBg']], ['inputFg', ['input']],
  ['lineNumber', ['bg']], ['lineNumberActive', ['bg', 'lineHighlight']], ['inlayFg', ['bg', 'inlayBg']], ['ghost', ['bg']],
  ['error', ['bg']], ['warning', ['bg']], ['info', ['bg']], ['success', ['bg']], ['error', ['raised']], ['warning', ['raised']],
  ['bg', ['error']], ['bg', ['warning']], ['terminalFg', ['terminalBg']],
];
const NONTEXT_PAIRS = [
  ['focus', ['bg']], ['focus', ['raised']], ['focus', ['chrome']], ['accent', ['bg']], ['tabIndicator', ['tabActiveBg']], ['activityIndicator', ['activityBg']],
  ['activityFg', ['activityBg']], ['activityFgInactive', ['activityBg']], ['added', ['bg']], ['modified', ['bg']], ['removed', ['bg']], ['cursor', ['bg']],
];
// Code must stay legible on every background it is drawn on.
const CODE_BACKGROUNDS = [['bg'], ['chrome'], ['bg', 'lineHighlight'], ['bg', 'selection'], ['bg', 'addedBg'], ['bg', 'removedBg'],
  ['bg', 'addedBg', 'addedText'], ['bg', 'removedBg', 'removedText'], ['bg', 'findMatchHighlight'], ['bg', 'wordHighlight']];
const SYNTAX_ROLES = ['comment', 'keyword', 'control', 'storage', 'operator', 'punctuation', 'string', 'escape', 'regexp', 'number', 'constant', 'builtin',
  'function', 'method', 'type', 'class', 'interface', 'namespace', 'variable', 'parameter', 'property', 'tag', 'attribute', 'decorator', 'label', 'heading', 'link'];
// Hue alone must never carry these distinctions (OKLab distance under protanopia and deuteranopia).
const CVD_PAIRS = [['added', 'removed'], ['added', 'modified'], ['modified', 'removed'], ['error', 'warning'], ['error', 'success'], ['warning', 'success'], ['error', 'info']];
const CVD_MIN = 0.07;

const flatten = (t, roles) => roles.reduce((acc, r) => over(t.ui[r], acc), t.ui[roles[0]].length > 7 ? over(t.ui[roles[0]], t.ui.bg) : t.ui[roles[0]]);

const report = [];
// Every variant (Noble Gas accents) is checked as a theme of its own.
const targets = allThemeIds().flatMap((id) => {
  let file;
  try { file = JSON.parse(readFileSync(join(ROOT, 'tokens', `${id}.json`), 'utf8')); } catch { return [[id]]; }
  return file.variants ? Object.keys(file.variants.options).map((v) => [id, v]) : [[id]];
});
for (const [themeId, variant] of targets) {
  const id = variant ? `${themeId}/${variant}` : themeId;
  let t;
  try { t = loadTheme(themeId, variant); } catch (e) { fail(`schema: ${e.message}`); continue; }
  const json = themeJson(t);
  for (const [k, v] of Object.entries(json.colors)) { try { parse(v); } catch { fail(`${id}: ${k} has invalid color ${v}`); } }
  let worst = Infinity;
  const need = (label, fg, bg, min) => {
    const r = contrast(fg, bg);
    worst = Math.min(worst, r / min);
    if (r < min) fail(`${id}: contrast ${label} = ${r.toFixed(2)} (needs ${min})`);
  };
  for (const [fg, bgs] of UI_PAIRS) need(`${fg} on ${bgs.join('+')}`, t.ui[fg], flatten(t, bgs), TEXT);
  for (const [fg, bgs] of NONTEXT_PAIRS) need(`${fg} on ${bgs.join('+')} (non-text)`, t.ui[fg], flatten(t, bgs), NONTEXT);
  for (const bgs of CODE_BACKGROUNDS) {
    const bg = flatten(t, bgs);
    for (const role of SYNTAX_ROLES) need(`syntax.${role} on ${bgs.join('+')}`, t.syntax[role], bg, TEXT);
    need(`editor fg on ${bgs.join('+')}`, t.ui.fg, bg, TEXT);
  }
  const term = flatten(t, ['terminalBg']);
  const neutralLow = t.kind === 'dark' ? ['black'] : ['brightWhite'];
  const neutralDim = t.kind === 'dark' ? ['brightBlack'] : ['white'];
  for (const [name, color] of Object.entries(t.ansi)) {
    if (neutralLow.includes(name)) continue;
    need(`ansi.${name} on terminal`, color, term, neutralDim.includes(name) ? NONTEXT : TEXT);
  }
  for (const [a, b] of CVD_PAIRS) for (const kind of CVD_KINDS) {
    const d = distance(simulate(over(t.ui[a], t.ui.bg), kind), simulate(over(t.ui[b], t.ui.bg), kind));
    if (d < CVD_MIN) fail(`${id}: ${a} vs ${b} too close under ${kind} (OKLab ${d.toFixed(3)}, needs ${CVD_MIN})`);
  }
  void evaluate;
  report.push(`${id}: ${Object.keys(json.colors).length} colors, ${json.tokenColors.length} token rules, worst contrast margin ${worst.toFixed(2)}x`);
}

console.log(report.join('\n'));
if (failures.length) {
  console.error(`\n${failures.length} check failure(s):\n  ${failures.join('\n  ')}`);
  process.exit(1);
}
console.log('all checks passed');
