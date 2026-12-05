// CI only: run as a standard (non-admin) Windows user against VS Code's System installer in Program Files.
// The skin must be refused with the User Installer advice, nothing in the install folder may change, and the
// installer's dry run must report the install as read-only.  Usage: node standard-user.cjs <path to code.cmd>
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const injector = require('../../packages/makeover/src/injector.js');
const { appRootFromCli } = require('../../packages/installer/src/cli.js');

assert.doesNotMatch(execFileSync('whoami', ['/groups'], { encoding: 'utf8' }), /S-1-5-32-544/, 'must run without the Administrators group');
const cli = process.argv[2];
const appRoot = appRootFromCli(cli);
assert.match(appRoot || '', /\\Program Files\\/i, `app root in Program Files: ${appRoot}`);

const { dir, html } = injector.status(appRoot);
const snapshot = () => fs.readdirSync(dir).sort().map((f) => `${f}:${fs.statSync(path.join(dir, f)).size}`).join(',') + fs.readFileSync(html, 'utf8');
const before = snapshot();
assert.equal(injector.status(appRoot).writable, false, 'status reports the folder as read-only');
assert.throws(() => injector.apply(appRoot, { 'sixfold.css': 'a{}' }), (e) => e.code === 'READ_ONLY' && /User Installer/.test(e.fix), 'apply refuses with the User Installer advice');
assert.equal(snapshot(), before, 'nothing in the install folder changed');

const run = spawnSync(process.execPath, [path.join(__dirname, '../../packages/installer/src/cli.js'), '--cli', cli, '--theme', 'hardwire', '--dry-run', '--yes'], { encoding: 'utf8', timeout: 120_000 });
assert.match(run.stdout, /this install is read-only/, `dry run output:\n${run.stdout}${run.stderr}`);
console.log(`ok: as ${execFileSync('whoami', { encoding: 'utf8' }).trim()}, ${appRoot} is refused with the User Installer advice and left unchanged; the installer's dry run says read-only`);
