// npx sixfold: install, uninstall or roll back the Sixfold makeover from a terminal.
// Bundled to dist/cli.cjs with extension B's own modules (state, injector, settings writer), so the CLI and the
// extension can never disagree about files, backups or state.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const readline = require('node:readline/promises');
const { spawnSync } = require('child_process');
const store = require('../../makeover/src/state.js');
const injector = require('../../makeover/src/injector.js');
const settingsFile = require('../../makeover/src/settings-file.js');
const { restoreEverything } = require('../../makeover/src/restore.js');
const PRESETS = require('../../makeover/presets.json').themes;
const { version: VERSION } = require('../package.json');

const REPO = 'globalkonvict/sixfold';
const EXTENSIONS = ['globalkonvict.sixfold-themes', 'globalkonvict.sixfold'];
const THEMES = Object.keys(PRESETS);
// cli name, macOS app bundle, Windows install folder. Anything else can be named with --cli.
const KNOWN = [
  ['code', 'Visual Studio Code.app', 'Microsoft VS Code'],
  ['code-insiders', 'Visual Studio Code - Insiders.app', 'Microsoft VS Code Insiders'],
  ['cursor', 'Cursor.app', 'cursor'],
  ['windsurf', 'Windsurf.app', 'Windsurf'],
  ['codium', 'VSCodium.app', 'VSCodium'],
  ['antigravity-ide', 'Antigravity IDE.app', 'Antigravity IDE'],
];

const HELP = `Sixfold ${VERSION}: six full-workbench themes for VS Code-based editors.

Usage
  npx sixfold [install] [options]   Install the themes and apply the full makeover (asks first)
  npx sixfold uninstall [options]   Uninstall; the editor puts everything back on its next start
  npx sixfold rollback [options]    Restore the editor's files and your settings from a terminal,
                                    for when the editor itself will not start
  npx sixfold status                Show detected editors and what Sixfold changed in each

Options
  --editor <cli>       Only this editor (code, code-insiders, cursor, windsurf, codium, antigravity-ide); repeatable
  --all                Every detected editor, without asking
  --cli <path>         An editor CLI that is not detected automatically
  --app <path>         rollback only: the editor's app folder (the one with product.json)
  --theme <name>       Soft Serve, Blockprint, Hardwire, Noble Gas, Afterglow or Liquid
  --colors-only        Install the themes and switch color theme; skip settings and the skin
  --vsix-dir <dir>     Use local VSIX files instead of downloading the GitHub release
  --user-data-dir <d>  Portable or test installs: the editor's user data folder
  --extensions-dir <d> Portable or test installs: the editor's extensions folder
  --dry-run            Print every step and change nothing
  -y, --yes            Do not ask for confirmation
  -h, --help | -v, --version

Docs: https://github.com/${REPO}#readme   Troubleshooting: https://github.com/${REPO}/blob/main/docs/TROUBLESHOOTING.md`;

// --- arguments -------------------------------------------------------------------------------------------------
function parseArgs(argv) {
  const o = { command: 'install', editors: [], clis: [], yes: false, dryRun: false, all: false, colorsOnly: false };
  const value = (i, name) => { if (argv[i + 1] === undefined || argv[i + 1].startsWith('--')) throw new UsageError(`${name} needs a value`); return argv[i + 1]; };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (i === 0 && ['install', 'uninstall', 'rollback', 'status'].includes(a)) o.command = a;
    else if (a === '--editor') o.editors.push(value(i++, a));
    else if (a === '--cli') o.clis.push(value(i++, a));
    else if (a === '--app') o.app = value(i++, a);
    else if (a === '--theme') o.theme = value(i++, a);
    else if (a === '--vsix-dir') o.vsixDir = value(i++, a);
    else if (a === '--user-data-dir') o.userDataDir = value(i++, a);
    else if (a === '--extensions-dir') o.extensionsDir = value(i++, a);
    else if (a === '--all') o.all = true;
    else if (a === '--colors-only') o.colorsOnly = true;
    else if (a === '--dry-run') o.dryRun = true;
    else if (a === '-y' || a === '--yes') o.yes = true;
    else if (a === '-h' || a === '--help') o.command = 'help';
    else if (a === '-v' || a === '--version') o.command = 'version';
    else throw new UsageError(`Unknown argument: ${a}`);
  }
  return o;
}
class UsageError extends Error {}

/** "hardwire", "Noble Gas", "Sixfold Liquid" → the full theme name, or undefined. */
function themeName(input) {
  if (!input) return undefined;
  const key = input.toLowerCase().replace(/^sixfold\s+/, '').replace(/[-_]/g, ' ').trim();
  return THEMES.find((t) => t.toLowerCase().replace(/^sixfold\s+/, '') === key);
}

// --- editors ---------------------------------------------------------------------------------------------------
/** The editor's app folder (holding product.json) from its CLI script, or null (Snap and other wrappers). */
function appRootFromCli(cli) {
  let real;
  try { real = fs.realpathSync(cli); } catch { return null; }
  const mac = real.match(/^(.*?\.app)\//);
  const candidates = mac ? [path.join(mac[1], 'Contents', 'Resources', 'app')] : [path.join(path.dirname(path.dirname(real)), 'resources', 'app')];
  if (!mac) { // Windows builds may keep resources in a versioned folder: <install>/<commit>/resources/app
    const root = path.dirname(path.dirname(real));
    try { for (const d of fs.readdirSync(root, { withFileTypes: true })) if (d.isDirectory()) candidates.push(path.join(root, d.name, 'resources', 'app')); } catch { /* not a directory */ }
  }
  return candidates.find((c) => fs.existsSync(path.join(c, 'product.json'))) || null;
}

function findClis() {
  const win = process.platform === 'win32';
  const exts = win ? ['.cmd', ''] : [''];
  const found = [];
  for (const [cli, macApp, winDir] of KNOWN) {
    const places = (process.env.PATH || '').split(path.delimiter).filter(Boolean).flatMap((d) => exts.map((e) => path.join(d, cli + e)));
    if (process.platform === 'darwin') for (const base of ['/Applications', path.join(os.homedir(), 'Applications')]) places.push(path.join(base, macApp, 'Contents/Resources/app/bin', cli));
    if (win) for (const base of [path.join(process.env.LOCALAPPDATA || '', 'Programs'), process.env.ProgramFiles || '']) places.push(path.join(base, winDir, 'bin', `${cli}.cmd`));
    const hit = places.find((p) => { try { return fs.statSync(p).isFile(); } catch { return false; } });
    if (hit) found.push(hit);
  }
  return found;
}

function describe(cli, o) {
  const appRoot = appRootFromCli(cli);
  const product = appRoot ? store.product(appRoot) : {};
  const ed = { cli, appRoot, product, name: product.nameLong || path.basename(cli), id: product.applicationName || path.basename(cli, '.cmd'), version: product.version || '?' };
  ed.settingsPath = o.userDataDir ? path.join(o.userDataDir, 'User', 'settings.json') : product.nameShort ? store.settingsPathFor(product) : null;
  try {
    const s = injector.status(appRoot);
    // macOS: the editor patches itself after the hand-off (App Management allows the app to change its own bundle).
    ed.layer3 = process.platform === 'darwin' || s.writable ? 'ok' : 'read-only';
    ed.patched = s.patched;
  } catch { ed.layer3 = appRoot ? 'not-found' : 'unknown-install'; }
  return ed;
}

function detect(o) {
  const clis = [...o.clis, ...findClis()];
  const seen = new Set();
  const editors = [];
  for (const cli of clis) {
    const ed = describe(cli, o);
    const key = ed.appRoot || cli;
    if (seen.has(key)) continue;
    seen.add(key);
    editors.push(ed);
  }
  return editors;
}

// --- running the editor's CLI ----------------------------------------------------------------------------------
function runEditor(ed, args, o) {
  const full = [...(o.userDataDir ? [`--user-data-dir=${o.userDataDir}`] : []), ...(o.extensionsDir ? [`--extensions-dir=${o.extensionsDir}`] : []), ...args];
  const shell = process.platform === 'win32' && /\.cmd$/i.test(ed.cli); // .cmd needs a shell on Windows
  const quoted = shell ? full.map((a) => `"${a.replace(/"/g, '""')}"`) : full;
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  // Antigravity IDE's CLI (1.107) crashes on about 2 runs in 5 ("... depends on antigravityAnalytics which is NOT
  // registered"); retry that crash only, never other failures.
  let r;
  for (let i = 0; i < 5; i++) {
    r = spawnSync(shell ? `"${ed.cli}"` : ed.cli, quoted, { encoding: 'utf8', shell, env });
    if (r.status === 0 || !/is NOT registered/.test(`${r.stderr}${r.stdout}`)) break;
  }
  if (r.status !== 0) throw new Error(`${path.basename(ed.cli)} ${args.join(' ')} failed:\n${(r.stderr || r.stdout || r.error?.message || '').trim()}`);
  return r.stdout;
}

// --- VSIX files: local folder or the GitHub release, verified against SHA256SUMS -------------------------------
async function getVsix(o, log) {
  const names = [`sixfold-themes-${VERSION}.vsix`, `sixfold-${VERSION}.vsix`];
  if (o.vsixDir) {
    const files = names.map((n) => path.resolve(o.vsixDir, n));
    for (const f of files) if (!fs.existsSync(f)) throw new Error(`${f} not found. Build it with "npm run package", or drop --vsix-dir to download the release.`);
    return files;
  }
  const base = `https://github.com/${REPO}/releases/download/v${VERSION}`;
  if (o.dryRun) { log(`would download ${names.join(' and ')} from ${base} and check them against SHA256SUMS`); return names.map((n) => path.join(os.tmpdir(), n)); }
  const get = async (name) => {
    const res = await fetch(`${base}/${name}`, { redirect: 'follow' });
    if (!res.ok) throw new Error(`Download failed: ${base}/${name} (${res.status}). Check your connection, or pass --vsix-dir with files from the release page.`);
    return Buffer.from(await res.arrayBuffer());
  };
  const sums = Object.fromEntries((await get('SHA256SUMS')).toString('utf8').trim().split('\n').map((l) => { const [sha, name] = l.trim().split(/\s+/); return [name.replace(/^\*/, ''), sha]; }));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sixfold-'));
  const files = [];
  for (const name of names) {
    const buf = await get(name);
    const sha = crypto.createHash('sha256').update(buf).digest('hex');
    if (sums[name] !== sha) throw new Error(`Checksum mismatch for ${name}: expected ${sums[name] || 'an entry in SHA256SUMS'}, got ${sha}. Nothing was installed.`);
    fs.writeFileSync(path.join(dir, name), buf);
    files.push(path.join(dir, name));
  }
  log(`downloaded and verified ${names.join(', ')}`);
  return files;
}

// --- prompts ---------------------------------------------------------------------------------------------------
async function ask(question) {
  if (!process.stdin.isTTY) return null;
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try { return (await rl.question(question)).trim(); } finally { rl.close(); }
}

async function chooseEditors(all, o) {
  if (o.editors.length) {
    const picked = all.filter((e) => o.editors.includes(e.id) || o.editors.includes(path.basename(e.cli, '.cmd')));
    const missing = o.editors.filter((n) => !picked.some((e) => e.id === n || path.basename(e.cli, '.cmd') === n));
    if (missing.length) throw new UsageError(`Not found: ${missing.join(', ')}. Detected: ${all.map((e) => e.id).join(', ') || 'none'}. Use --cli <path> for an editor in an unusual place.`);
    return picked;
  }
  if (o.all || all.length === 1 || o.clis.length) return o.clis.length ? all.filter((e) => o.clis.includes(e.cli)) : all;
  const answer = await ask(`\nWhich editors? ${all.map((e, i) => `${i + 1}) ${e.name}`).join('  ')}  [all]: `);
  if (answer === null) throw new UsageError(`Several editors found (${all.map((e) => e.id).join(', ')}). Pass --editor <cli> or --all.`);
  if (!answer || answer === 'all') return all;
  return answer.split(/[\s,]+/).map((n) => all[Number(n) - 1]).filter(Boolean);
}

async function chooseTheme(o) {
  if (o.theme) {
    const t = themeName(o.theme);
    if (!t) throw new UsageError(`Unknown theme "${o.theme}". Choose one of: ${THEMES.map((n) => n.replace('Sixfold ', '')).join(', ')}.`);
    return t;
  }
  const answer = await ask(`\nWhich theme? ${THEMES.map((t, i) => `${i + 1}) ${t.replace('Sixfold ', '')}`).join('  ')}  [1]: `);
  return THEMES[Number(answer) - 1] || themeName(answer) || THEMES[0];
}

// --- commands --------------------------------------------------------------------------------------------------
const show = (v) => (v === undefined ? '(unset)' : JSON.stringify(v));

function plan(ed, theme, o) {
  const lines = [`\n${ed.name} ${ed.version}  (${ed.cli})`];
  lines.push(`  extensions  ${EXTENSIONS.join(', ')}`);
  if (o.colorsOnly) { lines.push(`  color theme ${theme} (colors only: no other setting, no editor files)`); return lines.join('\n'); }
  let current = {};
  try { current = ed.settingsPath ? settingsFile.readSettings(ed.settingsPath) : {}; } catch { /* unreadable settings are reported by the editor */ }
  lines.push(`  settings    ${ed.settingsPath || '(unknown)'}  (one-time backup: settings.json.sixfold-backup; restored on Remove)`);
  for (const [k, v] of Object.entries({ 'workbench.colorTheme': theme, ...PRESETS[theme].settings })) lines.push(`    ${k}: ${show(current[k])} → ${show(v)}`);
  if (ed.layer3 === 'ok') lines.push(`  editor files ${ed.appRoot ? injector.locate(ed.appRoot).html : ''}\n    a marked block plus a sixfold/ folder (CSS, a small menu script, ~6 MB of fonts); the original is backed up first.\n    The editor will then report its installation as "corrupt": expected, see TROUBLESHOOTING.`);
  else lines.push(`  editor files none: ${ed.layer3 === 'read-only' ? 'this install is read-only, so the skin is skipped (colors and settings still apply)' : 'install folder not found, so the skin is skipped'}`);
  lines.push('  fonts       bundled inside the extension and loaded by the skin; nothing is installed system-wide');
  return lines.join('\n');
}

async function install(o, log) {
  const editors = await chooseEditors(detect(o), o);
  if (!editors.length) throw new UsageError('No VS Code-based editor found. Install one, or pass --cli <path to its CLI>.');
  const theme = await chooseTheme(o);
  for (const ed of editors) log(plan(ed, theme, o));
  if (o.dryRun) { log('\nDry run: nothing was changed.'); return; }
  if (!o.yes) {
    const answer = await ask('\nApply these changes? [y/N] ');
    if (answer === null) throw new UsageError('Run with --yes to apply without a prompt (or --dry-run to only look).');
    if (!/^y(es)?$/i.test(answer)) { log('Nothing was changed.'); return; }
  }
  const vsix = await getVsix(o, log);
  for (const ed of editors) {
    runEditor(ed, [...vsix.flatMap((f) => ['--install-extension', f]), '--force'], o);
    log(`\n${ed.name}: installed ${EXTENSIONS.join(' + ')}`);
    if (!ed.product.applicationName) { log('  Could not read this editor\'s product.json: open it and choose a Sixfold theme from the first-run notification.'); continue; }
    if (!o.colorsOnly && ed.settingsPath && fs.existsSync(ed.settingsPath) && !fs.existsSync(`${ed.settingsPath}.sixfold-backup`)) {
      fs.copyFileSync(ed.settingsPath, `${ed.settingsPath}.sixfold-backup`);
      log(`  backed up ${ed.settingsPath}`);
    }
    // The editor finishes the job on its next start: it applies with its own snapshot, so Remove can undo it exactly.
    store.writePending(ed.product.applicationName, { action: o.colorsOnly ? 'colors' : 'apply', theme, from: `cli ${VERSION}`, at: new Date().toISOString() });
    log(`  ${o.colorsOnly ? 'switches to' : 'applies'} ${theme} the next time ${ed.name} starts. Restart it now (if it is open, use "Developer: Reload Window").`);
  }
  log(`\nUndo any time: the "Sixfold: Remove Full Makeover" command, "npx sixfold uninstall", or "npx sixfold rollback" if the editor will not start.`);
}

async function uninstall(o, log) {
  const editors = await chooseEditors(detect(o), o);
  for (const ed of editors) {
    log(`\n${ed.name}: ${o.dryRun ? 'would uninstall' : 'uninstalling'} ${EXTENSIONS.slice().reverse().join(', ')}`);
    if (o.dryRun) continue;
    for (const id of EXTENSIONS.slice().reverse()) {
      try { runEditor(ed, ['--uninstall-extension', id], o); } catch (e) { if (!/not installed/i.test(e.message)) throw e; log(`  ${id} was not installed`); }
    }
    log(`  Start ${ed.name} once: its uninstall hook restores the editor's files and your settings. If it will not start, run "npx sixfold rollback".`);
  }
}

async function rollback(o, log) {
  const roots = o.app ? [o.app] : (await chooseEditors(detect(o), o)).map((e) => e.appRoot).filter(Boolean);
  if (!roots.length) throw new UsageError('No editor found. Pass --app <path to the folder that contains product.json>.');
  for (const root of roots) {
    const done = restoreEverything(root, { dryRun: o.dryRun });
    if (!done.appName) { log(`\n! ${done.errors[0].message}`); process.exitCode = 1; continue; }
    const verb = o.dryRun ? 'would be' : '';
    log(`\n${store.product(root).nameLong || root}: skin ${done.skin === 'removed' ? `${verb} removed`.trim() : done.skin}, settings ${done.settings === 'none' ? 'untouched (Sixfold had not changed any)' : `${verb} restored in ${done.settings}`.trim()}`);
    for (const e of done.errors) log(`  ! ${e.message}${e.fix ? `\n    ${e.fix}` : ''}`);
    if (done.errors.length) process.exitCode = 1;
  }
}

function status(o, log) {
  const editors = detect(o);
  if (!editors.length) log('No VS Code-based editor found.');
  for (const ed of editors) {
    const st = ed.product.applicationName && store.exists(ed.product.applicationName) ? store.read(ed.product.applicationName) : null;
    log(`${ed.name} ${ed.version}\n  cli ${ed.cli}\n  app ${ed.appRoot || '(not found)'}\n  skin ${ed.patched ? 'applied' : 'not applied'}${ed.layer3 === 'ok' ? '' : ` (${ed.layer3})`}\n  makeover ${st ? `layer 2 ${st.layer2 ? 'on' : 'off'}, layer 3 ${st.layer3 ? 'on' : 'off'}` : 'never applied'}`);
  }
}

async function main(argv = process.argv.slice(2), log = console.log) {
  try {
    const o = parseArgs(argv);
    if (o.command === 'help') return log(HELP);
    if (o.command === 'version') return log(VERSION);
    if (o.command === 'status') return status(o, log);
    await { install, uninstall, rollback }[o.command](o, log);
  } catch (e) {
    console.error(`sixfold: ${e.message}`);
    if (e.fix) console.error(e.fix);
    if (e instanceof UsageError) console.error('Run "npx sixfold --help" for usage.');
    process.exitCode = 1;
  }
}

if (require.main === module) main();
module.exports = { main, parseArgs, themeName, appRootFromCli, plan, runEditor };
