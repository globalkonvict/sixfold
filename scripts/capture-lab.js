// Capture real workbench DOM from a private VSCodium copy for the design lab (apps/lab/snapshots).
// VSCodium ships MIT-licensed binaries, so its compiled workbench CSS and DOM may be redistributed with its licence.
// One editor window, reused for every theme and state, and always closed. Run: npm run lab:capture
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { launch, ROOT } from './lib/editor.js';
import { harnessSettings, setSettings, vscodiumExecutable, appRootOf, openFile, command, waitForThemeClass, wait } from './lib/harness.js';
import { build } from './build.js';

const LAB = join(ROOT, 'apps/lab');
const VENDOR = join(LAB, 'vendor');
const only = process.argv[2];

const themes = build().filter((t) => !only || t.id === only);
const presets = JSON.parse(readFileSync(join(ROOT, 'packages/makeover/presets.json'), 'utf8')).themes;
const exe = vscodiumExecutable();
const appRoot = appRootOf(exe);

// Copy a file the workbench references into vendor/assets and return its lab-relative URL.
const copied = new Map();
function vendorAsset(absPath) {
  if (!copied.has(absPath)) {
    mkdirSync(join(VENDOR, 'assets'), { recursive: true });
    const name = basename(absPath).replace(/[?#].*$/, '');
    cpSync(absPath.replace(/[?#].*$/, ''), join(VENDOR, 'assets', name));
    copied.set(absPath, `assets/${name}`);
  }
  return copied.get(absPath);
}

function vendorWorkbenchCss() {
  const src = join(appRoot, 'out/vs/workbench/workbench.desktop.main.css');
  const css = readFileSync(src, 'utf8').replace(/url\((['"]?)([^'")]+)\1\)/g, (m, q, url) => {
    if (/^(data:|https?:|#)/.test(url)) return m;
    const abs = resolve(dirname(src), url.replace(/[?#].*$/, ''));
    return existsSync(abs) ? `url(${q}${vendorAsset(abs)}${q})` : m;
  });
  mkdirSync(VENDOR, { recursive: true });
  writeFileSync(join(VENDOR, 'workbench.css'), `/* From VSCodium ${appRoot.match(/\d+\.\d+\.\d+/)?.[0] ?? ''}, MIT licence: see LICENSE-vscodium.txt */\n${css}`);
  for (const f of ['LICENSE.txt', 'LICENSE']) if (existsSync(join(appRoot, f))) cpSync(join(appRoot, f), join(VENDOR, 'LICENSE-vscodium.txt'));
}

/** Serialize the live workbench: CSSOM rules inlined, canvases as images, inputs keep their value, no scripts. */
const serialize = () => {
  const doc = document.documentElement.cloneNode(true);
  const liveStyles = [...document.querySelectorAll('style')];
  [...doc.querySelectorAll('style')].forEach((s, i) => {
    try { s.textContent = [...liveStyles[i].sheet.cssRules].map((r) => r.cssText).join('\n'); } catch { /* keep text */ }
  });
  const liveCanvases = [...document.querySelectorAll('canvas')];
  [...doc.querySelectorAll('canvas')].forEach((c, i) => {
    try {
      const img = document.createElement('img');
      img.src = liveCanvases[i].toDataURL();
      img.setAttribute('style', c.getAttribute('style') || '');
      img.className = c.className;
      c.replaceWith(img);
    } catch { c.remove(); }
  });
  const liveInputs = [...document.querySelectorAll('input')];
  [...doc.querySelectorAll('input')].forEach((n, i) => n.setAttribute('value', liveInputs[i].value));
  doc.querySelectorAll('script, meta[http-equiv]').forEach((n) => n.remove());
  return `<!DOCTYPE html>\n${doc.outerHTML}`;
};

function finish(html, file) {
  const base = `vscode-file://vscode-app${appRoot}`;
  html = html
    .replace(/<link rel="stylesheet" href="[^"]*workbench\.desktop\.main\.css">/, '<link rel="stylesheet" href="../vendor/workbench.css">')
    .replaceAll(/vscode-file:\/\/vscode-app(\/[^"')\s]+)/g, (m, p) => (existsSync(decodeURI(p).replace(/[?#].*$/, '')) ? `../vendor/${vendorAsset(decodeURI(p))}` : m))
    .replace('</head>', '<link rel="stylesheet" id="sixfold-skin" href="../skin/sixfold.css"><script src="../snapshot.js"></script></head>')
    // The snapshots are published with the site: keep the maintainer's home folder out of file URIs.
    .replaceAll(`file://${ROOT}`, 'file:///workspace/sixfold');
  if (html.includes(ROOT)) console.warn(`warning: ${file} still contains the local repository path`);
  if (html.includes(base)) console.warn(`warning: ${file} still references the app root`);
  writeFileSync(join(LAB, 'snapshots', file), html);
  console.log(`  ${file} (${(html.length / 1024).toFixed(0)} KB)`);
}

rmSync(join(LAB, 'snapshots'), { recursive: true, force: true });
mkdirSync(join(LAB, 'snapshots'), { recursive: true });
vendorWorkbenchCss();

const settings = (t) => harnessSettings({ 'workbench.colorTheme': t.name, 'chat.disableAIFeatures': false, 'window.menuStyle': 'custom', 'editor.fontFamily': presets[t.name].settings['editor.fontFamily'] });
const editor = await launch({ executable: exe, profile: 'lab', extensions: [join(ROOT, 'packages/themes'), join(ROOT, 'test/probe')], settings: settings(themes[0]) });
try {
  const { page, userData } = editor;
  await wait(2000);
  for (const f of ['parser.rs', 'report.py', 'orders.ts']) await openFile(page, f);
  await page.keyboard.press('Control+`');
  await wait(1500);
  await page.keyboard.type('sh colors.sh', { delay: 5 });
  await page.keyboard.press('Enter');
  await wait(800);
  for (const t of themes) {
    console.log(t.id);
    setSettings(userData, settings(t));
    await waitForThemeClass(page, presets[t.name].themeClass);
    await page.click('.part.editor .monaco-editor .view-lines');
    await command(page, 'Sixfold Probe: Notify');
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+Shift+P' : 'Control+Shift+P');
    await page.keyboard.type('view toggle', { delay: 8 });
    await wait(900);
    await page.keyboard.press('ArrowDown');
    await wait(300);
    finish(await page.evaluate(serialize), `${t.id}-palette.html`);
    await page.keyboard.press('Escape');
    await wait(300);
    await page.click('.explorer-folders-view .monaco-list-row >> nth=1', { button: 'right' });
    await wait(700);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await wait(200);
    finish(await page.evaluate(serialize), `${t.id}-menu.html`);
    await page.keyboard.press('Escape');
  }
} finally {
  await editor.close();
}
