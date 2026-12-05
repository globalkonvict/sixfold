import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, chmodSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';

const require = createRequire(import.meta.url);
const injector = require('../../packages/makeover/src/injector.js');
const settingsFile = require('../../packages/makeover/src/settings-file.js');
const { assemble } = require('../../packages/makeover/src/skin.js');

const HTML = '<!DOCTYPE html>\n<html>\n\t<head>\n\t\t<meta charset="utf-8" />\n\t\t<link rel="stylesheet" href="../../../workbench/workbench.desktop.main.css">\n\t</head>\n\t<body></body>\n</html>\n';

function fakeApp(layout = 'electron-browser', version = '1.200.0') {
  const root = mkdtempSync(join(tmpdir(), 'sixfold-app-'));
  const dir = join(root, 'out/vs/code', layout, 'workbench');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'workbench.html'), HTML);
  writeFileSync(join(root, 'product.json'), JSON.stringify({ version, commit: 'abcdef1234567890', applicationName: 'fake' }));
  return { root, html: join(dir, 'workbench.html'), dir };
}
const files = { 'sixfold.css': 'a{}', 'sixfold.js': '//x', 'fonts/A/a.ttf': Buffer.from([1, 2, 3]) };

test('apply patches once, verify passes, re-apply is idempotent', () => {
  const app = fakeApp();
  const s = injector.apply(app.root, files);
  assert.equal(s.patched, true);
  injector.apply(app.root, { ...files, 'sixfold.css': 'b{}' });
  const text = readFileSync(app.html, 'utf8');
  assert.equal(text.split('<!-- sixfold:start -->').length, 2, 'exactly one marker block');
  assert.equal(readFileSync(join(app.dir, 'sixfold/sixfold.css'), 'utf8'), 'b{}');
  assert.ok(existsSync(join(app.dir, 'sixfold/fonts/A/a.ttf')));
});

test('remove restores the original byte for byte and leaves nothing behind', () => {
  const app = fakeApp();
  injector.apply(app.root, files);
  injector.remove(app.root);
  assert.equal(readFileSync(app.html, 'utf8'), HTML);
  assert.deepEqual(readdirSync(app.dir).sort(), ['workbench.html']);
});

test('remove without a backup (editor updated in place) strips the block exactly', () => {
  const app = fakeApp();
  injector.apply(app.root, files);
  // Simulate a different editor version: the backup for the running version does not exist.
  writeFileSync(join(app.root, 'product.json'), JSON.stringify({ version: '1.201.0', commit: 'ffff' }));
  injector.remove(app.root);
  assert.equal(readFileSync(app.html, 'utf8'), HTML);
  assert.ok(!readdirSync(app.dir).some((f) => f.endsWith('.bak')), 'stale backups are removed');
});

test('older electron-sandbox layout (Cursor) is found', () => {
  const app = fakeApp('electron-sandbox');
  assert.equal(injector.apply(app.root, files).patched, true);
  injector.remove(app.root);
  assert.equal(readFileSync(app.html, 'utf8'), HTML);
});

test('read-only install fails with READ_ONLY and a fix, and writes nothing', { skip: process.getuid?.() === 0 }, () => {
  const app = fakeApp();
  chmodSync(app.dir, 0o555);
  chmodSync(app.html, 0o444);
  try {
    assert.throws(() => injector.apply(app.root, files), (e) => e.code === 'READ_ONLY' && e.fix.length > 20);
    assert.equal(readFileSync(app.html, 'utf8'), HTML);
  } finally { chmodSync(app.dir, 0o755); chmodSync(app.html, 0o644); }
});

// Windows: Program Files is closed by folder permissions, which access() does not see; only a real write tells.
test('Windows: a folder whose permissions forbid writing fails with READ_ONLY, and writes nothing', { skip: process.platform !== 'win32' }, () => {
  const app = fakeApp();
  const icacls = (...args) => assert.equal(spawnSync('icacls', [app.dir, ...args], { encoding: 'utf8' }).status, 0, `icacls ${args.join(' ')}`);
  const before = readdirSync(app.dir);
  // Everyone: no writing or deleting, as for a standard user in Program Files. Not icacls's (W): it also denies SYNCHRONIZE, which blocks every open.
  icacls('/deny', '*S-1-1-0:(OI)(CI)(WD,AD,WEA,WA,DE,DC)');
  try {
    assert.throws(() => injector.apply(app.root, files), (e) => e.code === 'READ_ONLY');
    assert.deepEqual(readdirSync(app.dir), before); // no backup, no skin folder, no leftover write probe
    assert.equal(readFileSync(app.html, 'utf8'), HTML);
  } finally { icacls('/remove:d', '*S-1-1-0'); }
});

test('missing workbench.html is NOT_FOUND, never a crash', () => {
  const root = mkdtempSync(join(tmpdir(), 'sixfold-empty-'));
  assert.throws(() => injector.status(root), (e) => e.code === 'NOT_FOUND');
});

test('settings restore keeps comments and only reverts untouched keys', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sixfold-settings-'));
  const p = join(dir, 'settings.json');
  writeFileSync(p, '{\n  // my font\n  "editor.fontSize": 12,\n  "files.autoSave": "off"\n}\n');
  const state = { snapshot: { 'editor.fontSize': { has: true, value: 12 }, 'editor.fontFamily': { has: false } }, written: { 'editor.fontSize': 14, 'editor.fontFamily': 'Maple Mono' } };
  settingsFile.writeSettings(p, { 'editor.fontSize': 14, 'editor.fontFamily': 'Maple Mono' });
  assert.match(readFileSync(p, 'utf8'), /\/\/ my font/);
  // The user changes the font size by hand afterwards: restore must keep their value.
  settingsFile.writeSettings(p, { 'editor.fontSize': 16 }, { backup: false });
  settingsFile.restore(p, state);
  const after = settingsFile.readSettings(p);
  assert.equal(after['editor.fontSize'], 16);
  assert.equal(after['editor.fontFamily'], undefined);
  assert.equal(after['files.autoSave'], 'off');
  assert.match(readFileSync(p, 'utf8'), /\/\/ my font/);
  assert.ok(existsSync(`${p}.sixfold-backup`));
});

test('settings restore puts back only the theme-scoped variant entry', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sixfold-variant-'));
  const p = join(dir, 'settings.json');
  const mine = { '[Other Theme]': { 'editor.background': '#123456' } };
  writeFileSync(p, JSON.stringify({ 'workbench.colorCustomizations': { ...mine, '[Sixfold Noble Gas]': { 'focusBorder': '#8B5CFF' } }, 'editor.tokenColorCustomizations': { '[Sixfold Noble Gas]': { textMateRules: [] } } }));
  const state = { snapshot: {}, written: {}, variantSnapshot: {
    'workbench.colorCustomizations[Sixfold Noble Gas]': { has: false },
    'editor.tokenColorCustomizations[Sixfold Noble Gas]': { has: false },
  } };
  settingsFile.restore(p, state);
  const after = settingsFile.readSettings(p);
  assert.deepEqual(after['workbench.colorCustomizations'], mine, "the user's other theme customizations are kept");
  assert.equal(after['editor.tokenColorCustomizations'], undefined, 'an object left empty is removed');
});

test('effects switch off by resolving their blocks to "not all"', () => {
  const presets = { themes: { X: { id: 'x', themeClass: 'cls-x' } } };
  const dir = mkdtempSync(join(tmpdir(), 'sixfold-skin-'));
  writeFileSync(join(dir, 'x.css'), '@media (--sf-glow) { a { b: c } } @media (--sf-motion) { d { e: f } }');
  const on = assemble({ skinsDir: dir, fontsDir: null, presets, withFonts: false })['sixfold.css'];
  const off = assemble({ skinsDir: dir, fontsDir: null, presets, effects: { glow: false, motion: false }, withFonts: false })['sixfold.css'];
  assert.match(on, /@media all \{ a/);
  assert.match(on, /@media \(prefers-reduced-motion: no-preference\)/);
  assert.match(off, /@media not all \{ a/);
  assert.doesNotMatch(off, /--sf-glow|--sf-motion\)/);
  assert.match(on, /\.monaco-workbench\.cls-x \{/);
});
