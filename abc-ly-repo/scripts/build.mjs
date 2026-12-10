// Builds the publishable web app into dist/: only the files the app needs, with a content-versioned
// offline list. There is no bundling or minifying, so what ships is what was tested.
//   npm run build            -> dist/
//   npm run build -- <dir>   -> another folder (must be empty or an earlier build)
import fs from 'node:fs'; import crypto from 'node:crypto'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { ROOT, listFiles, version, render } from './precache.mjs';
import { validateStrokeFile } from '../src/content/strokefile.js';
import { validateLanguage } from '../src/content/validate.js';

const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
export function manifest(out, version) {
  const skip = new Set(['BUILD-MANIFEST.json', '.abcly-build']);
  const files = walk(out).map(f => path.relative(out, f).split(path.sep).join('/')).filter(f => !skip.has(f)).sort().map(f => {
    const b = fs.readFileSync(path.join(out, f)); return { path: f, bytes: b.length, sha256: crypto.createHash('sha256').update(b).digest('hex') };
  });
  return { app: 'abc-ly', version, fileCount: files.length, totalBytes: files.reduce((n, f) => n + f.bytes, 0), files };
}
// Every module reachable from `entry` through static imports (paths relative to the build folder).
export function moduleGraph(root, entry) {
  const seen = new Set(), walkMods = f => {
    if (seen.has(f) || !fs.existsSync(path.join(root, f))) return; seen.add(f);
    const src = fs.readFileSync(path.join(root, f), 'utf8');
    for (const m of src.matchAll(/(?:^|\n)\s*(?:import|export)\b[^'";]*?(?:from\s*)?['"](\.{1,2}\/[^'"]+\.js)['"]/g)) walkMods(path.posix.normalize(path.posix.join(path.posix.dirname(f), m[1])));
  };
  walkMods(entry); return [...seen];
}
// Data files app.js fetches at start; preloading lets them download beside the scripts instead of after them.
const contentUrls = () => ['en', 'te', 'hi', 'ar'].flatMap(c => [`../content/${c}.json`, `../content/words/${c}.json`, `../content/strokes/${c}.json`]);
export function build(out = path.join(ROOT, 'dist')) {
  out = path.resolve(out);
  const marker = path.join(out, '.abcly-build');
  if (fs.existsSync(out) && fs.readdirSync(out).length && !fs.existsSync(marker)) throw new Error(`${out} is not empty and is not an earlier build`);
  // Content gates: a release is never built from invalid lessons or unapproved stroke data.
  for (const code of ['en', 'te', 'hi', 'ar']) {
    const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'content', f), 'utf8'));
    const lang = read(`${code}.json`), errors = [...validateLanguage(lang), ...validateStrokeFile(lang, read(`strokes/${code}.json`))];
    if (errors.length) throw new Error(`content/${code}: ${errors.join('; ')}`);
  }
  fs.rmSync(out, { recursive: true, force: true });
  const files = listFiles(), v = version(files);
  const copy = rel => { const to = path.join(out, rel); fs.mkdirSync(path.dirname(to), { recursive: true }); if (rel.endsWith('.js') && /^(src|web)\//.test(rel) && !/^web\/(sw|boot-guard)\.js$/.test(rel)) fs.writeFileSync(to, fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/^[ \t]*\/\/[^\n]*\n/gm, '')); else if (rel.endsWith('.css')) fs.writeFileSync(to, fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/[ \t]*\n\s*/g, ' ')); else fs.copyFileSync(path.join(ROOT, rel), to); }; // CSS comments are not shipped (smaller offline bundle)
  for (const f of files) copy(path.posix.join('web', f));
  copy('web/sw.js');
  for (const f of fs.readdirSync(path.join(ROOT, 'web/fonts/licenses'))) copy(`web/fonts/licenses/${f}`);
  fs.writeFileSync(path.join(out, 'web/precache.js'), render(v, files));
  fs.writeFileSync(path.join(out, 'index.html'), '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=web/index.html"><title>ABC LY</title></head><body><a href="web/index.html">Open ABC LY</a></body></html>\n');
  fs.writeFileSync(path.join(out, '.nojekyll'), '');
  // Start-up speed: the app is plain ES modules, which a browser discovers one level at a time (each file's imports only
  // after the file arrives). Listing the whole import graph up front lets it fetch them all in parallel.
  const idx = path.join(out, 'web/index.html'), graph = moduleGraph(out, 'web/js/app.js');
  fs.writeFileSync(idx, fs.readFileSync(idx, 'utf8').replace('<script type="module" src="js/app.js"></script>', [...graph.map(f => `<link rel="modulepreload" href="${path.posix.relative('web', f)}">`), ...contentUrls().map(u => `<link rel="preload" href="${u}" as="fetch" crossorigin>`)].join('\n') + '\n<script type="module" src="js/app.js"></script>'));
  // A manifest of every shipped file with its hash. It holds no dates, paths or machine details, so the same
  // source always gives the same manifest; `npm run build:verify` and the release check rely on that.
  fs.writeFileSync(path.join(out, 'BUILD-MANIFEST.json'), JSON.stringify(manifest(out, v), null, 1) + '\n');
  fs.writeFileSync(marker, v + '\n');
  return { out, version: v, files: files.length, bytes: manifest(out, v).totalBytes };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { const r = build(process.argv[2]); console.log(`built ${r.files} files, version ${r.version}, into ${r.out}`); }
  catch (e) { console.error('build failed:', e.message); process.exit(1); }
}
