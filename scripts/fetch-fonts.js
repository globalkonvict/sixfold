// Maintainer script: download the fonts listed in fonts/fonts.json into fonts/<Family>/. Run once; the files are committed.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync, mkdtempSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

const root = resolve(import.meta.dirname, '..');
const { families } = JSON.parse(readFileSync(join(root, 'fonts/fonts.json'), 'utf8'));
const zips = new Map();
const get = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`); return Buffer.from(await r.arrayBuffer()); };

for (const [family, { files }] of Object.entries(families)) {
  const dir = join(root, 'fonts', family.replaceAll(' ', ''));
  mkdirSync(dir, { recursive: true });
  for (const [name, src] of Object.entries(files)) {
    if (existsSync(join(dir, name))) continue;
    const url = src.startsWith('gf:') ? `https://raw.githubusercontent.com/google/fonts/main/${encodeURI(src.slice(3)).replaceAll('[', '%5B').replaceAll(']', '%5D')}` : src;
    const [zipUrl, member] = url.split('#');
    if (member) {
      if (!zips.has(zipUrl)) {
        const tmp = mkdtempSync(join(tmpdir(), 'sixfold-font-'));
        writeFileSync(join(tmp, 'f.zip'), await get(zipUrl));
        execFileSync('unzip', ['-q', '-o', join(tmp, 'f.zip'), '-d', tmp]);
        zips.set(zipUrl, tmp);
      }
      writeFileSync(join(dir, name), readFileSync(join(zips.get(zipUrl), member)));
    } else writeFileSync(join(dir, name), await get(url));
    console.log(`${family}: ${name}`);
  }
}
