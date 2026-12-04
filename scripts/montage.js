// Compose screenshots into the README overview and the greyscale difference test.
//   screenshots/overview.png         six palettes, in color
//   screenshots/difference-test.png  the same six, greyscale (other surfaces: <name>-<surface>.png): if the themes cannot be told apart by shape, type and
//                                    density alone, the makeover is only a palette swap (brief, section 4).
import { chromium } from 'playwright-core';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, THEME_ORDER } from './lib/tokens.js';

const surface = process.argv[2] || 'palette';
const files = THEME_ORDER.map((id) => [id, join(ROOT, 'screenshots', `${id}-${surface}.jpg`)]).filter(([, f]) => existsSync(f));
if (files.length !== THEME_ORDER.length) console.warn(`only ${files.length} of ${THEME_ORDER.length} themes have a ${surface} screenshot`);
const tiles = files.map(([id, f]) => `<figure><img src="data:image/jpeg;base64,${readFileSync(f).toString('base64')}"><figcaption>${id.replace('-', ' ')}</figcaption></figure>`).join('');
const page = (grey) => `<!DOCTYPE html><style>
  body { margin: 0; background: #15131C; font: 600 22px/1 system-ui, sans-serif; color: #EDEAF4; }
  main { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; padding: 20px; width: 2400px; box-sizing: border-box; }
  figure { margin: 0; } img { width: 100%; display: block; border-radius: 8px; ${grey ? 'filter: grayscale(1);' : ''} }
  figcaption { padding: 10px 2px 0; text-transform: capitalize; }
</style><main>${tiles}</main>`;

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const p = await browser.newPage({ viewport: { width: 2400, height: 800 } });
for (const [grey, name] of [[false, 'overview'], [true, 'difference-test']]) {
  await p.setContent(page(grey));
  const file = surface === 'palette' ? `${name}.png` : `${name}-${surface}.png`;
  await p.locator('main').screenshot({ path: join(ROOT, 'screenshots', file) });
  console.log(`screenshots/${file}`);
}
await browser.close();
