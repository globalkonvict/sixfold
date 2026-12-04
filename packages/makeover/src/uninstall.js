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
  const state = store.read(appName);
  try { injector.remove(state.appRoot || appRoot); } catch (e) { console.error(`sixfold: could not remove the skin: ${e.message}\n${e.fix || ''}`); }
  try { settingsFile.restore(state.settingsPath || store.settingsPathFor(product), state); } catch (e) { console.error(`sixfold: could not restore settings: ${e.message}`); }
  store.clearPending(appName);
  store.write(appName, { ...state, layer2: false, layer3: false, snapshot: {}, written: {}, decided: undefined, uninstalledAt: new Date().toISOString() });
}
