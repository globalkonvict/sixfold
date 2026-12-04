// Per-editor state shared by the extension, its uninstall hook and the CLI: ~/.sixfold/<applicationName>.json.
// It records what Sixfold changed so any of the three can undo it, even when the editor cannot start.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');

const DIR = process.env.SIXFOLD_HOME || path.join(os.homedir(), '.sixfold');

/**
 * @typedef {object} State
 * @property {string} appRoot        editor install folder (…/resources/app)
 * @property {string} settingsPath   the user settings.json Sixfold edited
 * @property {boolean} layer2        preset opted in
 * @property {boolean} layer3        skin opted in
 * @property {Record<string, {has: boolean, value?: unknown}>} snapshot  user values before the first write
 * @property {Record<string, unknown>} written   the values Sixfold wrote, so restore only reverts untouched keys
 * @property {string} [stamp]        editor version stamp the skin was applied to
 * @property {string} [version]      extension version that applied it
 * @property {object} [effects]      { glow, blur, motion }
 */

const file = (appName) => path.join(DIR, `${appName}.json`);
const pendingFile = (appName) => path.join(DIR, `pending-${appName}.json`);

/** @returns {State} */
function read(appName) {
  try { return JSON.parse(fs.readFileSync(file(appName), 'utf8')); } catch { return { layer2: false, layer3: false, snapshot: {}, written: {} }; }
}

const exists = (appName) => fs.existsSync(file(appName));

function write(appName, state) {
  fs.mkdirSync(DIR, { recursive: true });
  const tmp = `${file(appName)}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
  fs.renameSync(tmp, file(appName)); // atomic: a crash never leaves a half-written state
}

function readPending(appName) {
  try { return JSON.parse(fs.readFileSync(pendingFile(appName), 'utf8')); } catch { return null; }
}
function writePending(appName, request) {
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(pendingFile(appName), JSON.stringify({ ...request, requestedAt: new Date().toISOString() }, null, 2));
}
function clearPending(appName) { fs.rmSync(pendingFile(appName), { force: true }); }

function product(appRoot) {
  try { return JSON.parse(fs.readFileSync(path.join(appRoot, 'product.json'), 'utf8')); } catch { return {}; }
}

/** The editor's install folder from the running Electron binary (used by the uninstall hook, which may run in a
    helper process: on macOS that binary sits in a nested "… Helper.app", so take the outermost .app bundle). */
function appRootFromExec(execPath = process.execPath) {
  if (process.platform === 'darwin') {
    const app = execPath.match(/^(.*?\.app)\//)?.[1];
    return app ? path.join(app, 'Contents', 'Resources', 'app') : path.join(execPath, '..', '..', 'Resources', 'app');
  }
  const dir = path.dirname(execPath);
  const direct = path.join(dir, 'resources', 'app');
  if (fs.existsSync(path.join(direct, 'product.json'))) return direct;
  // Some Windows builds keep resources in a versioned subfolder next to the executable.
  for (const sub of fs.readdirSync(dir, { withFileTypes: true })) {
    const candidate = path.join(dir, sub.name, 'resources', 'app');
    if (sub.isDirectory() && fs.existsSync(path.join(candidate, 'product.json'))) return candidate;
  }
  return direct;
}

/** The user data folder of an editor, from its product.json (nameShort, e.g. "Code", "Cursor", "Antigravity IDE"). */
function userDataDir(p) {
  if (process.platform === 'darwin') return path.join(os.homedir(), 'Library', 'Application Support', p.nameShort);
  if (process.platform === 'win32') return path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), p.nameShort);
  return path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), p.nameShort);
}

const settingsPathFor = (p) => path.join(userDataDir(p), 'User', 'settings.json');
const extensionsDirFor = (p) => path.join(os.homedir(), p.dataFolderName, 'extensions');

const sameValue = (a, b) => JSON.stringify(a) === JSON.stringify(b);

module.exports = { DIR, exists, read, write, readPending, writePending, clearPending, product, appRootFromExec, userDataDir, settingsPathFor, extensionsDirFor, sameValue };
