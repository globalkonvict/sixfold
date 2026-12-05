// Layer 3 injector. Shared by the extension and the CLI (CommonJS so both can load it with no build step).
// It adds one <link> between marker comments in workbench.html and owns one folder next to it. Nothing else is touched.
'use strict';
const fs = require('fs');
const path = require('path');

const START = '<!-- sixfold:start -->';
const END = '<!-- sixfold:end -->';
const SKIN_DIR = 'sixfold';
const LINK = `${START}<link rel="stylesheet" href="./${SKIN_DIR}/sixfold.css"><script src="./${SKIN_DIR}/sixfold.js"></script>${END}`;

// Paths differ across versions and forks; probe newest layout first.
const CANDIDATES = [
  'out/vs/code/electron-browser/workbench/workbench.html',
  'out/vs/code/electron-sandbox/workbench/workbench.html',
  'out/vs/code/electron-sandbox/workbench/workbench.esm.html',
];

class InjectorError extends Error {
  constructor(code, message, fix) { super(message); this.code = code; this.fix = fix; }
}

function locate(appRoot) {
  for (const rel of CANDIDATES) {
    const html = path.join(appRoot, rel);
    if (fs.existsSync(html)) return { html, dir: path.dirname(html), skinDir: path.join(path.dirname(html), SKIN_DIR) };
  }
  throw new InjectorError('NOT_FOUND', `No workbench.html found under ${appRoot}. This editor's layout is not supported yet.`,
    'Open an issue with your editor name and version (Help > About).');
}

function product(appRoot) {
  try { return JSON.parse(fs.readFileSync(path.join(appRoot, 'product.json'), 'utf8')); } catch { return {}; }
}

/** Version stamp of the installed editor, e.g. "1.149.0-fd90a6de". */
function stamp(appRoot) {
  const p = product(appRoot);
  return `${p.version || '0.0.0'}-${(p.commit || 'nocommit').slice(0, 8)}`;
}

const backupPath = (html, s) => `${html}.sixfold-${s}.bak`;
const isPatched = (text) => text.includes(START);
const strip = (text) => {
  const a = text.indexOf(START);
  const b = text.indexOf(END);
  return a === -1 || b === -1 ? text : text.slice(0, a) + text.slice(b + END.length);
};

function status(appRoot) {
  const loc = locate(appRoot);
  const text = fs.readFileSync(loc.html, 'utf8');
  const s = stamp(appRoot);
  return {
    ...loc, stamp: s,
    patched: isPatched(text),
    skinPresent: fs.existsSync(path.join(loc.skinDir, 'sixfold.css')),
    backup: fs.existsSync(backupPath(loc.html, s)) ? backupPath(loc.html, s) : null,
    writable: canWrite(loc.dir) && canWrite(loc.html),
  };
}

function canWrite(p) {
  try {
    fs.accessSync(p, fs.constants.W_OK);
    // Windows: access() only sees the read-only attribute, not folder permissions (Program Files). Probe for real.
    if (process.platform === 'win32' && fs.statSync(p).isDirectory()) {
      const probe = path.join(p, `.sixfold-probe-${process.pid}`);
      fs.writeFileSync(probe, '');
      fs.rmSync(probe, { force: true });
    }
    return true;
  } catch { return false; }
}

function readOnlyError(appRoot, err) {
  const where = appRoot;
  let fix = `Sixfold never asks for admin rights. Colors (Layer 1) still work. To use the full makeover, install the editor somewhere your user can write, or give your user write access to:\n  ${where}`;
  if (/\/snap\//.test(where)) fix = 'Snap installs are read-only by design and cannot be patched. Use the .deb/.rpm/.tar.gz build of the editor for the full makeover; colors still work here.';
  else if (/\.mount_|AppImage/i.test(where)) fix = 'AppImage installs are mounted read-only and cannot be patched. Extract the AppImage (--appimage-extract) or use the .tar.gz build for the full makeover; colors still work here.';
  else if (process.platform === 'win32' && /\\Program Files( \(x86\))?\\/i.test(where)) fix = `This is a system-wide install in Program Files, which only an administrator can change, and Sixfold never asks for admin rights. Colors (Layer 1) still work. For the full makeover, use the editor's User Installer, which installs into %LOCALAPPDATA%\\Programs. Path: ${where}`;
  else if (process.platform === 'darwin') fix = `macOS blocks writes to apps in /Applications unless the app doing the writing has App Management permission. When applying from the editor, macOS asks once; allow it. When applying from a terminal, grant your terminal App Management in System Settings > Privacy & Security, or move the editor app into ~/Applications. Path: ${where}`;
  return new InjectorError('READ_ONLY', `Cannot write to the editor's install folder (${err ? err.code || err.message : 'no write access'}).`, fix);
}

/**
 * Apply or re-apply the skin. files: { 'sixfold.css': string|Buffer, 'fonts/x.ttf': Buffer, ... }.
 * Idempotent: re-running replaces the previous patch and skin folder.
 */
function apply(appRoot, files) {
  const loc = locate(appRoot);
  if (!files || typeof files['sixfold.css'] === 'undefined') throw new Error('apply() needs a sixfold.css entry');
  if (!canWrite(loc.dir) || !canWrite(loc.html)) throw readOnlyError(appRoot);
  try {
    const original = fs.readFileSync(loc.html, 'utf8');
    const s = stamp(appRoot);
    const bak = backupPath(loc.html, s);
    // Back up only a clean original; a patched file means the backup already exists (or the patch is ours to strip).
    if (!fs.existsSync(bak) && !isPatched(original)) fs.copyFileSync(loc.html, bak);
    const clean = strip(original);
    const at = clean.lastIndexOf('</head>');
    if (at === -1) throw new InjectorError('UNEXPECTED_HTML', 'workbench.html has no </head>; refusing to patch.', 'Open an issue with your editor name and version.');

    fs.rmSync(loc.skinDir, { recursive: true, force: true });
    for (const [rel, data] of Object.entries(files)) {
      const target = path.join(loc.skinDir, rel);
      if (!target.startsWith(loc.skinDir + path.sep)) throw new Error(`refusing to write outside the skin folder: ${rel}`);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, data);
    }
    fs.writeFileSync(loc.html, clean.slice(0, at) + LINK + clean.slice(at));
  } catch (err) {
    if (err instanceof InjectorError) throw err;
    if (['EACCES', 'EPERM', 'EROFS'].includes(err.code)) throw readOnlyError(appRoot, err);
    throw err;
  }
  return verify(appRoot, files);
}

/** Throws unless the patch is present exactly once and the skin matches what we meant to write. */
function verify(appRoot, files) {
  const loc = locate(appRoot);
  const text = fs.readFileSync(loc.html, 'utf8');
  const count = text.split(START).length - 1;
  if (count !== 1 || !text.includes(LINK)) throw new InjectorError('VERIFY_FAILED', `Patch check failed (found ${count} markers).`, 'Run "Sixfold: Remove Full Makeover", then apply again.');
  if (files) {
    const css = fs.readFileSync(path.join(loc.skinDir, 'sixfold.css'));
    if (!css.equals(Buffer.from(files['sixfold.css']))) throw new InjectorError('VERIFY_FAILED', 'Skin file on disk does not match.', 'Apply again.');
  }
  return status(appRoot);
}

/** Restore the original workbench.html byte for byte and delete everything Sixfold wrote. */
function remove(appRoot) {
  const loc = locate(appRoot);
  if (!canWrite(loc.dir)) throw readOnlyError(appRoot);
  const s = stamp(appRoot);
  const bak = backupPath(loc.html, s);
  try {
    if (fs.existsSync(bak)) fs.copyFileSync(bak, loc.html);
    else {
      const text = fs.readFileSync(loc.html, 'utf8');
      if (isPatched(text)) fs.writeFileSync(loc.html, strip(text));
    }
    fs.rmSync(loc.skinDir, { recursive: true, force: true });
    // Backups from other versions are stale (the files they copied are gone), so they go too.
    for (const f of fs.readdirSync(loc.dir)) if (/\.sixfold-.*\.bak$/.test(f)) fs.rmSync(path.join(loc.dir, f));
  } catch (err) {
    if (['EACCES', 'EPERM', 'EROFS'].includes(err.code)) throw readOnlyError(appRoot, err);
    throw err;
  }
  const after = status(appRoot);
  if (after.patched || after.skinPresent) throw new InjectorError('VERIFY_FAILED', 'Removal check failed.', 'Reinstall the editor to restore its files.');
  return after;
}

module.exports = { apply, remove, verify, status, stamp, locate, InjectorError, START, END, SKIN_DIR };
