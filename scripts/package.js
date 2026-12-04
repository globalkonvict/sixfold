// Package both extensions into dist/*.vsix. Run `npm run package` (it builds first).
import { createVSIX } from '@vscode/vsce';
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './lib/tokens.js';

mkdirSync(join(ROOT, 'dist'), { recursive: true });
for (const pkg of ['themes', 'makeover']) {
  const cwd = join(ROOT, 'packages', pkg);
  copyFileSync(join(ROOT, 'LICENSE'), join(cwd, 'LICENSE'));
  copyFileSync(join(ROOT, 'CHANGELOG.md'), join(cwd, 'CHANGELOG.md'));
  const { name, version } = JSON.parse(readFileSync(join(cwd, 'package.json'), 'utf8'));
  const packagePath = join(ROOT, 'dist', `${name}-${version}.vsix`);
  await createVSIX({ cwd, packagePath, dependencies: false, allowStarActivation: false });
  console.log(packagePath);
}
