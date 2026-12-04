// Package both extensions into dist/*.vsix. Run `npm run package` (it builds first).
import { createVSIX } from '@vscode/vsce';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './lib/tokens.js';

mkdirSync(join(ROOT, 'dist'), { recursive: true });
const sums = [];
for (const pkg of ['themes', 'makeover']) {
  const cwd = join(ROOT, 'packages', pkg);
  copyFileSync(join(ROOT, 'LICENSE'), join(cwd, 'LICENSE'));
  copyFileSync(join(ROOT, 'CHANGELOG.md'), join(cwd, 'CHANGELOG.md'));
  const { name, version } = JSON.parse(readFileSync(join(cwd, 'package.json'), 'utf8'));
  const packagePath = join(ROOT, 'dist', `${name}-${version}.vsix`);
  await createVSIX({ cwd, packagePath, dependencies: false, allowStarActivation: false });
  sums.push(`${createHash('sha256').update(readFileSync(packagePath)).digest('hex')}  ${name}-${version}.vsix`);
  console.log(packagePath);
}
// The installers download these from the GitHub release and refuse files that don't match.
writeFileSync(join(ROOT, 'dist', 'SHA256SUMS'), sums.join('\n') + '\n');
// The npm package (packages/installer) ships the licence too; dist/cli.cjs comes from `npm run build`.
copyFileSync(join(ROOT, 'LICENSE'), join(ROOT, 'packages/installer/LICENSE'));
