// Put an editor back the way it was, without the extension API: used by the vscode:uninstall hook and by the CLI's
// `rollback`. Removes the skin from the editor's files (a no-op on a clean install), restores the settings Sixfold
// wrote from the state file it kept, and clears any pending hand-off. Returns what it did; never throws.
'use strict';
const store = require('./state.js');
const injector = require('./injector.js');
const settingsFile = require('./settings-file.js');

function restoreEverything(appRoot, { dryRun = false } = {}) {
  const appName = store.product(appRoot).applicationName;
  const done = { appName, skin: 'clean', settings: 'none', errors: [] };
  if (!appName) { done.errors.push({ message: `No editor found at ${appRoot} (product.json is missing).` }); return done; }
  try {
    const before = injector.status(appRoot);
    if (before.patched || before.skinPresent || before.backup) done.skin = 'removed';
    if (!dryRun) injector.remove(appRoot); // also clears stale skin files and backups
  } catch (e) { done.skin = 'failed'; done.errors.push({ message: `Could not remove the skin: ${e.message}`, fix: e.fix }); }
  if (store.exists(appName)) {
    const state = store.read(appName);
    if (state.settingsPath && (Object.keys(state.written || {}).length || Object.keys(state.variantSnapshot || {}).length)) {
      try { if (!dryRun) settingsFile.restore(state.settingsPath, state); done.settings = state.settingsPath; } catch (e) { done.errors.push({ message: `Could not restore settings: ${e.message}` }); }
    }
    if (!dryRun) store.write(appName, { ...state, layer2: false, layer3: false, snapshot: {}, written: {}, variantSnapshot: {}, decided: undefined, restoredAt: new Date().toISOString() });
  }
  if (!dryRun) store.clearPending(appName);
  return done;
}

module.exports = { restoreEverything };
