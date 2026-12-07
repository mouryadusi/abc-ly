// Builds the release web app into dist/ (the folder capacitor.config.json points at) after the content gates,
// then checks the result is what the iOS shell needs. Run before `npx cap sync ios`.
//   npm run native:prepare
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { build } from './build.mjs'; import { checkBundle } from './bundle-check.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export function prepare() {
  const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'capacitor.config.json'), 'utf8'));
  if (!/^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+$/i.test(cfg.appId)) throw new Error(`appId "${cfg.appId}" is not a valid bundle identifier`);
  const r = build(path.join(ROOT, cfg.webDir));
  for (const f of ['index.html', 'web/index.html', 'web/manifest.webmanifest', 'web/precache.js']) if (!fs.existsSync(path.join(r.out, f))) throw new Error(`build is missing ${f}`);
  const bad = checkBundle(r.out).filter(x => !x.pass);
  if (bad.length) throw new Error(`the build would not start inside Capacitor:\n- ${bad.slice(0, 8).map(x => x.name).join('\n- ')}`);
  return { ...r, appId: cfg.appId };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { const r = prepare(); console.log(`ready: ${r.files} files, version ${r.version}, bundle id ${r.appId}. Next: npx cap sync ios`); }
  catch (e) { console.error('native:prepare failed:', e.message); process.exit(1); }
}
