import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, symlinkSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const { parseArgs, themeName, appRootFromCli } = createRequire(import.meta.url)('../../packages/installer/src/cli.js');

test('arguments: command, repeatable editors, flags, and a missing value is an error', () => {
  const o = parseArgs(['uninstall', '--editor', 'code', '--editor', 'cursor', '--dry-run', '-y']);
  assert.equal(o.command, 'uninstall');
  assert.deepEqual(o.editors, ['code', 'cursor']);
  assert.ok(o.dryRun && o.yes);
  assert.equal(parseArgs([]).command, 'install');
  assert.equal(parseArgs(['--help']).command, 'help');
  assert.throws(() => parseArgs(['--theme']), /needs a value/);
  assert.throws(() => parseArgs(['--bogus']), /Unknown argument/);
});

test('theme names: short, hyphenated, full and wrong', () => {
  assert.equal(themeName('hardwire'), 'Sixfold Hardwire');
  assert.equal(themeName('noble-gas'), 'Sixfold Noble Gas');
  assert.equal(themeName('Sixfold Soft Serve'), 'Sixfold Soft Serve');
  assert.equal(themeName('SOFT SERVE'), 'Sixfold Soft Serve');
  assert.equal(themeName('dracula'), undefined);
});

test('app folder from a CLI: macOS bundle, Linux symlink, Windows versioned folder, Snap-like wrapper', () => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'sixfold-cli-')));
  const app = (dir) => { mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, 'product.json'), '{}'); return dir; };
  // macOS: <X>.app/Contents/Resources/app/bin/code
  if (process.platform !== 'win32') { // a macOS layout; Windows paths use backslashes
    const mac = app(join(root, 'Visual Studio Code.app/Contents/Resources/app'));
    mkdirSync(join(mac, 'bin')); writeFileSync(join(mac, 'bin/code'), '');
    assert.equal(appRootFromCli(join(mac, 'bin/code')), mac);
  }
  // Linux: /usr/bin/code -> /usr/share/code/bin/code, app in /usr/share/code/resources/app
  const share = join(root, 'usr/share/code');
  app(join(share, 'resources/app'));
  mkdirSync(join(share, 'bin')); writeFileSync(join(share, 'bin/code'), '');
  if (process.platform !== 'win32') { // creating symlinks needs developer mode on Windows
    mkdirSync(join(root, 'usr/bin'), { recursive: true }); symlinkSync(join(share, 'bin/code'), join(root, 'usr/bin/code'));
    assert.equal(appRootFromCli(join(root, 'usr/bin/code')), join(share, 'resources/app'));
  }
  // Windows: <install>/bin/code.cmd with resources in <install>/<commit>/resources/app
  const win = join(root, 'Microsoft VS Code');
  app(join(win, 'abc123/resources/app'));
  mkdirSync(join(win, 'bin')); writeFileSync(join(win, 'bin/code.cmd'), '');
  assert.equal(appRootFromCli(join(win, 'bin/code.cmd')), join(win, 'abc123/resources/app'));
  // A wrapper with no app folder nearby (Snap): null, so the skin is skipped with an explanation.
  mkdirSync(join(root, 'snap/bin'), { recursive: true }); writeFileSync(join(root, 'snap/bin/code'), '');
  assert.equal(appRootFromCli(join(root, 'snap/bin/code')), null);
});

test('editor CLI: retries only the Antigravity "is NOT registered" crash', { skip: process.platform === 'win32' }, () => {
  const { runEditor } = createRequire(import.meta.url)('../../packages/installer/src/cli.js');
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'sixfold-cli-')));
  const fake = (body) => { const f = join(dir, `fake-${Math.random().toString(36).slice(2)}`); writeFileSync(f, `#!/bin/sh\n${body}\n`, { mode: 0o755 }); return f; };
  // Crashes twice, then succeeds.
  const flaky = fake(`n=$(cat "${dir}/count" 2>/dev/null || echo 0); echo $((n + 1)) > "${dir}/count"; [ "$n" -ge 2 ] && { echo installed; exit 0; }; echo "depends on antigravityAnalytics which is NOT registered." >&2; exit 1`);
  assert.match(runEditor({ cli: flaky }, ['--install-extension', 'x.vsix'], {}), /installed/);
  assert.equal(readFileSync(join(dir, 'count'), 'utf8').trim(), '3');
  // Any other failure is reported at once.
  writeFileSync(join(dir, 'count'), '0');
  const broken = fake(`n=$(cat "${dir}/count"); echo $((n + 1)) > "${dir}/count"; echo "Extension not found" >&2; exit 1`);
  assert.throws(() => runEditor({ cli: broken }, ['--uninstall-extension', 'x'], {}), /Extension not found/);
  assert.equal(readFileSync(join(dir, 'count'), 'utf8').trim(), '1');
});
