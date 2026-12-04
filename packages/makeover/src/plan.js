// The consent page ("What will change?"). Lists every setting and file before Sixfold writes anything.
'use strict';
const crypto = require('crypto');

const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const show = (v) => (v === undefined ? '<span class="muted">default</span>' : `<code>${esc(JSON.stringify(v))}</code>`);

function planHtml({ themes, theme, settings, status, settingsPath, appName, cspSource }) {
  const nonce = crypto.randomBytes(16).toString('base64');
  const rows = settings.map((s) => `<tr${s.supported ? '' : ' class="muted"'}><td><code>${esc(s.key)}</code></td><td>${show(s.from)}</td><td>${s.supported ? show(s.to) : 'not in this editor version, skipped'}</td></tr>`).join('');
  const files = status.error
    ? `<p class="warn">${esc(status.error)} Only colors and settings will be applied.</p>`
    : `<ul>
        <li>Adds one stylesheet link and one small script tag to <code>${esc(status.html)}</code>, between <code>&lt;!-- sixfold:start --&gt;</code> and <code>&lt;!-- sixfold:end --&gt;</code>.</li>
        <li>Saves the original first, as <code>${esc(status.html)}.sixfold-${esc(status.stamp)}.bak</code>.</li>
        <li>Writes the skin, its menu loader and about 6 MB of bundled fonts (SIL Open Font License) into <code>${esc(status.skinDir)}</code>. No fonts are installed on your system.</li>
      </ul>
      ${status.writable ? '' : `<p class="warn">This install folder is read-only, so the skin cannot be applied here. Colors and settings will still be applied. The Troubleshooting guide explains how to make the full makeover possible.</p>`}`;
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}';">
<style>
  body { font-family: var(--vscode-font-family); font-size: var(--vscode-font-size); color: var(--vscode-foreground); max-width: 820px; margin: 0 auto; padding: 24px 28px 48px; line-height: 1.55; }
  h1 { font-size: 1.6em; margin: 0 0 4px; } h2 { font-size: 1.1em; margin: 28px 0 8px; }
  .lede { color: var(--vscode-descriptionForeground); margin: 0 0 20px; }
  fieldset { border: 0; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: 6px; }
  label { display: inline-flex; align-items: center; gap: 6px; padding: 6px 10px; border: 1px solid var(--vscode-widget-border, var(--vscode-panel-border)); border-radius: 6px; cursor: pointer; min-height: 24px; }
  label:has(input:checked) { border-color: var(--vscode-focusBorder); background: var(--vscode-list-inactiveSelectionBackground); }
  table { border-collapse: collapse; width: 100%; } td, th { text-align: left; padding: 6px 8px; border-bottom: 1px solid var(--vscode-panel-border); vertical-align: top; }
  code { font-family: var(--vscode-editor-font-family); font-size: 0.92em; word-break: break-all; }
  .muted { color: var(--vscode-descriptionForeground); }
  .warn { border-left: 3px solid var(--vscode-editorWarning-foreground); padding: 8px 12px; background: var(--vscode-textBlockQuote-background); }
  .actions { display: flex; gap: 10px; margin-top: 28px; position: sticky; bottom: 0; padding: 12px 0; background: var(--vscode-editor-background); }
  button { font: inherit; padding: 8px 16px; min-height: 32px; border-radius: 4px; border: 1px solid transparent; cursor: pointer; }
  .primary { background: var(--vscode-button-background); color: var(--vscode-button-foreground); }
  .primary:hover { background: var(--vscode-button-hoverBackground); }
  .secondary { background: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground); }
  button:focus-visible, input:focus-visible { outline: 2px solid var(--vscode-focusBorder); outline-offset: 2px; }
</style></head><body>
<h1>What Sixfold will change</h1>
<p class="lede">Nothing below is written until you choose <strong>Apply full makeover</strong>. Everything can be undone.</p>

<h2>Theme</h2>
<fieldset>${themes.map((t) => `<label><input type="radio" name="theme" value="${esc(t)}"${t === theme ? ' checked' : ''}>${esc(t.replace('Sixfold ', ''))}</label>`).join('')}</fieldset>

<h2>Your settings (Layer 2)</h2>
<p>Written to <code>${esc(settingsPath)}</code> through ${esc(appName)}'s own settings API, which keeps your comments. Your current values are saved first. They come back when you switch to a non-Sixfold theme or remove the makeover, unless you have changed a setting yourself in the meantime.</p>
<table><thead><tr><th>Setting</th><th>Now</th><th>After</th></tr></thead><tbody>${rows}</tbody></table>

<h2>${esc(appName)}'s own files (Layer 3)</h2>
${files}
<ul>
  <li>${esc(appName)} will then report that <em>your installation appears to be corrupt</em>. That notice is expected: the files were changed on purpose. It goes away when you remove the makeover. Sixfold does not hide it.</li>
  <li>Every ${esc(appName)} update replaces these files and removes the skin. Sixfold notices and offers a one-click re-apply.</li>
  <li>Unsupported surfaces are left alone: the macOS menu bar, native title bars and native menus.</li>
</ul>

<h2>How to undo</h2>
<ul>
  <li>Command Palette: <strong>Sixfold: Remove Full Makeover</strong> restores the original file byte for byte and puts your settings back.</li>
  <li>Uninstalling the Sixfold extension does the same automatically.</li>
  <li>From a terminal, even if the editor will not start: <code>npx sixfold rollback</code>.</li>
</ul>

<div class="actions">
  <button class="primary" id="apply">Apply full makeover</button>
  <button class="secondary" id="colors">Colors only</button>
</div>
<script nonce="${nonce}">
  const vscode = acquireVsCodeApi();
  document.getElementById('apply').addEventListener('click', () => vscode.postMessage({ type: 'apply' }));
  document.getElementById('colors').addEventListener('click', () => vscode.postMessage({ type: 'colors' }));
  document.querySelectorAll('input[name=theme]').forEach((r) => r.addEventListener('change', () => vscode.postMessage({ type: 'theme', theme: r.value })));
</script>
</body></html>`;
}

module.exports = { planHtml };
