// Before/after captures for the product icon set (Layer 1 only, nothing patched): the same workbench with the
// editor's default product icons and with Sixfold Icons. One editor window, closed at the end.
//   node scripts/icon-captures.js  →  screenshots/icons-before.png, icons-after.png, icons-before-after.png
import { join } from 'node:path';
import { writeFileSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { launch, editorExecutable, ROOT } from './lib/editor.js';
import { harnessSettings, openFile, command, wait, waitForThemeClass } from './lib/harness.js';

const exe = await editorExecutable(process.env.VSCODE_VERSION || '1.149.0');
const THEME = process.argv.slice(2).find((a) => !a.startsWith('--')) || 'Sixfold Afterglow';
// The makeover only shows its first-run notice here (nothing is applied without consent, and its state stays in
// .vscode-test); it is loaded because a development host with the declarative theme extension alone ignores the
// startup theme in VS Code 1.149 (docs/DECISIONS.md, D20).
process.env.SIXFOLD_HOME = join(ROOT, '.vscode-test/sixfold-home-icons');
const compose = process.argv.includes('--compose-only'); // re-crop existing captures without opening an editor
const ed = compose ? null : await launch({ executable: exe, profile: 'icons', extensions: [join(ROOT, 'packages/themes'), join(ROOT, 'packages/makeover')], settings: harnessSettings({ 'workbench.colorTheme': THEME, 'workbench.productIconTheme': 'Default' }) });
const OUT = join(ROOT, 'screenshots');
// Activity bar, explorer and tab actions, then the panel header with its actions and the status bar.
const clips = [{ x: 0, y: 0, width: 720, height: 260 }, { x: 0, y: 540, width: 1440, height: 320 }];
if (ed) try {
  const { page } = ed;
  for (const f of ['parser.rs', 'orders.ts']) await openFile(page, f);
  await page.keyboard.press('Control+`');
  await wait(2000);
  await command(page, 'Notifications: Clear All Notifications');
  for (const [name, iconTheme] of [['before', 'Default'], ['after', 'sixfold-icons']]) {
    writeFileSync(join(ed.userData, 'User/settings.json'), JSON.stringify(harnessSettings({ 'workbench.colorTheme': THEME, 'workbench.productIconTheme': iconTheme }), null, 2));
    await waitForThemeClass(page, `globalkonvict-sixfold-themes-themes-${THEME.replace('Sixfold ', '').toLowerCase().replace(' ', '-')}-json`);
    await wait(2000);
    await page.mouse.move(700, 450);
    await page.screenshot({ path: join(OUT, `icons-${name}.png`), scale: 'css' });
    console.log(`screenshots/icons-${name}.png`);
  }
} finally { await ed.close(); }

// Side-by-side crops at 2x, before on the left.
const img = (n) => `data:image/png;base64,${readFileSync(join(OUT, `icons-${n}.png`)).toString('base64')}`;
const crop = (n, c) => `<div style="width:${c.width}px;height:${c.height}px;background:url(${img(n)}) no-repeat -${c.x}px -${c.y}px;"></div>`;
const b = await chromium.launch({ channel: 'chrome', headless: true });
const p = await b.newPage({ deviceScaleFactor: 2, viewport: { width: 1500, height: 900 } });
await p.setContent(`<style>body{margin:0;background:#15131C;font:600 14px system-ui;color:#EDEAF4}main{display:grid;gap:12px;padding:16px;width:max-content}h2{margin:4px 0;font-size:14px}</style><main>
${clips.map((c) => `<h2>Default icons</h2>${crop('before', c)}<h2>Sixfold Icons</h2>${crop('after', c)}`).join('')}</main>`);
await p.locator('main').screenshot({ path: join(OUT, 'icons-before-after.png') });
await b.close();
console.log('screenshots/icons-before-after.png');
