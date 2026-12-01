// Builds the publishable web app into dist/: only the files the app needs, with a content-versioned
// offline list. There is no bundling or minifying, so what ships is what was tested.
//   npm run build            -> dist/
//   npm run build -- <dir>   -> another folder (must be empty or an earlier build)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { ROOT, listFiles, version, render } from './precache.mjs';
import { validateStrokeFile } from '../src/content/strokefile.js';
import { validateLanguage } from '../src/content/validate.js';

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
  const copy = rel => { const to = path.join(out, rel); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(ROOT, rel), to); };
  for (const f of files) copy(path.posix.join('web', f));
  copy('web/sw.js');
  for (const f of fs.readdirSync(path.join(ROOT, 'web/fonts/licenses'))) copy(`web/fonts/licenses/${f}`);
  fs.writeFileSync(path.join(out, 'web/precache.js'), render(v, files));
  fs.writeFileSync(path.join(out, 'index.html'), '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=web/"><title>ABC LY</title></head><body><a href="web/">Open ABC LY</a></body></html>\n');
  fs.writeFileSync(path.join(out, '.nojekyll'), '');
  fs.writeFileSync(marker, v + '\n');
  return { out, version: v, files: files.length };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { const r = build(process.argv[2]); console.log(`built ${r.files} files, version ${r.version}, into ${r.out}`); }
  catch (e) { console.error('build failed:', e.message); process.exit(1); }
}
