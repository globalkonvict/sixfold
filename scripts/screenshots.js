// Screenshot harness: the full makeover (Layers 1–3) on a private VS Code copy, every theme on every surface.
// One editor window for the whole run, always closed, and the copy is restored (Remove) at the end.
// Usage: node scripts/screenshots.js [theme-id …]     Output: screenshots/<theme>-<surface>.jpg
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, runCommand, editorExecutable, TEST_DIR, ROOT } from './lib/editor.js';
import { createRequire } from 'node:module';
import { harnessSettings, appRootOf, openFile, command, wait, waitForThemeClass } from './lib/harness.js';

const { writeSettings } = createRequire(import.meta.url)('../packages/makeover/src/settings-file.js');

const VERSION = process.env.VSCODE_VERSION || '1.149.0';
const OUT = join(ROOT, 'screenshots');
const HOME = join(TEST_DIR, 'sixfold-home-shots');
process.env.SIXFOLD_HOME = HOME;
const presets = JSON.parse(readFileSync(join(ROOT, 'packages/makeover/presets.json'), 'utf8')).themes;
const all = Object.entries(presets).map(([name, p]) => ({ name, ...p }));
const only = process.argv.slice(2);
const themes = only.length ? all.filter((t) => only.includes(t.id)) : all;
const EXTENSIONS = [join(ROOT, 'packages/themes'), join(ROOT, 'packages/makeover'), join(ROOT, 'test/probe')];

const exe = await editorExecutable(VERSION);
const appRoot = appRootOf(exe);
const appName = JSON.parse(readFileSync(join(appRoot, 'product.json'), 'utf8')).applicationName;
const html = () => readFileSync(join(appRoot, 'out/vs/code/electron-browser/workbench/workbench.html'), 'utf8');
const state = () => JSON.parse(readFileSync(join(HOME, `${appName}.json`), 'utf8'));
if (html().includes('sixfold:start')) throw new Error('the private copy is already patched; run node scripts/unpatch-test-copy.js first');

async function until(what, fn, ms = 90_000) {
  for (const end = Date.now() + ms; Date.now() < end; await wait(500)) { try { if (await fn()) return; } catch { /* not yet */ } }
  throw new Error(`timed out waiting for ${what}`);
}

// 1. Apply the full makeover through the CLI hand-off (the same path `npx sixfold` takes on macOS).
rmSync(HOME, { recursive: true, force: true });
mkdirSync(HOME, { recursive: true });
writeFileSync(join(HOME, `pending-${appName}.json`), JSON.stringify({ action: 'apply', theme: themes[0].name }));
let ed = await launch({ executable: exe, profile: 'shots', extensions: EXTENSIONS, settings: harnessSettings({ 'chat.disableAIFeatures': false }), cdp: false }); // AI on: captures show the agent panel as users see it
try { await until('the makeover to apply', () => state().layer3 && html().includes('sixfold:start')); } finally { await ed.close(); }

// 2. Reload with the skin and capture.
mkdirSync(OUT, { recursive: true });
ed = await launch({ executable: exe, profile: 'shots', extensions: EXTENSIONS, fresh: false });
const { page } = ed;
const shot = async (theme, surface) => {
  await wait(450);
  await page.screenshot({ path: join(OUT, `${theme.id}-${surface}.jpg`), type: 'jpeg', quality: 88, scale: 'css' });
  console.log(`  ${theme.id}-${surface}`);
};
try {
  await wait(2500);
  for (const f of ['parser.rs', 'orders.ts']) await openFile(page, f);
  await page.keyboard.press('Control+`');
  await wait(1500);
  await page.keyboard.type('sh colors.sh', { delay: 5 });
  await page.keyboard.press('Enter');
  await wait(800);
  // The editor's "installation appears to be corrupt" notice is expected after patching (see the consent page); clear it.
  await command(page, 'Notifications: Clear All Notifications');

  for (const t of themes) {
    console.log(t.id);
    // As a user would: edit settings.json (comments and the extension's own entries are kept).
    writeSettings(join(ed.userData, 'User/settings.json'), { 'workbench.colorTheme': t.name }, { backup: false });
    await waitForThemeClass(page, t.themeClass);
    await wait(2500); // the preset (fonts, cursor) follows the theme switch
    await page.click('.part.editor .monaco-editor .view-lines', { position: { x: 300, y: 120 } });

    await shot(t, 'workbench');

    await page.keyboard.press('Meta+Shift+P');
    await page.waitForSelector('.quick-input-widget .quick-input-box input');
    await page.keyboard.type('view toggle', { delay: 5 });
    await wait(500);
    await page.keyboard.press('ArrowDown');
    await shot(t, 'palette');
    await page.keyboard.press('Escape');

    await page.click('.part.editor .monaco-editor .view-lines', { button: 'right', position: { x: 260, y: 160 } });
    await wait(500);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await shot(t, 'context-menu');
    await page.keyboard.press('Escape');

    await page.click('.explorer-folders-view .monaco-list-row >> nth=1', { button: 'right' });
    await wait(400);
    await page.keyboard.press('ArrowDown');
    await shot(t, 'menu');
    await page.keyboard.press('Escape');

    await page.keyboard.press('Meta+,');
    await page.waitForSelector('.settings-editor', { timeout: 15_000 }).catch(() => {});
    await wait(1200);
    await shot(t, 'settings');
    await page.keyboard.press('Meta+W');

    await runCommand(page, 'Sixfold Probe: Open Diff');
    await wait(1800);
    await shot(t, 'diff');
    await page.keyboard.press('Meta+W');

    await runCommand(page, 'Sixfold Probe: Notify');
    await wait(900);
    await shot(t, 'notification');
    await command(page, 'Notifications: Clear All Notifications');
  }

  // 3. Restore the copy with the real Remove command.
  await runCommand(page, 'Sixfold: Remove Full Makeover');
  await until('Remove to finish', () => !state().layer3 && !html().includes('sixfold:start'));
} finally {
  await ed.close();
}
console.log(existsSync(join(OUT, `${themes.at(-1).id}-notification.jpg`)) ? 'screenshots written; private copy restored' : 'incomplete');
