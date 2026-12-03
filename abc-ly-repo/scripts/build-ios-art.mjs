// Renders the App Store icon (1024 px, square, no transparency) and the launch image from web/assets/logo.svg.
// Output is committed; rerun only if the logo changes.   node scripts/build-ios-art.mjs  (needs Playwright + sharp)
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { ROOT } from './precache.mjs';
const require = createRequire(import.meta.url), G = '/home/claude/.npm-global/lib/node_modules/';
const load = n => { try { return require(n); } catch { return require(G + n); } };
const { chromium } = load('playwright'), sharp = load('sharp');
const svg = fs.readFileSync(path.join(ROOT, 'web/assets/logo.svg'), 'utf8').replace(/<metadata>[\s\S]*<\/metadata>/, '').replace('rx="16"', 'rx="0"');
const uri = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
const b = await chromium.launch(), page = await b.newPage();
const shot = async (size, html, file) => {
  await page.setViewportSize({ width: size, height: size }); await page.setContent(html); await page.locator('img').evaluate(i => i.decode());
  const png = await page.screenshot({ omitBackground: false });
  await sharp(png).flatten({ background: '#2B2F6B' }).removeAlpha().png().toFile(path.join(ROOT, 'native/ios', file));
};
await shot(1024, `<body style="margin:0"><img src="${uri}" width="1024" height="1024">`, 'AppIcon-1024.png');
await shot(2732, `<body style="margin:0;background:#FBF7F0;display:grid;place-items:center;height:2732px"><img src="${uri}" width="640" height="640" style="border-radius:150px">`, 'Splash-2732.png');
await b.close(); console.log('wrote native/ios/AppIcon-1024.png and Splash-2732.png');
