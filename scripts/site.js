// Builds apps/site/public for Cloudflare Workers static assets: the page, with each theme's materials filled in from
// tokens/, the installer scripts, and the live replica (lab snapshots plus the skin assembled from source).
// Run: npm run site   (then: npx wrangler@4 dev --cwd apps/site, or any static server on apps/site/public)
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { ROOT } from './lib/tokens.js';
import { build } from './build.js';

const require = createRequire(import.meta.url);
const { assemble } = require('../packages/makeover/src/skin.js');
const SRC = join(ROOT, 'apps/site/src');
const OUT = join(ROOT, 'apps/site/public');
const version = JSON.parse(readFileSync(join(ROOT, 'packages/makeover/package.json'), 'utf8')).version;

const token = (id) => JSON.parse(readFileSync(join(ROOT, 'tokens', `${id}.json`), 'utf8'));
const fill = {
  font: (t) => `${t.font.ui[0]} ${t.font.uiWeight} for the interface, ${t.font.code[0]} ${t.font.codeSize} px for code`,
  shape: (t) => [t.shape.radius ? `${t.shape.radius} px corners` : 'Square corners', t.shape.border ? `${t.shape.border} px outlines` : 'no outlines', t.shape.gap ? `${t.shape.gap} px gaps between panels` : 'panels edge to edge'].join(', '),
  motion: (t) => `${t.motion.duration} ms, ${/steps/.test(t.motion.easing) ? 'stepped' : t.motion.easing === 'linear' ? 'linear' : 'eased out'}; off when your system asks for reduced motion`,
};

build();
rmSync(OUT, { recursive: true, force: true });
cpSync(SRC, OUT, { recursive: true, filter: (p) => !p.includes('.impeccable') });
const page = readFileSync(join(SRC, 'index.html'), 'utf8')
  .replace(/\{\{(font|shape|motion):([a-z-]+)\}\}/g, (_, k, id) => fill[k](token(id)))
  .replace(/\{\{version\}\}/g, version);
if (/\{\{/.test(page)) throw new Error('unfilled placeholder in index.html');
// Link previews need absolute URLs; the deployed origin is only known at release (SITE_URL, a repository variable).
const site = process.env.SITE_URL?.trim().replace(/\/$/, '');
writeFileSync(join(OUT, 'index.html'), site ? page.replace('content="/img/og.png">', `content="${site}/img/og.png">\n  <meta property="og:url" content="${site}/">`) : page);
for (const f of ['install.sh', 'install.ps1']) cpSync(join(ROOT, 'packages/installer', f), join(OUT, f));

// Live replica: palette snapshots only; they load ../vendor, ../skin and ../snapshot.js.
const lab = join(ROOT, 'apps/lab');
mkdirSync(join(OUT, 'lab/snapshots'), { recursive: true });
for (const f of readdirSync(join(lab, 'snapshots')).filter((f) => f.endsWith('-palette.html'))) cpSync(join(lab, 'snapshots', f), join(OUT, 'lab/snapshots', f));
cpSync(join(lab, 'vendor'), join(OUT, 'lab/vendor'), { recursive: true });
cpSync(join(lab, 'snapshot.js'), join(OUT, 'lab/snapshot.js'));
const presets = JSON.parse(readFileSync(join(ROOT, 'packages/makeover/presets.json'), 'utf8'));
const skin = assemble({ skinsDir: join(ROOT, 'packages/makeover/skins'), fontsDir: join(ROOT, 'fonts'), presets, effects: { glow: true, blur: true, motion: true } });
for (const [rel, body] of Object.entries(skin)) {
  if (rel.endsWith('.js')) continue; // the replica is static; sixfold.js only matters inside the editor
  mkdirSync(dirname(join(OUT, 'lab/skin', rel)), { recursive: true });
  writeFileSync(join(OUT, 'lab/skin', rel), body);
}
console.log(`site: apps/site/public (Sixfold ${version})`);
