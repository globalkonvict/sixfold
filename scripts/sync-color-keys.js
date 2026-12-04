// Maintainer script: ask each private editor copy for its full color registry (Developer: Generate Color Theme
// From Current Settings) and store the union in scripts/data/color-keys.json. build-themes fails on any key it cannot map.
// Usage: node scripts/sync-color-keys.js [editorExecutable ...]   (default: the private VS Code stable copy)
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, editorExecutable, ROOT } from './lib/editor.js';

const outFile = join(ROOT, 'scripts/data/color-keys.json');
const prev = existsSync(outFile) ? JSON.parse(readFileSync(outFile, 'utf8')) : { editors: {}, keys: {} };
const exes = process.argv.slice(2).length ? process.argv.slice(2) : [await editorExecutable()];

for (const executable of exes) {
  const probeOut = join(ROOT, '.vscode-test/probe-colors.json');
  rmSync(probeOut, { force: true });
  Object.assign(process.env, { SIXFOLD_PROBE_OUT: probeOut, SIXFOLD_PROBE_COLORS: '1' });
  // No CDP needed: the probe extension does the work. (Cursor release builds refuse --remote-debugging-port.)
  const { close } = await launch({ executable, profile: 'colors', cdp: false, extensions: [join(ROOT, 'test/probe')] });
  for (let i = 0; i < 60 && !existsSync(probeOut); i++) await new Promise((r) => setTimeout(r, 500));
  await close();
  const r = JSON.parse(readFileSync(probeOut, 'utf8'));
  const text = r.generatedTheme;
  const colors = text.slice(text.indexOf('"colors"'), text.indexOf('"tokenColors"'));
  const keys = [...colors.matchAll(/^\s*(?:\/\/\s*)?"([\w.-]+)":/gm)].map((m) => m[1]).filter((k) => k !== "colors");
  const editor = `${r.appName} ${r.vscodeVersion}`;
  prev.editors[editor] = { appRoot: r.appRoot.replace(ROOT, '<repo>'), count: keys.length };
  for (const k of keys) prev.keys[k] = [...new Set([...(prev.keys[k] || []), editor])].sort();
  console.log(`${editor}: ${keys.length} keys`);
}
prev.keys = Object.fromEntries(Object.entries(prev.keys).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(outFile, JSON.stringify(prev, null, 1) + '\n');
console.log(`total ${Object.keys(prev.keys).length} keys -> ${outFile}`);
