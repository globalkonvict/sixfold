// Assemble the Layer 3 skin from skins/*.css. Shared by the extension, the CLI and the design lab.
//
// Authoring rules for skins/*.css:
//   - base.css is shared structure; <theme-id>.css holds one theme. Both are written as nested CSS and wrapped here
//     in their theme scope, so selectors never need the theme class.
//   - Effects live in blocks the user can switch off:  @media (--sf-glow) {…}  @media (--sf-blur) {…}  @media (--sf-motion) {…}
//     They resolve to `all` or `not all`; motion also requires prefers-reduced-motion: no-preference.
//   - Menus: menu.css (shared) and <theme-id>.menu.css go into BOTH the page and the editor menu's Shadow DOM,
//     so title bar menus and the editor's right-click menu always look the same.
//   - Anything else only inside the Shadow DOM goes in shadow/<theme-id>.css (scoped with :host-context).
'use strict';
const fs = require('fs');
const path = require('path');

const DEFAULT_EFFECTS = { glow: true, blur: true, motion: true };

function read(file, depth = 0) {
  if (!fs.existsSync(file)) return '';
  if (depth > 3) throw new Error(`skin include nested too deeply at ${file}`);
  // `@sixfold-include name;` pulls in skins/<name>.css (opt-in shared blocks such as islands).
  return fs.readFileSync(file, 'utf8').replace(/@sixfold-include\s+([\w-]+);/g, (_, name) => read(path.join(path.dirname(file), `${name}.css`), depth + 1));
}

function resolveEffects(css, effects) {
  return css
    .replace(/@media\s*\(--sf-glow\)/g, `@media ${effects.glow ? 'all' : 'not all'}`)
    .replace(/@media\s*\(--sf-blur\)/g, `@media ${effects.blur ? 'all' : 'not all'}`)
    .replace(/@media\s*\(--sf-motion\)/g, `@media ${effects.motion ? '(prefers-reduced-motion: no-preference)' : 'not all'}`);
}

/**
 * @param {object} o
 * @param {string} o.skinsDir    folder with base.css, <id>.css, shadow/, forks/, generated/vars.css
 * @param {string} o.fontsDir    folder with <Family>/<file> font files (fonts/ in the repo, fonts/ in the VSIX)
 * @param {{themes: Record<string, {id: string, themeClass: string}>}} o.presets  presets.json
 * @param {{glow?: boolean, blur?: boolean, motion?: boolean}} [o.effects]
 * @param {string[]} [o.forks]   fork names whose forks/<name>.css should be included
 * @param {boolean} [o.withFonts=true] include font files in the result
 * @returns {Record<string, string|Buffer>} files for injector.apply()
 */
function assemble({ skinsDir, fontsDir, presets, effects = {}, forks = [], withFonts = true }) {
  const fx = { ...DEFAULT_EFFECTS, ...effects };
  const themes = Object.values(presets.themes);
  const scopeAll = themes.map((t) => `.monaco-workbench.${t.themeClass}`).join(',\n');
  const fonts = fontFaces(fontsDir);
  const parts = [
    '/* Sixfold skin (Layer 3). Generated at apply time; Remove deletes this folder. */',
    fonts.css,
    read(path.join(skinsDir, 'generated/vars.css')),
    read(path.join(skinsDir, 'keyframes.css')), // @keyframes cannot be nested, so they stay top level
    `:is(${scopeAll}) {\n${read(path.join(skinsDir, 'base.css'))}\n${read(path.join(skinsDir, 'menu.css'))}\n}`,
    ...themes.map((t) => `.monaco-workbench.${t.themeClass} {\n${read(path.join(skinsDir, `${t.id}.css`))}\n${read(path.join(skinsDir, `${t.id}.menu.css`))}\n}`),
    ...forks.map((f) => `:is(${scopeAll}) {\n${read(path.join(skinsDir, 'forks', `${f}.css`))}\n}`),
  ];
  const shadow = themes.map((t) => {
    const css = read(path.join(skinsDir, `${t.id}.menu.css`)) + read(path.join(skinsDir, 'shadow', `${t.id}.css`));
    return css && `:host-context(.monaco-workbench.${t.themeClass}) {\n${css}\n}`;
  }).filter(Boolean);
  const files = {
    'sixfold.css': resolveEffects(parts.filter(Boolean).join('\n\n'), fx),
    'sixfold-shadow.css': resolveEffects([fonts.css, `:host-context(:is(${scopeAll})) {\n${read(path.join(skinsDir, 'menu.css'))}\n${read(path.join(skinsDir, 'shadow/base.css'))}\n}`, ...shadow].filter(Boolean).join('\n\n'), fx),
    'sixfold.js': read(path.join(__dirname, 'shadow-loader.js')),
  };
  if (withFonts) for (const f of fonts.files) files[`fonts/${f}`] = fs.readFileSync(path.join(fontsDir, f));
  return files;
}

/** @font-face rules for every .ttf/.otf under fontsDir, with weight ranges and italics read from the file name. */
function fontFaces(fontsDir) {
  if (!fontsDir || !fs.existsSync(fontsDir)) return { css: '', files: [] };
  const families = JSON.parse(read(path.join(fontsDir, 'fonts.json')) || '{"families":{}}').families;
  const files = [];
  const rules = [];
  for (const family of Object.keys(families)) {
    const dir = family.replace(/\s+/g, '');
    if (!fs.existsSync(path.join(fontsDir, dir))) continue;
    for (const file of fs.readdirSync(path.join(fontsDir, dir)).filter((f) => /\.(ttf|otf)$/i.test(f)).sort()) {
      const rel = `${dir}/${file}`;
      files.push(rel);
      const italic = /italic/i.test(file);
      const fixed = file.match(/(?:-|^)(\d00)-|(Regular|Medium|SemiBold|Bold)/);
      const weights = { Regular: 400, Medium: 500, SemiBold: 600, Bold: 700 };
      // Static families name each weight; a bare "-Italic" next to a "-Regular" is the 400 italic. Anything else is variable.
      const staticItalic = !fixed && italic && fs.existsSync(path.join(fontsDir, dir, file.replace(/-Italic/, '-Regular')));
      const weight = fixed ? (fixed[1] || weights[fixed[2]]) : staticItalic ? 400 : '100 900';
      const format = file.endsWith('.otf') ? 'opentype' : 'truetype';
      rules.push(`@font-face { font-family: "${family}"; src: url("./fonts/${rel}") format("${format}"); font-weight: ${weight}; font-style: ${italic ? 'italic' : 'normal'}; font-display: swap; }`);
    }
  }
  return { css: rules.join('\n'), files };
}

module.exports = { assemble, resolveEffects, DEFAULT_EFFECTS };
