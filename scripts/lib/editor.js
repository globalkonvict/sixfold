// Launch a private editor copy (never the user's install) with CDP and connect Playwright to it.
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { downloadAndUnzipVSCode } from '@vscode/test-electron';

export const ROOT = resolve(import.meta.dirname, '../..');
export const TEST_DIR = join(ROOT, '.vscode-test');

export async function editorExecutable(version = process.env.VSCODE_VERSION || 'stable') {
  return process.env.SIXFOLD_EDITOR || downloadAndUnzipVSCode(version);
}

export async function launch({ executable, workspace = join(ROOT, 'test/fixture'), profile = 'harness', extensions = [], settings, cdp = true, fresh = true, port = 9333 + Math.floor(Math.random() * 500) } = {}) {
  executable ??= await editorExecutable();
  // Never attach to someone else's debugging port: pick another if anything already answers on it.
  while (cdp && await fetch(`http://127.0.0.1:${port}/json/version`).then(() => true, () => false)) port++;
  const userData = join(TEST_DIR, 'profiles', profile, 'user-data');
  const extDir = join(TEST_DIR, 'profiles', profile, 'extensions');
  if (fresh) rmSync(join(TEST_DIR, 'profiles', profile), { recursive: true, force: true });
  mkdirSync(join(userData, 'User'), { recursive: true });
  mkdirSync(extDir, { recursive: true });
  if (settings) (await import('node:fs')).writeFileSync(join(userData, 'User/settings.json'), JSON.stringify(settings, null, 2));
  const args = [
    `--user-data-dir=${userData}`, `--extensions-dir=${extDir}`,
    // Only when Playwright attaches: release builds of some forks (Cursor) refuse to start with a debugger switch.
    ...(cdp ? [`--remote-debugging-port=${port}`] : []),
    '--skip-welcome', '--skip-release-notes', '--disable-workspace-trust', '--disable-updates', '--disable-telemetry',
    ...extensions.map((p) => `--extensionDevelopmentPath=${p}`), workspace,
  ];
  const env = { ...process.env, ELECTRON_RUN_AS_NODE: undefined };
  // macOS: launch through LaunchServices so the editor is its own "responsible process", as when a user opens it from the Dock.
  // Spawning the binary directly makes the terminal responsible, and App Management then blocks the editor from patching itself.
  const app = process.platform === 'darwin' && executable.match(/^(.*?\.app)\//)?.[1];
  const proc = app
    ? spawn('open', ['-n', '-g', '-a', app, '--env', 'SIXFOLD_LAUNCHED=1', ...Object.entries(env).filter(([k]) => k.startsWith('SIXFOLD_')).flatMap(([k, v]) => ['--env', `${k}=${v}`]), '--args', ...args], { stdio: 'ignore' })
    : spawn(executable, args, { stdio: 'ignore', env });
  // Every exit path closes this instance: normal close, a thrown error, or the script itself crashing.
  const kill = () => killProfile(userData);
  process.once('exit', kill);
  if (!cdp) return { proc, userData, extDir, close: async () => { kill(); process.off('exit', kill); } };
  let browser;
  for (let i = 0; i < 60 && !browser; i++) {
    await new Promise((r) => setTimeout(r, 500));
    browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`).catch(() => undefined);
  }
  if (!browser) { kill(); throw new Error(`${executable} did not open a debugging port (some forks, e.g. Cursor, disable it)`); }
  let page;
  for (let i = 0; i < 60 && !page; i++) {
    page = browser.contexts().flatMap((c) => c.pages()).find((p) => p.url().includes('workbench.html'));
    if (!page) await new Promise((r) => setTimeout(r, 500));
  }
  if (!page) { kill(); throw new Error('no workbench window appeared'); }
  // Same window size for every capture, whatever the screen.
  try {
    const session = await page.context().newCDPSession(page);
    const { windowId } = await session.send('Browser.getWindowForTarget');
    await session.send('Browser.setWindowBounds', { windowId, bounds: { left: 40, top: 40, width: 1440, height: 900, windowState: 'normal' } });
  } catch { /* some builds do not expose window bounds */ }
  await page.waitForSelector('.monaco-workbench .part.editor', { timeout: 60000 }).catch((e) => { kill(); throw e; });
  const close = async () => {
    await browser.close().catch(() => {});
    kill();
    process.off('exit', kill);
  };
  return { page, browser, proc, close, userData, extDir };
}

/** Antigravity's first-run dialog is modal and swallows Enter; a real user dismissed it long before using Sixfold. */
export async function dismissFirstRun(page) {
  const welcome = page.locator('.antigravity-ide-welcome.visible button');
  if (await welcome.count()) await welcome.first().click({ force: true });
}

export async function runCommand(page, label) {
  await dismissFirstRun(page);
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+Shift+P' : 'Control+Shift+P');
  await page.waitForSelector('.quick-input-widget:not([style*="display: none"]) input');
  await page.keyboard.type(label, { delay: 5 });
  // Wait until the matching row is the focused one, then Enter: some forks (Antigravity's AI "similar commands")
  // filter slowly and an early Enter is lost. Not a click: Antigravity's first-run dialog covers the palette.
  await page.locator('.quick-input-list .monaco-list-row.focused', { hasText: label }).first().waitFor({ timeout: 15000 });
  await page.keyboard.press('Enter');
}

/** Kill every process (main and helpers) started with this profile, then confirm none is left. */
export function killProfile(userData) {
  if (process.platform === 'win32') {
    // No pkill: stop every process whose command line names this profile (not this PowerShell itself).
    const like = userData.replace(/'/g, "''");
    spawnSync('powershell', ['-NoProfile', '-Command', `Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -like '*${like}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`]);
    return;
  }
  spawnSync('pkill', ['-f', userData]);
  for (let i = 0; i < 20; i++) {
    if (spawnSync('pgrep', ['-f', userData]).status !== 0) return;
    spawnSync('sleep', ['0.25']);
  }
  spawnSync('pkill', ['-9', '-f', userData]);
}
