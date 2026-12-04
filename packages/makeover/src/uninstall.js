// vscode:uninstall hook. The editor runs it in a plain Node process after the extension is uninstalled and the
// editor restarts (docs/DECISIONS.md, D18), so there is no extension API here: it uses the state file the extension kept.
'use strict';
const store = require('./state.js');
const { restoreEverything } = require('./restore.js');

const done = restoreEverything(store.appRootFromExec());
for (const e of done.errors) console.error(`sixfold: ${e.message}${e.fix ? `\n${e.fix}` : ''}`);
