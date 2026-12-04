// vscode:uninstall hook. The editor runs it in a plain Node process after the extension is uninstalled and the
// editor restarts, so there is no extension API here: it uses the state file the extension kept.
'use strict';
const store = require('./state.js');
const injector = require('./injector.js');
const settingsFile = require('./settings-file.js');

const appRoot = store.appRootFromExec();
const product = store.product(appRoot);
const appName = product.applicationName;
if (appName) {
  // The skin is removed whatever the state file says (remove is a no-op on a clean install).
  try { injector.remove(appRoot); } catch (e) { console.error(`sixfold: could not remove the skin: ${e.message}\n${e.fix || ''}`); }
  if (store.exists(appName)) {
    const state = store.read(appName);
    if (state.settingsPath) {
      try { settingsFile.restore(state.settingsPath, state); } catch (e) { console.error(`sixfold: could not restore settings: ${e.message}`); }
    }
    store.write(appName, { ...state, layer2: false, layer3: false, snapshot: {}, written: {}, variantSnapshot: {}, decided: undefined, uninstalledAt: new Date().toISOString() });
  }
  store.clearPending(appName);
}
