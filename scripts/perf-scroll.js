// Scroll performance with every effect on (brief §7.3: a 5,000-line file must scroll smoothly).
// Applies the full makeover to the private VS Code copy, opens a generated 5,000-line file, scrolls it with the
// mouse wheel while the renderer records every animation frame, and compares each Sixfold theme with the editor's
// own Dark Modern on the same machine. One window, closed at the end; the copy is restored with Remove.
// Usage: node scripts/perf-scroll.js [theme-id …]   (default: liquid afterglow)
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { launch, runCommand, editorExecutable, TEST_DIR } from './lib/editor.js';
import { harnessSettings, appRootOf, openFile, command, wait, waitForThemeClass, settingsPath, readSettings } from './lib/harness.js';

const { writeSettings } = createRequire(import.meta.url)('../packages/makeover/src/settings-file.js');
const ROOT_DIR = join(import.meta.dirname, '..');
const presets = JSON.parse(readFileSync(join(ROOT_DIR, 'packages/makeover/presets.json'), 'utf8')).themes;
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['liquid', 'afterglow'];
const themes = ids.map((id) => Object.entries(presets).find(([, p]) => p.id === id)).map(([name, p]) => ({ name, ...p }));
const HOME = join(TEST_DIR, 'sixfold-home-perf');
process.env.SIXFOLD_HOME = HOME;
const EXTENSIONS = [join(ROOT_DIR, 'packages/themes'), join(ROOT_DIR, 'packages/makeover')];

const exe = await editorExecutable(process.env.VSCODE_VERSION || '1.149.0');
const appRoot = appRootOf(exe);
const appName = JSON.parse(readFileSync(join(appRoot, 'product.json'), 'utf8')).applicationName;
const html = () => readFileSync(join(appRoot, 'out/vs/code/electron-browser/workbench/workbench.html'), 'utf8');
const state = () => JSON.parse(readFileSync(join(HOME, `${appName}.json`), 'utf8'));
if (html().includes('sixfold:start')) throw new Error('the private copy is already patched; run node scripts/unpatch-test-copy.js first');
const until = async (what, fn, ms = 90_000) => {
  for (const end = Date.now() + ms; Date.now() < end; await wait(500)) { try { if (await fn()) return; } catch { /* not yet */ } }
  throw new Error(`timed out waiting for ${what}`);
};

// A 5,000-line TypeScript file with varied tokens, so the token-glow rules (Afterglow) have real work to do.
const ws = join(TEST_DIR, 'perf-workspace');
rmSync(ws, { recursive: true, force: true });
mkdirSync(ws, { recursive: true });
const lines = [];
for (let i = 0; i < 5000; i++) {
  const k = i % 5;
  lines.push(k === 0 ? `// Line ${i}: a comment with "a string" and a number ${i * 7}` : k === 1 ? `export const value${i}: number = ${i} * Math.PI; // ${'x'.repeat(i % 40)}`
    : k === 2 ? `function step${i}(input: string, count = ${i % 9}): boolean { return input.length > count && /\\d+/.test(input); }`
    : k === 3 ? `  if (value${i - 2} > ${i}) { console.log(\`template \${value${i - 2}}\`, true, null, undefined); }` : `class Item${i} extends Base implements Shape { readonly id = '${i}'; }`);
}
writeFileSync(join(ws, 'big.ts'), lines.join('\n'));

rmSync(HOME, { recursive: true, force: true });
mkdirSync(HOME, { recursive: true });
writeFileSync(join(HOME, `pending-${appName}.json`), JSON.stringify({ action: 'apply', theme: themes[0].name }));
let ed = await launch({ executable: exe, profile: 'perf', workspace: ws, extensions: EXTENSIONS, settings: harnessSettings(), cdp: false });
try { await until('the makeover to apply', () => state().layer3 && html().includes('sixfold:start')); } finally { await ed.close(); }

ed = await launch({ executable: exe, profile: 'perf', workspace: ws, extensions: EXTENSIONS, fresh: false });
const { page } = ed;
const results = [];
async function measure(label) {
  const ED = '.part.editor .editor-instance .monaco-editor .view-lines'; // not the chat input, which is also a Monaco editor
  await page.click(ED);
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+Home' : 'Control+Home');
  await wait(600);
  const box = await page.locator('.part.editor .editor-instance .monaco-editor').first().boundingBox(); // .view-lines is the full content height
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  const frames = page.evaluate(() => new Promise((resolve) => {
    const t = []; let last = performance.now(); const end = last + 5000;
    const tick = (now) => { t.push(now - last); last = now; if (now < end) requestAnimationFrame(tick); else resolve(t); };
    requestAnimationFrame(tick);
  }));
  for (let i = 0; i < 280; i++) { await page.mouse.wheel(0, 120); await wait(16); }
  const t = (await frames).slice(1).sort((a, b) => a - b);
  const pct = (p) => t[Math.min(t.length - 1, Math.floor(t.length * p))];
  const line = await page.evaluate(() => Math.min(...[...document.querySelectorAll('.part.editor .editor-instance .margin-view-overlays .line-numbers')].map((e) => +e.textContent).filter(Boolean)));
  if (!(line > 500)) throw new Error(`the editor did not scroll (top line ${line})`);
  const r = { label, frames: t.length, fps: +(t.length / (t.reduce((a, b) => a + b, 0) / 1000)).toFixed(1), p50: +pct(0.5).toFixed(1), p95: +pct(0.95).toFixed(1), p99: +pct(0.99).toFixed(1), over33ms: t.filter((x) => x > 33.4).length, reachedLine: line };
  results.push(r);
  console.log(JSON.stringify(r));
}
try {
  await wait(2500);
  await command(page, 'Notifications: Clear All Notifications');
  await openFile(page, 'big.ts');
  const userData = ed.userData;
  for (const t of themes) {
    writeSettings(settingsPath(userData), { ...readSettings(userData), 'workbench.colorTheme': t.name });
    await waitForThemeClass(page, t.themeClass);
    await measure(t.name);
  }
  writeSettings(settingsPath(userData), { ...readSettings(userData), 'workbench.colorTheme': 'Default Dark Modern' });
  await page.waitForFunction(() => !document.querySelector('.monaco-workbench').className.includes('sixfold'), null, { timeout: 20000 });
  await wait(800);
  await measure('Default Dark Modern (no skin rules match)');
  writeSettings(settingsPath(userData), { ...readSettings(userData), 'workbench.colorTheme': themes[0].name });
  await waitForThemeClass(page, themes[0].themeClass);
  await runCommand(page, 'Sixfold: Remove Full Makeover');
  await until('Remove to finish', () => !state().layer3 && !html().includes('sixfold:start'));
} finally {
  await ed.close();
}
writeFileSync(join(TEST_DIR, 'perf-scroll.json'), JSON.stringify({ editor: `VS Code ${JSON.parse(readFileSync(join(appRoot, 'package.json'), 'utf8')).version}`, platform: `${process.platform} ${process.arch}`, date: new Date().toISOString().slice(0, 10), results }, null, 2));
console.log(`results: ${join(TEST_DIR, 'perf-scroll.json')}`);
