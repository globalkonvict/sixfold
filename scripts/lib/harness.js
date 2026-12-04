// Shared settings and helpers for driving a private editor copy (lab capture, screenshots, round-trip tests).
import { existsSync, mkdirSync, writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { ROOT } from './editor.js';

export const VSCODIUM_VERSION = '1.143.17232';

/** Settings that make captures deterministic and keep the maintainer's machine (prompt, paths, accounts) out of them. */
export function harnessSettings(extra = {}) {
  const shell = { path: '/bin/bash', args: ['--noprofile', '--norc'], env: { PS1: 'sixfold $ ', BASH_SILENCE_DEPRECATION_WARNING: '1' } };
  return {
    'workbench.startupEditor': 'none',
    'workbench.tips.enabled': false,
    'workbench.enableExperiments': false,
    'telemetry.telemetryLevel': 'off',
    'update.mode': 'none',
    'extensions.autoCheckUpdates': false,
    'extensions.ignoreRecommendations': true,
    'git.openRepositoryInParentFolders': 'never',
    'git.enabled': false,
    'security.workspace.trust.enabled': false,
    'terminal.integrated.gpuAcceleration': 'off',
    'terminal.integrated.defaultProfile.osx': 'sixfold',
    'terminal.integrated.defaultProfile.linux': 'sixfold',
    'terminal.integrated.profiles.osx': { sixfold: shell },
    'terminal.integrated.profiles.linux': { sixfold: shell },
    'terminal.integrated.shellIntegration.enabled': false,
    'chat.disableAIFeatures': true,
    'editor.minimap.renderCharacters': false,
    'window.restoreWindows': 'none',
    ...extra,
  };
}

export const settingsPath = (userData) => join(userData, 'User/settings.json');
export function setSettings(userData, settings) {
  writeFileSync(settingsPath(userData), JSON.stringify(settings, null, 2));
}
export const readSettings = (userData) => JSON.parse(readFileSync(settingsPath(userData), 'utf8'));

/** Private VSCodium copy (MIT-licensed binaries); downloaded once into .vscode-test/forks/vscodium. */
export function vscodiumExecutable() {
  const dir = join(ROOT, '.vscode-test/forks/vscodium');
  const exe = process.platform === 'darwin' ? join(dir, 'VSCodium.app/Contents/MacOS/VSCodium') : join(dir, 'codium');
  if (existsSync(exe)) return exe;
  mkdirSync(dir, { recursive: true });
  const arch = process.arch === 'arm64' ? 'arm64' : 'x64';
  const asset = process.platform === 'darwin' ? `VSCodium-darwin-${arch}-${VSCODIUM_VERSION}.zip` : `VSCodium-linux-${arch}-${VSCODIUM_VERSION}.tar.gz`;
  const url = `https://github.com/VSCodium/vscodium/releases/download/${VSCODIUM_VERSION}/${asset}`;
  const file = join(dir, asset);
  execFileSync('curl', ['-sSfL', '-o', file, url], { stdio: 'inherit' });
  if (asset.endsWith('.zip')) execFileSync('unzip', ['-q', '-o', file, '-d', dir]);
  else execFileSync('tar', ['-xzf', file, '-C', dir]);
  return exe;
}

export function appRootOf(exe) {
  if (process.platform === 'darwin') return exe.replace(/MacOS\/[^/]+$/, 'Resources/app');
  const root = dirname(exe);
  // Newer Windows builds keep resources in a versioned folder: <install>/<commit>/resources/app
  const dirs = ['.', ...readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)];
  return dirs.map((d) => join(root, d, 'resources/app')).find((d) => existsSync(join(d, 'product.json'))) || join(root, 'resources/app');
}

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Open a file through Quick Open and wait for its editor. */
export async function openFile(page, name) {
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+P' : 'Control+P');
  await page.waitForSelector('.quick-input-widget .quick-input-box input');
  await page.keyboard.type(name, { delay: 10 });
  await wait(700);
  await page.keyboard.press('Enter');
  await wait(900);
}

export async function command(page, label) {
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+Shift+P' : 'Control+Shift+P');
  await page.waitForSelector('.quick-input-widget .quick-input-box input');
  await page.keyboard.type(label, { delay: 8 });
  await wait(600);
  await page.keyboard.press('Enter');
  await wait(600);
}

/** Wait until the workbench carries the theme class (settings.json changes apply live). */
export async function waitForThemeClass(page, cls) {
  await page.waitForFunction((c) => document.querySelector('.monaco-workbench')?.classList.contains(c), cls, { timeout: 20000 });
  await wait(500);
}
