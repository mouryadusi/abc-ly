// Static check of a built web folder (dist/ or the iOS app's public/ folder): can the app's start-up actually find every file?
// It follows the entry page, its redirect, scripts, styles, fonts, images, every static import (including the names imported) and
// the content files, and applies the rule Capacitor's iOS file handler uses: a request whose path has NO file extension is answered
// with the root index.html instead of the file or folder asked for. So a redirect to "web/" never reaches web/index.html.
// File checks only: it does not run the app (test/capacitor-entry.e2e.cjs does that) and it is not a WKWebView.
//   node scripts/bundle-check.mjs [folder]        default dist/ ; exit code 1 on any failure
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const hasExt = p => path.posix.extname(p.split(/[?#]/)[0]) !== '';
const external = u => /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(u) && !/^[a-z]:\\/i.test(u);
const exportsOf = src => {
  const n = new Set(); let star = false;
  // `export const A = 1, B = [2, 3];` declares A and B: scan the declaration list at nesting depth 0
  for (const m of src.matchAll(/(?:^|\n)\s*export\s+(?:async\s+)?(function\*?|class)\s+([A-Za-z_$][\w$]*)/g)) n.add(m[2]);
  for (const m of src.matchAll(/(?:^|\n)\s*export\s+(?:const|let|var)\s+/g)) {
    let i = m.index + m[0].length, depth = 0, name = true, q = null, cur = '';
    for (; i < src.length; i++) {
      const c = src[i];
      if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; }
      if (c === '"' || c === "'" || c === '`') { q = c; continue; }
      if ('([{'.includes(c)) { depth++; continue; } if (')]}'.includes(c)) { depth--; continue; }
      if (depth === 0 && c === ';') break;
      if (depth === 0 && name) { if (/[\w$]/.test(c)) cur += c; else { if (cur) { n.add(cur); cur = ''; name = false; } if (c === '\n' && src[i + 1] === '\n') break; } }
      if (depth === 0 && c === ',') name = true;
    }
    if (cur) n.add(cur);
  }
  for (const m of src.matchAll(/(?:^|\n)\s*export\s*\{([^}]*)\}/g)) for (const part of m[1].split(',')) { const t = part.trim(); if (t) n.add(t.split(/\s+as\s+/).pop().trim()); }
  if (/(?:^|\n)\s*export\s*\*\s*from/.test(src)) star = true; if (/(?:^|\n)\s*export\s+default\b/.test(src)) n.add('default');
  return { names: n, star };
};
export function checkBundle(root) {
  const out = [], ok = (name, pass, detail = '') => out.push({ name, pass: !!pass, detail });
  const abs = rel => path.join(root, rel), has = rel => fs.existsSync(abs(rel)) && fs.statSync(abs(rel)).isFile();
  const text = rel => fs.readFileSync(abs(rel), 'utf8'), norm = (from, ref) => path.posix.normalize(path.posix.join(path.posix.dirname(from), ref.split(/[?#]/)[0]));
  // reference from page/file `from` to `ref`: must carry an extension (Capacitor rule) and exist
  const refOk = (from, ref, what) => {
    if (external(ref)) return;
    const target = ref.startsWith('/') ? ref.slice(1).split(/[?#]/)[0] : norm(from, ref);
    ok(`${what} ${ref} (from ${from}) has a file extension`, hasExt(ref), 'Capacitor would answer this path with the root index.html'); ok(`${what} ${target} exists`, has(target));
  };
  ok('root index.html exists', has('index.html')); if (!has('index.html')) return out;
  const rootHtml = text('index.html'); let entry = 'index.html';
  const refresh = rootHtml.match(/http-equiv=["']refresh["'][^>]*content=["']\s*\d+\s*;\s*url=([^"']+)["']/i)?.[1] ?? rootHtml.match(/location\.(?:replace|href\s*=)\(?\s*["']([^"']+)["']/)?.[1];
  if (refresh) {
    ok(`root index.html redirects to "${refresh}", which must be a file with an extension (a folder path loops back to index.html inside Capacitor)`, hasExt(refresh) && has(norm('index.html', refresh)), refresh);
    entry = norm('index.html', refresh);
  }
  if (!has(entry)) return out;
  const html = text(entry), seenCss = new Set(), mods = new Map();
  for (const m of html.matchAll(/<(?:script|link|img|source|audio|video)\b[^>]*?\b(?:src|href)=["']([^"']+)["']/gi)) refOk(entry, m[1], 'page reference');
  for (const m of html.matchAll(/<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["']/gi)) if (!external(m[1])) seenCss.add(norm(entry, m[1]));
  for (const css of seenCss) if (has(css)) for (const m of text(css).matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) if (!m[1].startsWith('data:')) refOk(css, m[1], 'style reference');
  // module graph, checking imported names
  const entryScripts = [...html.matchAll(/<script\b[^>]*type=["']module["'][^>]*src=["']([^"']+)["']/gi)].map(m => norm(entry, m[1]));
  ok('the page loads an application module', entryScripts.length > 0);
  const walk = f => {
    if (mods.has(f) || !has(f)) return; const src = text(f); mods.set(f, src);
    const specs = [
      ...[...src.matchAll(/(?:^|\n)\s*import\s+([^'";]*?)\s*from\s*['"]([^'"]+)['"]/g)].map(m => ({ spec: m[2], names: (m[1].match(/\{([^}]*)\}/)?.[1] ?? '').split(',').map(s => s.trim().split(/\s+as\s+/)[0].trim()).filter(Boolean) })),
      ...[...src.matchAll(/(?:^|\n)\s*import\s*['"]([^'"]+)['"]/g)].map(m => ({ spec: m[1], names: [] })),
      ...[...src.matchAll(/(?:^|\n)\s*export\s*(?:\*|\{[^}]*\})\s*from\s*['"]([^'"]+)['"]/g)].map(m => ({ spec: m[1], names: [] })),
    ];
    for (const { spec, names } of specs) {
      if (external(spec)) continue;
      if (!/^\.{0,2}\//.test(spec)) { ok(`bare import "${spec}" in ${f} cannot be resolved by a WebView`, false); continue; }
      const target = norm(f, spec); ok(`import ${spec} in ${f} has a file extension`, hasExt(spec)); ok(`import ${target} (from ${f}) exists`, has(target));
      if (has(target)) { walk(target); if (names.length) { const ex = exportsOf(mods.get(target) ?? text(target)); for (const n of names) ok(`${target} exports "${n}" (imported by ${f})`, ex.star || ex.names.has(n)); } }
    }
  };
  entryScripts.forEach(walk);
  // syntax: parse every module as an ES module
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'abcly-syn-'));
  for (const f of mods.keys()) { const t = path.join(tmp, 'm.mjs'); fs.copyFileSync(abs(f), t); const r = spawnSync(process.execPath, ['--check', t], { encoding: 'utf8' }); ok(`${f} parses as an ES module`, r.status === 0, r.stderr.split('\n').find(l => /Error/.test(l)) ?? ''); }
  fs.rmSync(tmp, { recursive: true, force: true });
  // data the start-up fetches (paths are relative to the page, as in app.js)
  const base = path.posix.dirname(entry);
  for (const c of ['en', 'te', 'hi', 'ar']) {
    const p = norm(entry, `../content/${c}.json`); ok(`${p} exists and is valid JSON`, has(p) && (() => { try { JSON.parse(text(p)); return true; } catch { return false; } })());
    for (const k of ['words', 'strokes']) { const q = norm(entry, `../content/${k}/${c}.json`); ok(`${q} exists (optional data; lessons still work without it)`, has(q)); }
  }
  void base; return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = path.resolve(process.argv[2] || path.join(ROOT, 'dist')); const r = checkBundle(dir), bad = r.filter(x => !x.pass);
  for (const x of bad) console.log(`FAIL ${x.name}${x.detail ? ' (' + x.detail + ')' : ''}`);
  console.log(`${dir}: ${r.length - bad.length} of ${r.length} checks passed${bad.length ? `, ${bad.length} FAILED` : ''}`); process.exit(bad.length ? 1 : 0);
}
