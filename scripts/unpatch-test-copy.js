// Remove a Sixfold patch from a private editor copy in .vscode-test (for example after an interrupted e2e run).
// On macOS only the app itself may modify its bundle, so the removal runs inside the editor through the test probe.
// Usage: node scripts/unpatch-test-copy.js [vscode-version]
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { launch, editorExecutable, TEST_DIR, ROOT } from './lib/editor.js';
import { appRootOf } from './lib/harness.js';

const exe = await editorExecutable(process.argv[2] || '1.149.0');
const htmlPath = join(appRootOf(exe), 'out/vs/code/electron-browser/workbench/workbench.html');
// No editor window unless there is something to undo.
if (!readFileSync(htmlPath, 'utf8').includes('sixfold:start')) { console.log('not patched; nothing to do'); process.exit(0); }
const out = join(TEST_DIR, 'unpatch.json');
rmSync(out, { force: true });
process.env.SIXFOLD_PROBE_OUT = out;
process.env.SIXFOLD_PROBE_INJECT = join(ROOT, 'packages/makeover/src/injector.js');
delete process.env.SIXFOLD_PROBE_CSS;
const ed = await launch({ executable: exe, profile: 'unpatch', extensions: [join(ROOT, 'test/probe')], cdp: false });
try {
  for (let i = 0; i < 120 && !existsSync(out); i++) await new Promise((r) => setTimeout(r, 500));
} finally { await ed.close(); }
const result = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : null;
const html = readFileSync(htmlPath, 'utf8');
console.log(result ? `probe ran in ${result.appName} ${result.vscodeVersion}` : 'probe did not report', '| patched:', html.includes('sixfold:start'));
process.exit(html.includes('sixfold:start') ? 1 : 0);
