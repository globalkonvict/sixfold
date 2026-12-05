// Usage: node scripts/real-update.js   (private copies in .vscode-test only; one editor window at a time)
// A real editor update on a private copy: VS Code 1.148.0 with the full makeover, then its app is replaced by 1.149.0
// (as the macOS updater swaps the whole bundle). Expect the Re-apply notice, one click, then Remove restores 1.149 exactly.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { spawnSync } from 'node:child_process';
import { downloadAndUnzipVSCode } from '@vscode/test-electron';
import { launch, runCommand, dismissFirstRun, editorExecutable, TEST_DIR, ROOT } from './lib/editor.js';
import { harnessSettings } from './lib/harness.js';

const appOf = (exe) => exe.match(/^(.*?\.app)\//)[1];
const oldExe = await downloadAndUnzipVSCode('1.148.0'), newExe = await editorExecutable('1.149.0');
const SIM = join(TEST_DIR, 'update-sim'), TRASH = join(TEST_DIR, 'trash');
const HOME = join(TEST_DIR, 'sixfold-home-update'); process.env.SIXFOLD_HOME = HOME;
const APP = join(SIM, 'Visual Studio Code.app');
const exeIn = (exe) => join(APP, relative(appOf(exe), exe));
const wbDir = (app) => join(app, 'Contents/Resources/app/out/vs/code/electron-browser/workbench');
const html = () => readFileSync(join(wbDir(APP), 'workbench.html'), 'utf8');
const state = () => JSON.parse(readFileSync(join(HOME, 'code.json'), 'utf8'));
const version = () => JSON.parse(readFileSync(join(APP, 'Contents/Resources/app/product.json'), 'utf8')).version;
const hashTree = (dir) => { const h = createHash('sha256'); const walk = (d) => { for (const n of readdirSync(d).sort()) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else h.update(relative(dir, p)).update(readFileSync(p)); } }; walk(dir); return h.digest('hex'); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (what, fn, ms = 90_000) => { for (const end = Date.now() + ms; Date.now() < end; await wait(500)) { try { if (await fn()) return; } catch {} } throw new Error(`timed out waiting for ${what}`); };
const toTrash = (p) => { if (existsSync(p)) { mkdirSync(TRASH, { recursive: true }); renameSync(p, join(TRASH, `${Date.now()}-${p.split('/').pop()}`)); } };
const EXT = [join(ROOT, 'packages/themes'), join(ROOT, 'packages/makeover')];
const settingsOf = (ud) => JSON.parse(readFileSync(join(ud, 'User/settings.json'), 'utf8'));

toTrash(SIM); mkdirSync(SIM, { recursive: true });
rmSync(HOME, { recursive: true, force: true }); mkdirSync(HOME, { recursive: true });
assert(spawnSync('ditto', [appOf(oldExe), APP]).status === 0, 'copy 1.148');
console.log('installed', version());

// 1. The full makeover on 1.148, applied by the editor itself (hand-off), as `npx sixfold` does on macOS.
writeFileSync(join(HOME, 'pending-code.json'), JSON.stringify({ action: 'apply', theme: 'Sixfold Noble Gas' }));
let ed = await launch({ executable: exeIn(oldExe), profile: 'real-update', extensions: EXT, settings: harnessSettings(), cdp: false });
try { await until('the skin on 1.148', () => state().layer3 && html().includes('sixfold:start')); } finally { await ed.close(); }
console.log('1.148 patched; Sixfold recorded', JSON.stringify(state().stamp ?? state().layer3));

// 2. The update: the app is replaced wholesale. (Renaming the parent folder, not the bundle: macOS guards bundles.)
renameSync(SIM, `${SIM}-old`); mkdirSync(SIM);
assert(spawnSync('ditto', [appOf(newExe), APP]).status === 0, 'copy 1.149');
console.log('updated to', version(), '| patched after update:', html().includes('sixfold:start'));

// 3. Next start: the notice, one click, then Remove.
ed = await launch({ executable: exeIn(newExe), profile: 'real-update', extensions: EXT, fresh: false });
try {
  const { page } = ed;
  const reapply = page.locator('.notification-list-item', { hasText: 'An editor update removed the Sixfold makeover' }).locator('.monaco-button', { hasText: 'Re-apply' });
  await reapply.waitFor({ timeout: 60_000 });
  console.log('notice shown');
  await dismissFirstRun(page);
  await reapply.click();
  await until('the one-click re-apply', () => state().layer3 && html().includes('sixfold:start'));
  assert(existsSync(join(wbDir(APP), 'sixfold/sixfold.css')), 'skin files on 1.149');
  console.log('re-applied on', version());
  await runCommand(page, 'Sixfold: Remove Full Makeover');
  await until('Remove', () => !state().layer3 && !html().includes('sixfold:start'));
  await until('settings restored', () => { const s = settingsOf(ed.userData); return !('workbench.colorTheme' in s) || s['workbench.colorTheme'] === harnessSettings()['workbench.colorTheme']; });
} finally { await ed.close(); }
const same = hashTree(wbDir(APP)) === hashTree(wbDir(appOf(newExe)));
console.log('1.149 workbench byte-identical to a clean 1.149 after Remove:', same);
toTrash(`${SIM}-old`); toTrash(SIM);
if (!same) process.exit(1);
function assert(ok, what) { if (!ok) throw new Error(`failed: ${what}`); }
