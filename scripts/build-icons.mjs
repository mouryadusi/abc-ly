// Renders web/assets/logo.svg to the PNG icons phones need. The output is committed; rerun only when the logo changes.
//   node scripts/build-icons.mjs   (needs Playwright with Chromium)
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { ROOT } from './precache.mjs';
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(process.env.PLAYWRIGHT_PATH || '/home/claude/.npm-global/lib/node_modules/playwright')); }
const svg = fs.readFileSync(path.join(ROOT, 'web/assets/logo.svg'), 'utf8').replace(/<metadata>[\s\S]*<\/metadata>/, '');
const full = svg.replace('rx="16"', 'rx="0"'); // square for platforms that round the corners themselves
const src = s => 'data:image/svg+xml;base64,' + Buffer.from(s).toString('base64');
const b = await chromium.launch(), page = await b.newPage();
for (const [name, size, art, scale] of [['icon-192', 192, svg, 1], ['icon-512', 512, svg, 1], ['icon-180', 180, full, 1], ['icon-maskable-512', 512, full, 0.8]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0;display:grid;place-items:center;height:${size}px;background:${scale < 1 || art === full ? '#2B2F6B' : 'transparent'}"><img src="${src(art)}" width="${size * scale}" height="${size * scale}">`);
  await page.locator('img').evaluate(i => i.decode());
  await page.screenshot({ path: path.join(ROOT, `web/assets/${name}.png`), omitBackground: true });
}
await b.close(); console.log('icons written to web/assets');
