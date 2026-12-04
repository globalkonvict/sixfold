// Screenshot lab snapshots with headless Chrome (no windows). Usage: node scripts/lab-shot.js <theme> <state> [out.png] [skin=1]
import { chromium } from 'playwright-core';
const [theme = 'soft-serve', state = 'palette', out = `/tmp/lab-${theme}-${state}.png`, skin = '1'] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('requestfailed', (r) => errors.push(`failed: ${r.url()}`));
  await page.goto(`http://localhost:${process.env.PORT || 4747}/snapshots/${theme}-${state}.html`);
  if (skin === '0') await page.evaluate(() => { document.getElementById('sixfold-skin').disabled = true; });
  await page.waitForTimeout(800);
  await page.screenshot({ path: out });
  console.log(out, errors.length ? `\n${errors.slice(0, 8).join('\n')}` : '(no errors)');
} finally { await browser.close(); }
