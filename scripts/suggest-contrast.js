// Dev helper: for each failing color in a theme, print the nearest color (same hue, darkened or lightened) that passes
// against every background it meets. Usage: node scripts/suggest-contrast.js <theme-id>
import { loadTheme } from './lib/tokens.js';
import { contrast, over, mix } from './lib/color.js';

const t = loadTheme(process.argv[2]);
const toward = t.kind === 'light' ? '#000000' : '#FFFFFF';
const flat = (roles) => roles.reduce((acc, r) => over(t.ui[r], acc), t.ui.bg);
const codeBgs = [['bg'], ['chrome'], ['bg', 'lineHighlight'], ['bg', 'selection'], ['bg', 'addedBg'], ['bg', 'removedBg'],
  ['bg', 'addedBg', 'addedText'], ['bg', 'removedBg', 'removedText'], ['bg', 'findMatchHighlight'], ['bg', 'wordHighlight']].map(flat);
const fix = (color, bgs, min) => {
  for (let i = 0; i <= 100; i++) { const c = mix(color, toward, i / 100); if (bgs.every((b) => contrast(c, b) >= min)) return [c, i]; }
  return [null, 100];
};
for (const [role, color] of Object.entries(t.syntax)) {
  const worst = Math.min(...codeBgs.map((b) => contrast(color, b)));
  if (worst < 4.6) { const [c, i] = fix(color, codeBgs, 4.6); console.log(`syntax.${role.padEnd(12)} ${color} worst ${worst.toFixed(2)} -> ${c} (${i}% toward ${toward})`); }
}
