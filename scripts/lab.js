// Design lab server: serves apps/lab and assembles the skin from source on every request, so a CSS edit shows on reload.
// Token color changes need a recapture (npm run lab:capture). Run: npm run lab  ->  http://localhost:4747
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { ROOT } from './lib/tokens.js';
import { build } from './build.js';

const require = createRequire(import.meta.url);
const { assemble } = require('../packages/makeover/src/skin.js');
const LAB = join(ROOT, 'apps/lab');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff': 'font/woff', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' };
const port = Number(process.env.PORT || 4747);

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://lab');
  try {
    if (url.pathname === '/skin/sixfold.css' || url.pathname === '/skin/sixfold-shadow.css') {
      build();
      const effects = Object.fromEntries(['glow', 'blur', 'motion'].map((k) => [k, url.searchParams.get(k) !== '0']));
      const presets = JSON.parse(await readFile(join(ROOT, 'packages/makeover/presets.json'), 'utf8'));
      const files = assemble({ skinsDir: join(ROOT, 'packages/makeover/skins'), fontsDir: join(ROOT, 'fonts'), presets, effects, withFonts: false });
      res.writeHead(200, { 'content-type': 'text/css', 'cache-control': 'no-store' });
      return res.end(files[url.pathname.slice(6)]);
    }
    const rel = url.pathname.startsWith('/skin/fonts/') ? join('..', '..', 'fonts', url.pathname.slice(12)) : url.pathname === '/' ? 'index.html' : url.pathname;
    const file = normalize(join(LAB, decodeURIComponent(rel)));
    if (!file.startsWith(ROOT + sep)) throw Object.assign(new Error('forbidden'), { code: 'ENOENT' });
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch (e) {
    res.writeHead(e.code === 'ENOENT' ? 404 : 500, { 'content-type': 'text/plain' });
    res.end(String(e.message));
  }
}).listen(port, () => console.log(`Sixfold lab: http://localhost:${port}`));
