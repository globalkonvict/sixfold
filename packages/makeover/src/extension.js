// Sixfold extension B: Layer 2 (preset) and Layer 3 (skin). Extension A (the themes) is installed with it.
'use strict';
const vscode = require('vscode');
const path = require('path');
const injector = require('./injector.js');
const { assemble } = require('./skin.js');
const store = require('./state.js');
const { planHtml } = require('./plan.js');

const ROOT = path.join(__dirname, '..');
// Read at run time, not bundled: presets.json and skins/ ship side by side and must always match.
const PRESETS_FILE = JSON.parse(require('fs').readFileSync(path.join(ROOT, 'presets.json'), 'utf8'));
const PRESETS = PRESETS_FILE.themes;
const isOurs = (theme) => Boolean(theme && PRESETS[theme]);
const DEFAULT_THEME = 'Sixfold Soft Serve';

let log;
let appName;
let settingsPath; // this instance's user settings.json (from globalStorageUri, so it follows --user-data-dir)

// Every change runs one at a time and reloads state from disk, so a settings event fired by our own write
// can never snapshot a value Sixfold itself just wrote.
let queue = Promise.resolve();
const serial = (fn) => (queue = queue.then(fn).catch((e) => log.appendLine(`error: ${e.stack || e}`)));

function product() { return store.product(vscode.env.appRoot); }
function load() { return { ...store.read(appName), appRoot: vscode.env.appRoot, settingsPath }; }
function save(state) { store.write(appName, state); }
const cfg = () => vscode.workspace.getConfiguration();
const currentTheme = () => cfg().get('workbench.colorTheme');

function effects() {
  const c = vscode.workspace.getConfiguration('sixfold.effects');
  return { glow: c.get('glow', true), blur: c.get('blur', true), motion: c.get('motion', true) };
}

/** Forks get their extra stylesheet (agent panels, chat) when the running editor is one of them. */
function forks() {
  const name = product().applicationName || '';
  return ['cursor', 'antigravity-ide', 'windsurf'].filter((f) => name.startsWith(f.split('-')[0]));
}

function skinFiles() {
  return assemble({ skinsDir: path.join(ROOT, 'skins'), fontsDir: path.join(ROOT, 'fonts'), presets: PRESETS_FILE, effects: effects(), forks: forks() });
}

// ---------------------------------------------------------------- Layer 2: preset

/** Write the preset for `theme`, snapshotting each key the first time Sixfold touches it. */
async function applyPreset(theme, state) {
  const preset = PRESETS[theme];
  if (!preset) return;
  for (const [key, value] of Object.entries(preset.settings)) {
    const info = cfg().inspect(key);
    if (!info || info.defaultValue === undefined) { log.appendLine(`skip ${key}: not a setting in this editor version`); continue; }
    if (!(key in state.snapshot)) state.snapshot[key] = { has: info.globalValue !== undefined, value: info.globalValue };
    state.written[key] = value;
    save(state); // record intent before the write, so a crash can still be undone
    await cfg().update(key, value, vscode.ConfigurationTarget.Global);
  }
}

/** Put back every key Sixfold wrote, unless the user changed it since. Keeps the theme choice unless asked. */
async function restorePreset(state, { includeTheme = false } = {}) {
  for (const [key, snap] of Object.entries(state.snapshot)) {
    if (key === 'workbench.colorTheme' && !includeTheme) continue;
    const now = cfg().inspect(key)?.globalValue;
    if (store.sameValue(now, state.written[key])) await cfg().update(key, snap.has ? snap.value : undefined, vscode.ConfigurationTarget.Global);
    delete state.snapshot[key];
    delete state.written[key];
  }
  save(state);
}

// ---------------------------------------------------------------- Variants (Noble Gas accent)

const VARIANT_KEYS = ['workbench.colorCustomizations', 'editor.tokenColorCustomizations', 'editor.semanticTokenColorCustomizations'];

/** Write (or take back) the theme-scoped customizations for each theme's chosen variant. Only the `[Theme]` entry of each
    object is touched; the user's own value for that entry is snapshotted first and put back when the default returns. */
async function applyVariants(state) {
  state.variantSnapshot ||= {};
  for (const [themeName, p] of Object.entries(PRESETS)) {
    if (!p.variants) continue;
    const scope = `[${themeName}]`;
    const choice = cfg().get(p.variants.setting) || p.variants.default;
    const wanted = p.variants.options[choice] || {};
    for (const key of VARIANT_KEYS) {
      const id = `${key}${scope}`;
      const current = { ...(cfg().inspect(key)?.globalValue || {}) };
      const value = wanted[key]?.[scope];
      if (value === undefined) {
        if (!(id in state.variantSnapshot)) continue;
        const snap = state.variantSnapshot[id];
        if (snap.has) current[scope] = snap.value; else delete current[scope];
        delete state.variantSnapshot[id];
      } else {
        if (!(id in state.variantSnapshot)) state.variantSnapshot[id] = { has: scope in current, value: current[scope] };
        current[scope] = value;
      }
      save(state);
      await cfg().update(key, Object.keys(current).length ? current : undefined, vscode.ConfigurationTarget.Global);
    }
  }
  save(state);
}

async function restoreVariants(state) {
  for (const [id, snap] of Object.entries(state.variantSnapshot || {})) {
    const key = VARIANT_KEYS.find((k) => id.startsWith(k));
    const scope = id.slice(key.length);
    const current = { ...(cfg().inspect(key)?.globalValue || {}) };
    if (snap.has) current[scope] = snap.value; else delete current[scope];
    await cfg().update(key, Object.keys(current).length ? current : undefined, vscode.ConfigurationTarget.Global);
    delete state.variantSnapshot[id];
  }
  save(state);
}

// ---------------------------------------------------------------- Layer 3: skin

async function applySkin(state, { quiet = false } = {}) {
  try {
    injector.apply(vscode.env.appRoot, skinFiles());
    Object.assign(state, { layer3: true, stamp: injector.stamp(vscode.env.appRoot), version: extVersion(), effects: effects() });
    save(state);
    log.appendLine(`skin applied to ${vscode.env.appRoot} (${state.stamp})`);
    return true;
  } catch (e) {
    log.appendLine(`skin failed: ${e.code || ''} ${e.message}\n${e.fix || ''}`);
    if (!quiet) showError(e);
    return false;
  }
}

async function removeSkin(state) {
  try {
    injector.remove(vscode.env.appRoot);
  } catch (e) {
    log.appendLine(`remove failed: ${e.message}`);
    showError(e);
    return false;
  }
  state.layer3 = false;
  save(state);
  return true;
}

async function showError(e) {
  const pick = await vscode.window.showErrorMessage(`Sixfold: ${e.message}`, { detail: e.fix, modal: false }, 'Show details', 'Troubleshooting');
  if (pick === 'Show details') { log.appendLine(e.fix || ''); log.show(); }
  if (pick === 'Troubleshooting') vscode.env.openExternal(vscode.Uri.parse('https://github.com/globalkonvict/sixfold/blob/main/docs/TROUBLESHOOTING.md'));
}

const extVersion = () => vscode.extensions.getExtension('globalkonvict.sixfold')?.packageJSON.version || '0.0.0';

async function promptReload(message) { // never awaited: a notification left open must not block the queue
  const pick = await vscode.window.showInformationMessage(message, 'Reload Window');
  if (pick) vscode.commands.executeCommand('workbench.action.reloadWindow');
}

// ---------------------------------------------------------------- Flows

/** The full makeover, after consent: theme, preset, skin. */
async function applyAll(theme, state) {
  state.layer2 = true;
  if (currentTheme() !== theme) {
    if (!('workbench.colorTheme' in state.snapshot)) state.snapshot['workbench.colorTheme'] = { has: cfg().inspect('workbench.colorTheme').globalValue !== undefined, value: cfg().inspect('workbench.colorTheme').globalValue };
    state.written['workbench.colorTheme'] = theme;
    save(state);
    await cfg().update('workbench.colorTheme', theme, vscode.ConfigurationTarget.Global);
  }
  await applyPreset(theme, state);
  const skinned = await applySkin(state);
  state.consentedAt ||= new Date().toISOString();
  save(state);
  if (skinned) promptReload('Sixfold is applied. Reload the window to see the full makeover. (The editor will report a modified installation; that notice is expected and goes away when you remove the makeover.)');
  else vscode.window.showInformationMessage('Sixfold applied colors and settings. The skin could not be applied; see the message above.');
}

async function removeAll(state, { reload = true } = {}) {
  let patched = false;
  try { patched = injector.status(vscode.env.appRoot).patched; } catch { /* no workbench.html: nothing to remove */ }
  const hadSkin = state.layer3 || patched;
  const ok = hadSkin ? await removeSkin(state) : true;
  await restorePreset(state, { includeTheme: true });
  await restoreVariants(state);
  Object.assign(state, { layer2: false, layer3: false });
  save(state);
  if (ok && hadSkin && reload) promptReload('Sixfold removed the makeover and restored your settings. Reload the window to finish.');
  else if (ok) vscode.window.showInformationMessage('Sixfold restored your settings. The Sixfold color themes stay available in the theme picker.');
}

async function colorsOnly(state) {
  state.decided = 'colors';
  if (state.layer2 || state.layer3) await removeAll(state);
  save(state);
}

/** The consent page: every setting and file, before the first write. Resolves to 'apply' | 'colors' | undefined. */
function showPlan(context, state) {
  const panel = vscode.window.createWebviewPanel('sixfold.plan', 'Sixfold: What will change?', vscode.ViewColumn.Active, { enableScripts: true, localResourceRoots: [] });
  const initial = isOurs(currentTheme()) ? currentTheme() : DEFAULT_THEME;
  const render = (theme) => {
    let status;
    try { status = injector.status(vscode.env.appRoot); } catch (e) { status = { error: e.message }; }
    const settings = Object.entries(PRESETS[theme].settings).map(([key, value]) => {
      const info = cfg().inspect(key);
      return { key, from: info?.globalValue, to: value, supported: Boolean(info && info.defaultValue !== undefined) };
    });
    settings.unshift({ key: 'workbench.colorTheme', from: cfg().inspect('workbench.colorTheme').globalValue, to: theme, supported: true });
    panel.webview.html = planHtml({ themes: Object.keys(PRESETS), theme, settings, status, settingsPath: state.settingsPath, appName: product().nameLong || vscode.env.appName, cspSource: panel.webview.cspSource });
  };
  render(initial);
  return new Promise((resolve) => {
    let theme = initial;
    panel.webview.onDidReceiveMessage((m) => {
      if (m.type === 'theme' && PRESETS[m.theme]) { theme = m.theme; render(theme); }
      if (m.type === 'apply' || m.type === 'colors') { panel.dispose(); resolve({ choice: m.type, theme }); }
    }, null, context.subscriptions);
    panel.onDidDispose(() => resolve(undefined));
  });
}

async function runPlan(context, state) {
  const answer = await showPlan(context, state);
  if (!answer) return;
  await serial(() => (answer.choice === 'apply' ? applyAll(answer.theme, load()) : colorsOnly(load())));
}

// ---------------------------------------------------------------- Activation

async function activate(context) {
  log = vscode.window.createOutputChannel('Sixfold');
  appName = product().applicationName || vscode.env.uriScheme;
  // shortcut: a non-default profile keeps its settings under User/profiles/<id>; the uninstall hook then restores
  // the default profile only (the in-editor Remove command uses the settings API and is always right).
  settingsPath = path.join(context.globalStorageUri.fsPath, '..', '..', 'settings.json');
  const state = load();

  const cmd = (id, fn) => context.subscriptions.push(vscode.commands.registerCommand(id, fn));
  cmd('sixfold.apply', () => runPlan(context, load()));
  cmd('sixfold.whatWillChange', () => runPlan(context, load()));
  cmd('sixfold.reapply', () => serial(async () => { if (await applySkin(load())) promptReload('Sixfold re-applied the skin. Reload the window to see it.'); }));
  cmd('sixfold.remove', () => serial(() => removeAll(load())));
  cmd('sixfold.colorsOnly', () => serial(() => colorsOnly(load())));
  cmd('sixfold.status', () => {
    const s = load();
    let st; try { st = injector.status(vscode.env.appRoot); } catch (e) { st = { error: e.message }; }
    log.appendLine(JSON.stringify({ editor: product().nameLong, stamp: st.stamp, patched: st.patched, writable: st.writable, layer2: s.layer2, layer3: s.layer3, theme: currentTheme(), stateFile: path.join(store.DIR, `${appName}.json`) }, null, 2));
    log.show();
  });

  // Follow theme switches: preset on for our themes, user's own values back for any other theme.
  context.subscriptions.push(vscode.workspace.onDidChangeConfiguration((e) => {
    const variantChanged = Object.values(PRESETS).some((p) => p.variants && e.affectsConfiguration(p.variants.setting));
    if (!e.affectsConfiguration('workbench.colorTheme') && !e.affectsConfiguration('sixfold.effects') && !variantChanged) return;
    serial(async () => {
      const s = load();
      // Picking an accent is an explicit request, so it applies with or without the full makeover.
      if (variantChanged) await applyVariants(s);
      if (e.affectsConfiguration('workbench.colorTheme') && s.layer2) {
        if (isOurs(currentTheme())) await applyPreset(currentTheme(), s);
        else await restorePreset(s);
      }
      if (e.affectsConfiguration('sixfold.effects') && s.layer3 && !store.sameValue(s.effects, effects())) {
        if (await applySkin(s)) promptReload('Sixfold updated the effects. Reload the window to see the change.');
      }
    });
  }));

  // A CLI run that could not write the editor's files (macOS App Management) hands the job over here.
  const pending = store.readPending(appName);
  if (pending) {
    store.clearPending(appName);
    log.appendLine(`pending request from the CLI: ${pending.action}`);
    if (pending.action === 'apply') await serial(() => applyAll(pending.theme || DEFAULT_THEME, load()));
    if (pending.action === 'remove') await serial(() => removeAll(load()));
    if (pending.action === 'colors') {
      await vscode.workspace.getConfiguration().update('workbench.colorTheme', pending.theme || DEFAULT_THEME, vscode.ConfigurationTarget.Global);
      await serial(() => colorsOnly(load()));
    }
    return;
  }

  let status;
  try { status = injector.status(vscode.env.appRoot); } catch (e) { log.appendLine(e.message); }

  if (state.layer3 && status && !status.patched) {
    // An editor update replaced workbench.html: offer the one-click re-apply.
    const pick = await vscode.window.showInformationMessage('An editor update removed the Sixfold makeover. Re-apply it?', 'Re-apply', 'Colors only');
    if (pick === 'Re-apply') serial(async () => { if (await applySkin(load())) promptReload('Sixfold re-applied the skin. Reload the window to see it.'); });
    if (pick === 'Colors only') serial(() => colorsOnly(load()));
    return;
  }
  if (state.layer3 && status?.patched && state.version !== extVersion()) {
    serial(() => applySkin(load(), { quiet: true })); // new skin from an extension update; shows after the next restart
    return;
  }
  if (!state.layer2 && !state.layer3 && !state.decided) {
    const pick = await vscode.window.showInformationMessage('Sixfold is installed. Apply the full makeover (fonts, shape and motion), or keep colors only?', 'Apply full makeover', 'Colors only', 'What will change?');
    if (pick === 'Apply full makeover' || pick === 'What will change?') await runPlan(context, state);
    if (pick === 'Colors only') serial(() => colorsOnly(load()));
  }
}

function deactivate() {}

module.exports = { activate, deactivate };
