// Edit a user settings.json from outside the editor (uninstall hook, CLI), keeping comments and formatting.
// Inside the editor the extension uses the configuration API instead.
'use strict';
const fs = require('fs');
const { modify, applyEdits, parse } = require('jsonc-parser');
const { sameValue } = require('./state.js');

function readText(settingsPath) {
  try { return fs.readFileSync(settingsPath, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return '{\n}\n'; throw e; }
}

function readSettings(settingsPath) {
  const errors = [];
  const value = parse(readText(settingsPath), errors, { allowTrailingComma: true, disallowComments: false });
  if (errors.length) throw new Error(`${settingsPath} is not valid JSON with comments (error at offset ${errors[0].offset}); fix it in the editor first`);
  return value || {};
}

/** Set (value) or remove (undefined) top-level keys. Writes a one-time backup next to the file before the first change. */
function writeSettings(settingsPath, changes, { backup = true } = {}) {
  let text = readText(settingsPath);
  readSettings(settingsPath); // refuse to edit a file we cannot parse
  const tabs = /^\t/m.test(text);
  const indent = (text.match(/^( +)"/m) || [])[1]?.length || 4;
  const formattingOptions = { insertSpaces: !tabs, tabSize: tabs ? 1 : indent, eol: text.includes('\r\n') ? '\r\n' : '\n' };
  for (const [key, value] of Object.entries(changes)) text = applyEdits(text, modify(text, [key], value, { formattingOptions }));
  if (backup && fs.existsSync(settingsPath) && !fs.existsSync(`${settingsPath}.sixfold-backup`)) fs.copyFileSync(settingsPath, `${settingsPath}.sixfold-backup`);
  fs.mkdirSync(require('path').dirname(settingsPath), { recursive: true });
  fs.writeFileSync(settingsPath, text);
}

/** Undo Sixfold's writes: each key goes back to the user's earlier value unless the user has changed it since. */
function restore(settingsPath, state) {
  const current = readSettings(settingsPath);
  const changes = {};
  for (const [key, snap] of Object.entries(state.snapshot || {})) {
    if (!sameValue(current[key], state.written?.[key])) continue;
    changes[key] = snap.has ? snap.value : undefined;
  }
  // Theme-scoped variant entries (e.g. "[Sixfold Noble Gas]" inside workbench.colorCustomizations).
  for (const [id, snap] of Object.entries(state.variantSnapshot || {})) {
    const key = id.slice(0, id.indexOf('['));
    const scope = id.slice(key.length);
    const obj = { ...(changes[key] ?? current[key] ?? {}) };
    if (snap.has) obj[scope] = snap.value; else delete obj[scope];
    changes[key] = Object.keys(obj).length ? obj : undefined;
  }
  if (Object.keys(changes).length) writeSettings(settingsPath, changes, { backup: false });
  return changes;
}

module.exports = { readSettings, writeSettings, restore };
