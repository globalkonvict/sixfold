// Bundle extension B (and the CLI) with esbuild, and stage the fonts the skin ships. Run after scripts/build.js.
import { build } from 'esbuild';
import { cpSync, rmSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './lib/tokens.js';

const mk = join(ROOT, 'packages/makeover');
rmSync(join(mk, 'dist'), { recursive: true, force: true });
// mainFields: jsonc-parser's default UMD build hides its requires from the bundler; its ESM build bundles cleanly.
const common = { bundle: true, platform: 'node', format: 'cjs', target: 'node20', logLevel: 'warning', legalComments: 'inline', mainFields: ['module', 'main'] };
await build({ ...common, entryPoints: { extension: join(mk, 'src/extension.js'), uninstall: join(mk, 'src/uninstall.js') }, outdir: join(mk, 'dist'), external: ['vscode'] });
cpSync(join(mk, 'src/shadow-loader.js'), join(mk, 'dist/shadow-loader.js'));

// Fonts: the same files the repo carries, licences included.
rmSync(join(mk, 'fonts'), { recursive: true, force: true });
cpSync(join(ROOT, 'fonts'), join(mk, 'fonts'), { recursive: true });

const cli = join(ROOT, 'packages/installer');
if (existsSync(join(cli, 'src/cli.js'))) {
  mkdirSync(join(cli, 'dist'), { recursive: true });
  await build({ ...common, entryPoints: [join(cli, 'src/cli.js')], outfile: join(cli, 'dist/cli.cjs'), banner: { js: '#!/usr/bin/env node' } });
}
console.log('bundled');
