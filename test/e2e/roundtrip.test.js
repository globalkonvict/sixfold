// Patch → verify → rollback round trip on a private VS Code copy (never the user's install).
// Route 1: extension (development path) applies via the CLI hand-off, the skin is checked live, the Remove command undoes it.
// Route 2: the packaged VSIXes are installed, applied, then uninstalled; the vscode:uninstall hook must undo everything.
// Route 3: `npx sixfold install` (the bundled CLI) installs and hands off, the editor applies on start, and
//          `npx sixfold rollback` restores from a terminal (macOS App Management may refuse the file part; then
//          `npx sixfold uninstall` and the uninstall hook finish it).
// Route 4: an editor update replaces workbench.html; on the next start the extension offers "Re-apply", one click
//          puts the skin back, and Remove still restores the original.
// All must leave the workbench folder byte-identical and the user settings as they were. One editor window at a time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, rmSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { spawnSync } from 'node:child_process';
import { homedir } from 'node:os';
import { isDeepStrictEqual } from 'node:util';
import { resolveCliPathFromVSCodeExecutablePath } from '@vscode/test-electron';
import { launch, runCommand, dismissFirstRun, editorExecutable, TEST_DIR, ROOT } from '../../scripts/lib/editor.js';
import { harnessSettings, appRootOf } from '../../scripts/lib/harness.js';

const VERSION = process.env.VSCODE_VERSION || '1.149.0';
const HOME = join(TEST_DIR, 'sixfold-home');
process.env.SIXFOLD_HOME = HOME; // passed to the editor, so state and hand-off files stay inside .vscode-test
const THEMES = join(ROOT, 'packages/themes');
const MAKEOVER = join(ROOT, 'packages/makeover');
const pkgVersion = JSON.parse(readFileSync(join(MAKEOVER, 'package.json'), 'utf8')).version;

function hashTree(dir) {
  const h = createHash('sha256');
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = join(d, e.name);
      h.update(relative(dir, p));
      if (e.isDirectory()) walk(p);
      else h.update(readFileSync(p));
    }
  };
  walk(dir);
  return h.digest('hex');
}

async function until(what, fn, ms = 90_000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { if (await fn()) return; } catch { /* not yet */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`timed out waiting for ${what}`);
}

const exe = await editorExecutable(VERSION);
// Forks name their CLI differently (codium, antigravity-ide): SIXFOLD_EDITOR plus SIXFOLD_EDITOR_CLI test another editor.
const editorCli = process.env.SIXFOLD_EDITOR_CLI || resolveCliPathFromVSCodeExecutablePath(exe);
const appRoot = appRootOf(exe);
const appName = JSON.parse(readFileSync(join(appRoot, 'product.json'), 'utf8')).applicationName;
const workbenchDir = ['electron-browser', 'electron-sandbox'].map((l) => join(appRoot, 'out/vs/code', l, 'workbench')).find((d) => existsSync(join(d, 'workbench.html')));
const html = () => readFileSync(join(workbenchDir, 'workbench.html'), 'utf8');
const state = () => JSON.parse(readFileSync(join(HOME, `${appName}.json`), 'utf8'));
const pending = (request) => { mkdirSync(HOME, { recursive: true }); writeFileSync(join(HOME, `pending-${appName}.json`), JSON.stringify(request)); };
const settingsOf = (userData) => JSON.parse(readFileSync(join(userData, 'User/settings.json'), 'utf8'));
// Every key Sixfold can write. Restored means: these and every baseline key are back to the baseline. Keys the editor
// adds by itself on first start (Cursor writes window.autoDetectColorScheme and its own cursor.* keys) are not ours.
const SIXFOLD_KEYS = new Set(['workbench.colorTheme', 'workbench.colorCustomizations', 'editor.tokenColorCustomizations', 'editor.semanticTokenColorCustomizations',
  ...Object.values(JSON.parse(readFileSync(join(MAKEOVER, 'presets.json'), 'utf8')).themes).flatMap((t) => Object.keys(t.settings))]);
const settingsRestored = (s) => [...new Set([...Object.keys(baseline), ...SIXFOLD_KEYS])].every((k) => isDeepStrictEqual(s[k], baseline[k]));

assert.ok(!html().includes('sixfold:start'), `the private copy is already patched; run "npx sixfold rollback --app ${appRoot}" first`);
const original = hashTree(workbenchDir);
const baseline = harnessSettings();
const realStateDir = join(homedir(), '.sixfold');
const realStateBefore = existsSync(realStateDir);

test('route 1: hand-off apply, live skin, Remove command restores everything', { timeout: 300_000 }, async () => {
  rmSync(HOME, { recursive: true, force: true });
  pending({ action: 'apply', theme: 'Sixfold Soft Serve' });
  let ed = await launch({ executable: exe, profile: 'roundtrip', extensions: [THEMES, MAKEOVER], settings: baseline, cdp: false });
  try {
    await until('the extension to apply the skin', () => state().layer3 && html().includes('sixfold:start'));
    const s = settingsOf(ed.userData);
    assert.equal(s['workbench.colorTheme'], 'Sixfold Soft Serve');
    assert.match(String(s['editor.fontFamily']), /Maple Mono/);
  } finally { await ed.close(); }
  assert.ok(existsSync(join(workbenchDir, 'sixfold/sixfold.css')));
  assert.ok(readdirSync(workbenchDir).some((f) => f.includes('.sixfold-') && f.endsWith('.bak')), 'backup written');

  ed = await launch({ executable: exe, profile: 'roundtrip', extensions: [THEMES, MAKEOVER], fresh: false });
  try {
    const { page } = ed;
    await page.waitForSelector('.monaco-workbench.globalkonvict-sixfold-themes-themes-soft-serve-json', { timeout: 60_000 });
    const live = await page.evaluate(async () => {
      await document.fonts.ready;
      const sheet = [...document.styleSheets].find((s) => s.href?.includes('sixfold/sixfold.css'));
      return {
        rules: sheet?.cssRules.length || 0,
        font: getComputedStyle(document.querySelector('.monaco-workbench')).fontFamily,
        nunito: document.fonts.check('500 13px Nunito'),
        script: Boolean(document.querySelector('script[src*="sixfold/sixfold.js"]')),
      };
    });
    assert.ok(live.rules > 20, `skin stylesheet loaded (${live.rules} rules)`);
    assert.match(live.font, /Nunito/);
    assert.ok(live.nunito, 'bundled Nunito loaded through @font-face');
    assert.ok(live.script, 'menu loader script present');

    await runCommand(page, 'Sixfold: Remove Full Makeover');
    await until('Remove to finish', () => !state().layer3 && !state().layer2 && !html().includes('sixfold:start'));
    await until('settings to be restored', () => settingsRestored(settingsOf(ed.userData)));
  } finally { await ed.close(); }

  assert.equal(hashTree(workbenchDir), original, 'workbench folder byte-identical after Remove');
  assert.ok(settingsRestored(settingsOf(join(TEST_DIR, 'profiles/roundtrip/user-data'))), 'settings as they were');
});

test('route 2: installed VSIX, uninstall hook restores everything', { timeout: 300_000 }, async () => {
  const vsix = (name) => join(ROOT, 'dist', `${name}-${pkgVersion}.vsix`);
  assert.ok(existsSync(vsix('sixfold')) && existsSync(vsix('sixfold-themes')), 'run `npm run package` first');
  rmSync(HOME, { recursive: true, force: true });
  rmSync(join(TEST_DIR, 'profiles/uninstall'), { recursive: true, force: true });
  const userData = join(TEST_DIR, 'profiles/uninstall/user-data');
  const extDir = join(TEST_DIR, 'profiles/uninstall/extensions');
  mkdirSync(join(userData, 'User'), { recursive: true });
  writeFileSync(join(userData, 'User/settings.json'), JSON.stringify(baseline, null, 2));
  const cli = (...args) => {
    let r; // Antigravity's CLI crashes on about 2 runs in 5 ("... is NOT registered"): retry that crash only, as the installer does.
    for (let i = 0; i < 5 && !(r?.status === 0 || (r && !/is NOT registered/.test(r.stderr + r.stdout))); i++) {
      r = spawnSync(editorCli, [`--user-data-dir=${userData}`, `--extensions-dir=${extDir}`, ...args], { encoding: 'utf8', env: { ...process.env, ELECTRON_RUN_AS_NODE: undefined } });
    }
    assert.equal(r.status, 0, r.stderr || r.stdout);
  };
  cli('--install-extension', vsix('sixfold-themes'), '--install-extension', vsix('sixfold'));

  pending({ action: 'apply', theme: 'Sixfold Soft Serve' });
  let ed = await launch({ executable: exe, profile: 'uninstall', fresh: false, cdp: false });
  try {
    await until('the installed extension to apply the skin', () => state().layer3 && html().includes('sixfold:start'));
  } finally { await ed.close(); }
  assert.equal(settingsOf(userData)['workbench.colorTheme'], 'Sixfold Soft Serve');

  cli('--uninstall-extension', 'globalkonvict.sixfold');
  // VS Code marks an uninstalled extension obsolete, then deletes it and runs its vscode:uninstall hook during the
  // shared process clean-up of a later start. Restart (one window at a time) until the hook has run.
  const restored = () => !html().includes('sixfold:start') && !existsSync(join(workbenchDir, 'sixfold')) && settingsRestored(settingsOf(userData));
  for (let i = 0; i < 3 && !restored(); i++) {
    ed = await launch({ executable: exe, profile: 'uninstall', fresh: false, cdp: false });
    try { await until('the uninstall hook', restored, 40_000); } catch { /* try one more restart */ } finally { await ed.close(); }
  }
  assert.ok(restored(), 'the uninstall hook restored workbench.html and settings');
  assert.ok(!existsSync(join(extDir, `globalkonvict.sixfold-${pkgVersion}`)), 'the extension folder is gone');
  assert.equal(hashTree(workbenchDir), original, 'workbench folder byte-identical after uninstall');
  assert.equal(existsSync(realStateDir), realStateBefore, 'nothing written to the real ~/.sixfold');
});

test('route 3: npx sixfold install, editor applies on start, rollback/uninstall restore everything', { timeout: 400_000 }, async () => {
  const cliJs = join(ROOT, 'packages/installer/dist/cli.cjs');
  assert.ok(existsSync(cliJs), 'run `npm run build` first');
  rmSync(HOME, { recursive: true, force: true });
  rmSync(join(TEST_DIR, 'profiles/cli'), { recursive: true, force: true });
  const userData = join(TEST_DIR, 'profiles/cli/user-data');
  const extDir = join(TEST_DIR, 'profiles/cli/extensions');
  mkdirSync(join(userData, 'User'), { recursive: true });
  writeFileSync(join(userData, 'User/settings.json'), JSON.stringify(baseline, null, 2));
  const sixfold = (...args) => spawnSync(process.execPath, [cliJs, ...args, '--cli', editorCli, '--user-data-dir', userData, '--extensions-dir', extDir], { encoding: 'utf8', env: { ...process.env, SIXFOLD_HOME: HOME } });

  const inst = sixfold('install', '--theme', 'hardwire', '--vsix-dir', join(ROOT, 'dist'), '--yes');
  assert.equal(inst.status, 0, inst.stderr);
  assert.match(inst.stdout, /installed globalkonvict\.sixfold-themes \+ globalkonvict\.sixfold/);
  assert.ok(existsSync(join(HOME, `pending-${appName}.json`)), 'hand-off written');
  assert.ok(existsSync(join(userData, 'User/settings.json.sixfold-backup')), 'settings backed up');

  let ed = await launch({ executable: exe, profile: 'cli', fresh: false, cdp: false });
  try {
    await until('the editor to apply the hand-off', () => state().layer3 && html().includes('sixfold:start'));
  } finally { await ed.close(); }
  assert.equal(settingsOf(userData)['workbench.colorTheme'], 'Sixfold Hardwire');
  assert.equal(settingsOf(userData)['editor.fontFamily'].split(',')[0], "'JetBrains Mono'");

  const rb = sixfold('rollback');
  assert.ok(settingsRestored(settingsOf(userData)), `rollback restored the settings\n${rb.stdout}${rb.stderr}`);
  if (html().includes('sixfold:start')) {
    assert.match(rb.stdout, /App Management/, 'a refused rollback explains the macOS fix');
    assert.equal(sixfold('uninstall').status, 0);
    const restored = () => !html().includes('sixfold:start') && !existsSync(join(workbenchDir, 'sixfold'));
    for (let i = 0; i < 3 && !restored(); i++) {
      ed = await launch({ executable: exe, profile: 'cli', fresh: false, cdp: false });
      try { await until('the uninstall hook', restored, 40_000); } catch { /* one more restart */ } finally { await ed.close(); }
    }
  }
  assert.equal(hashTree(workbenchDir), original, 'workbench folder byte-identical');
  assert.ok(settingsRestored(settingsOf(userData)), 'settings as they were');
  assert.equal(existsSync(realStateDir), realStateBefore, 'nothing written to the real ~/.sixfold');
});

test('route 4: an editor update removes the skin, one click re-applies it', { timeout: 300_000 }, async () => {
  rmSync(HOME, { recursive: true, force: true });
  pending({ action: 'apply', theme: 'Sixfold Liquid' });
  let ed = await launch({ executable: exe, profile: 'update', extensions: [THEMES, MAKEOVER], settings: baseline, cdp: false });
  try { await until('the extension to apply the skin', () => state().layer3 && html().includes('sixfold:start')); } finally { await ed.close(); }

  // An update replaces the whole app, workbench.html included. On macOS only the editor may write its own bundle, so
  // the probe extension restores the original from inside the editor, in a separate profile.
  const out = join(TEST_DIR, 'update-probe.json');
  rmSync(out, { force: true });
  Object.assign(process.env, { SIXFOLD_PROBE_OUT: out, SIXFOLD_PROBE_INJECT: join(MAKEOVER, 'src/injector.js') });
  delete process.env.SIXFOLD_PROBE_CSS;
  ed = await launch({ executable: exe, profile: 'update-sim', extensions: [join(ROOT, 'test/probe')], cdp: false });
  try { await until('the simulated update', () => existsSync(out)); } finally {
    await ed.close();
    delete process.env.SIXFOLD_PROBE_OUT;
    delete process.env.SIXFOLD_PROBE_INJECT;
  }
  assert.equal(hashTree(workbenchDir), original, 'the simulated update left the original workbench');
  assert.ok(state().layer3, 'Sixfold still records the skin as wanted');

  ed = await launch({ executable: exe, profile: 'update', extensions: [THEMES, MAKEOVER], fresh: false });
  try {
    const { page } = ed;
    const reapply = page.locator('.notification-list-item', { hasText: 'An editor update removed the Sixfold makeover' }).locator('.monaco-button', { hasText: 'Re-apply' });
    await reapply.waitFor({ timeout: 60_000 });
    await dismissFirstRun(page);
    await reapply.click();
    await until('the one-click re-apply', () => state().layer3 && html().includes('sixfold:start'));
    assert.ok(existsSync(join(workbenchDir, 'sixfold/sixfold.css')), 're-applied skin files');

    await runCommand(page, 'Sixfold: Remove Full Makeover');
    await until('Remove to finish', () => !state().layer3 && !state().layer2 && !html().includes('sixfold:start'));
    await until('settings to be restored', () => settingsRestored(settingsOf(ed.userData)));
  } finally { await ed.close(); }
  assert.equal(hashTree(workbenchDir), original, 'workbench folder byte-identical after Remove');
  assert.equal(existsSync(realStateDir), realStateBefore, 'nothing written to the real ~/.sixfold');
});
