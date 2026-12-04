// Render design/brand/mark.svg to the 256px PNG icons the two extensions need (vsce does not accept SVG icons).
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './lib/tokens.js';

const svg = readFileSync(join(ROOT, 'design/brand/mark.svg'), 'utf8');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 256, height: 256 } });
await page.setContent(`<style>html,body{margin:0;background:transparent}</style>${svg}`);
const png = await page.locator('svg').screenshot({ omitBackground: true });
for (const pkg of ['themes', 'makeover']) writeFileSync(join(ROOT, 'packages', pkg, 'icon.png'), png);
writeFileSync(join(ROOT, 'design/brand/mark.png'), png);
await browser.close();
console.log('icons written');
