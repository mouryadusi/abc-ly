// Measures start-up of the release build in headless Chromium with the CPU slowed 4x (a rough stand-in for a mid-range phone)
// and the network limited to a fast-3G-like profile. These are lab numbers on this machine, not device measurements.
//   npm run perf            prints results and writes docs/PERFORMANCE.md
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
import { build } from './build.mjs'; import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url);
const { chromium } = (() => { try { return require('playwright'); } catch { return require('/home/claude/.npm-global/lib/node_modules/playwright'); } })();
export const BUDGET = { coldReadyMs: 4000, warmReadyMs: 2000, offlineReadyMs: 2000, transferKB: 1300, heapMB: 60 };

// Installed before any page script runs, so it sees the whole start-up: when the first real screen is in the DOM and has been
// painted (two animation frames later), and every long task (>50 ms) on the main thread.
const PROBE = () => {
  window.__lt = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push(Math.round(e.duration)); }).observe({ type: 'longtask', buffered: true }); } catch { /* not supported */ }
  new MutationObserver((_, o) => { if (document.querySelector('#setup, .tile')) { o.disconnect(); requestAnimationFrame(() => requestAnimationFrame(() => { window.__shown = Math.round(performance.now()); })); } }).observe(document, { childList: true, subtree: true });
};
async function cold(browser, dir, gzip) {
  const srv = await startServer(0, dir, { gzip });
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), pg = await ctx.newPage(), cdp = await ctx.newCDPSession(pg);
    await ctx.addInitScript(PROBE);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
    let bytes = 0; cdp.on('Network.loadingFinished', e => { bytes += e.encodedDataLength; });
    const shown = async () => { await pg.waitForFunction(() => window.__shown, null, { polling: 50, timeout: 60000 }); return pg.evaluate(() => window.__shown); };
    await pg.goto(srv.url + '/web/index.html', { waitUntil: 'commit' });
    const o = { shownMs: await shown() };
    o.fcpMs = Math.round(await pg.evaluate(() => performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? -1));
    await pg.waitForLoadState('load'); await pg.waitForTimeout(300);
    const lt = await pg.evaluate(() => window.__lt); o.transferKB = Math.round(bytes / 1024); o.longTasks = lt.length; o.longestTaskMs = Math.max(0, ...lt);
    if (gzip) return o;
    await pg.evaluate(() => navigator.serviceWorker.ready); await pg.waitForTimeout(1500);                   // let the offline cache fill
    bytes = 0; await pg.reload({ waitUntil: 'commit' }); o.warmShownMs = await shown(); await pg.waitForLoadState('load'); o.warmTransferKB = Math.round(bytes / 1024);
    await ctx.setOffline(true); await cdp.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
    await pg.reload({ waitUntil: 'commit' }); o.offlineShownMs = await shown();
    o.offlineWorks = await pg.evaluate(() => !!document.querySelector('#setup, .tile'));
    o.heapMB = Math.round((await cdp.send('Runtime.getHeapUsage')).usedSize / 1048576 * 10) / 10;
    return o;
  } finally { srv.server.closeAllConnections(); srv.server.close(); }
}
export async function measure() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'abcly-perf-')); const r = build(dir), browser = await chromium.launch();
  try {
    const o = await cold(browser, dir, false), g = await cold(browser, dir, true);
    return { build: { files: r.files, bytes: r.bytes, version: r.version }, coldReadyMs: o.shownMs, fcpMs: o.fcpMs, coldTransferKB: o.transferKB, warmReadyMs: o.warmShownMs, warmTransferKB: o.warmTransferKB,
      offlineReadyMs: o.offlineShownMs, offlineWorks: o.offlineWorks, heapMB: o.heapMB, longTasks: o.longTasks, longestTaskMs: o.longestTaskMs, gzipColdReadyMs: g.shownMs, gzipTransferKB: g.transferKB };
  } finally { await browser.close(); fs.rmSync(dir, { recursive: true, force: true }); }
}
export const verdict = o => [
  ['Cold start to first painted screen (4x CPU, fast 3G)', `${o.coldReadyMs} ms`, `${BUDGET.coldReadyMs} ms`, o.coldReadyMs <= BUDGET.coldReadyMs],
  ['Warm start (cached)', `${o.warmReadyMs} ms`, `${BUDGET.warmReadyMs} ms`, o.warmReadyMs <= BUDGET.warmReadyMs],
  ['Start with no network', `${o.offlineReadyMs} ms`, `${BUDGET.offlineReadyMs} ms`, o.offlineReadyMs <= BUDGET.offlineReadyMs && o.offlineWorks],
  ['Downloaded on first visit (everything, until load finishes)', `${o.coldTransferKB} KB`, `${BUDGET.transferKB} KB`, o.coldTransferKB <= BUDGET.transferKB],
  ['JavaScript heap after start', `${o.heapMB} MB`, `${BUDGET.heapMB} MB`, o.heapMB <= BUDGET.heapMB],
];
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const o = await measure(), v = verdict(o);
  const md = `# Performance report\n\nGenerated by \`npm run perf\`. **Lab numbers from headless Chromium on a Linux build machine with the CPU slowed 4x and a fast-3G network profile. They are not measurements from an iPhone, iPad or Android device.**\n\nBuild: ${o.build.files} files, ${(o.build.bytes / 1024).toFixed(0)} KB, version ${o.build.version}.\n\n| Measure | Result | Target | Met |\n|---|---|---|---|\n${v.map(r => `| ${r[0]} | ${r[1]} | ${r[2]} | ${r[3] ? 'yes' : '**no**'} |`).join('\n')}\n\nOther: first contentful paint ${o.fcpMs} ms; long tasks (over 50 ms) during start ${o.longTasks}, longest ${o.longestTaskMs} ms; warm-start transfer ${o.warmTransferKB} KB.\n\nSame cold start when the host compresses text (gzip, as a real web host does): ${o.gzipColdReadyMs} ms, ${o.gzipTransferKB} KB. The budget above uses the uncompressed figure.\n\nMethod note: "painted" means the real first screen (setup or home tiles) is in the page and two animation frames have passed. Earlier versions of this report timed a browser readiness check that ignored the script fonts downloaded right after the first screen, so their 430 KB transfer figure left those out; the figure here counts everything until the page load finishes.\n\nTargets are the app's own budgets (set before measuring). Real-device numbers on the oldest supported iPhone are still needed.\n`;
  fs.writeFileSync(path.join(ROOT, 'docs/PERFORMANCE.md'), md); console.log(md);
  process.exit(v.every(r => r[3]) ? 0 : 1);
}
