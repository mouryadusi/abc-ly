// Educator content pipeline for new languages.
//   npm run lang:new -- <bcp47-tag>   create content/drafts/<tag>/inventory.json (empty, unapproved) and a stroke file shell
//   npm run lang:status               pipeline status of every language in the catalog (interface -> inventory -> strokes)
//   npm run lang:status -- --check    also validate every draft inventory; exit 1 on errors
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { newInventory, validateInventory, approvalErrors } from '../src/content/inventory.js';
import { LANGUAGES } from '../src/i18n/catalog.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = tag => path.join(ROOT, 'content/drafts', tag);
export function scaffold(tag, root = ROOT) {
  const d = path.join(root, 'content/drafts', tag);
  if (fs.existsSync(path.join(d, 'inventory.json'))) throw new Error(`${tag} already has a draft; edit it instead`);
  if (fs.existsSync(path.join(root, 'content', `${tag}.json`))) throw new Error(`${tag} already has lesson content`);
  fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, 'inventory.json'), JSON.stringify(newInventory(tag), null, 1) + '\n');
  fs.writeFileSync(path.join(d, 'strokes.json'), JSON.stringify({ language: tag, strokeSets: [], policy: 'Empty on purpose. Stroke data is added through the two-person authoring tool (docs/STROKE_DATA_POLICY.md) after the inventory is approved.' }, null, 1) + '\n');
  return d;
}
export function status(root = ROOT) {
  return LANGUAGES.map(l => {
    const live = fs.existsSync(path.join(root, 'content', `${l.tag}.json`)), f = path.join(root, 'content/drafts', l.tag, 'inventory.json');
    let stage = live ? 'lessons (unverified)' : 'not started', problems = [];
    if (!live && fs.existsSync(f)) {
      const inv = JSON.parse(fs.readFileSync(f, 'utf8')); problems = validateInventory(inv);
      const n = inv.groups.flatMap(g => g.characters).length;
      stage = approvalErrors(inv).length === 0 ? 'inventory approved' : n ? 'inventory in progress' : 'draft created';
    }
    return { tag: l.tag, english: l.english, stage, problems };
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cmd, tag] = [process.argv[1].endsWith('lang-new.mjs') && process.argv[2] === '--status' ? 'status' : 'new', process.argv[2]];
  try {
    if (process.argv.includes('--status') || process.argv[2] === undefined) {
      const s = status(), n = {}; for (const r of s) n[r.stage] = (n[r.stage] ?? 0) + 1; console.log(n);
      const bad = s.filter(r => r.problems.length); for (const r of bad) console.log(`${r.tag}: ${r.problems.join('; ')}`); process.exit(bad.length && process.argv.includes('--check') ? 1 : 0);
    } else console.log('created', path.relative(ROOT, scaffold(tag)), '- now an educator fills in inventory.json from a cited source (docs/CONTENT_AUTHORING.md)');
  } catch (e) { console.error(e.message); process.exit(1); }
}
