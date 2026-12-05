// Layer 1 alone: the theme extension only (no makeover, no preset), all six themes in one editor window.
// Usage: node scripts/layer1-shots.js     (SIXFOLD_EDITOR=<executable> for a fork)
// Output: .vscode-test/layer1/<editor>-<theme>.jpg and a montage .vscode-test/layer1/<editor>.jpg
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { launch, editorExecutable, dismissFirstRun, TEST_DIR, ROOT } from './lib/editor.js';
import { harnessSettings, setSettings, appRootOf, openFile, command, wait, waitForThemeClass } from './lib/harness.js';

const exe = await editorExecutable(process.env.VSCODE_VERSION || '1.149.0');
const product = JSON.parse(readFileSync(join(appRootOf(exe), 'product.json'), 'utf8'));
const OUT = join(TEST_DIR, 'layer1');
mkdirSync(OUT, { recursive: true });
const themes = Object.entries(JSON.parse(readFileSync(join(ROOT, 'packages/makeover/presets.json'), 'utf8')).themes).map(([name, p]) => ({ name, ...p }));

// AI on, so captures show the agent panel as users see it. Not in Antigravity: its agent panel signs in with the
// Mac owner's real Google account (shared keychain) and greets them by name.
const AI = { 'chat.disableAIFeatures': product.applicationName === 'antigravity-ide' };
const ed = await launch({ executable: exe, profile: 'layer1', extensions: [join(ROOT, 'packages/themes')], settings: harnessSettings(AI) });
const { page, userData } = ed;
const files = [];
try {
  await wait(2500);
  await dismissFirstRun(page);
  await command(page, 'Notifications: Clear All Notifications');
  for (const f of ['parser.rs', 'orders.ts']) await openFile(page, f);
  await page.keyboard.press('Control+`');
  await wait(1500);
  await page.keyboard.type('sh colors.sh', { delay: 5 });
  await page.keyboard.press('Enter');
  for (const t of themes) {
    setSettings(userData, harnessSettings({ 'workbench.colorTheme': t.name, ...AI }));
    await waitForThemeClass(page, t.themeClass);
    await wait(1200);
    const file = join(OUT, `${product.applicationName}-${t.id}.jpg`);
    await page.screenshot({ path: file, type: 'jpeg', quality: 85, scale: 'css' });
    files.push([t.id, file]);
    console.log(`  ${t.id}`);
  }
} finally { await ed.close(); }

// One montage per editor, to look at all six together.
const browser = await chromium.launch();
try {
  const tiles = files.map(([id, f]) => `<figure><img src="data:image/jpeg;base64,${readFileSync(f).toString('base64')}"><figcaption>${id}</figcaption></figure>`).join('');
  const p = await browser.newPage({ viewport: { width: 2400, height: 1000 } });
  await p.setContent(`<style>body{margin:0;background:#15131C;color:#EDEAF4;font:600 22px system-ui}main{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;padding:16px}figure{margin:0}img{width:100%;display:block}figcaption{padding:8px 0 0}</style><main><h1 style="grid-column:1/-1;margin:0">${product.nameLong} ${product.version}: Layer 1 only</h1>${tiles}</main>`);
  await p.screenshot({ path: join(OUT, `${product.applicationName}.jpg`), type: 'jpeg', quality: 80, fullPage: true });
} finally { await browser.close(); }
console.log(`montage: ${join(OUT, `${product.applicationName}.jpg`)}`);
