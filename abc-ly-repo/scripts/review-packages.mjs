// Builds the review packages that go to people: one for educators (letters, grouping, example words, stroke status) and one for
// native speakers (every interface string with context). The files are deterministic and carry NO approval: reviewer, role,
// date and decision fields are blank on purpose. Software cannot fill them in.
//   npm run review:packages            writes review-packages/ (git-ignored; regenerate when content changes)
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
import { STRINGS, DIR, NATIVE } from '../src/i18n/strings.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const sha = text => crypto.createHash('sha256').update(text).digest('hex');
const csv = rows => rows.map(r => r.map(c => { const s = String(c ?? ''); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\r\n') + '\r\n';
const cps = ch => [...ch].map(c => 'U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')).join(' ');
export const TAGS = ['en', 'te', 'hi', 'ar'];
const BLANK_FORM = lines => `\n## Approval form (to be completed by the reviewer, by hand)\n\n${lines.map(l => `- ${l}: ______________________________`).join('\n')}\n\nThis package was prepared by software. It contains no approval. A reviewer's decision counts only when recorded by that person under their own name; an AI system may not complete or sign it.\n`;

export function educatorPackage(tag) {
  const lang = readJson(`content/${tag}.json`), wordsText = fs.readFileSync(path.join(ROOT, `content/words/${tag}.json`), 'utf8'), words = JSON.parse(wordsText).words ?? {};
  const strokes = readJson(`content/strokes/${tag}.json`), contentHash = sha(JSON.stringify(lang) + wordsText);
  const rows = [['group', 'character', 'code points', 'example word', 'picture', 'character correct (Y/N)', 'belongs in this group (Y/N)', 'example word suitable (Y/N)', 'corrections / notes']];
  for (const g of lang.groups) for (const c of g.characters) rows.push([g.title, c, cps(c), words[c]?.word ?? '', words[c]?.pic ?? '', '', '', '', '']);
  const total = rows.length - 1, drafted = (strokes.strokeSets ?? []).length;
  const md = `# Educator review package: ${lang.name} (${lang.nativeName}) — content version ${lang.contentVersion}

**Status of this content: DRAFT. Not reviewed by any educator.** Words were written by an AI model; letter lists follow a general reference and are marked "needs educator review" in the app.

Content fingerprint (SHA-256 of the letter file and the example-word file): \`${contentHash}\`
If the app's content changes, the fingerprint changes and this review no longer applies.

## What to check (the CSV lists every one of the ${total} characters)
1. **Inventory**: is each character a real, standard letter or sign for teaching ${lang.name} to young children? Is anything missing or extra? Are composed units (conjuncts, ligatures) listed correctly and kept separate from basic letters?
2. **Grouping and order**: are the groups (${lang.groups.map(g => g.title).join('; ')}) and their order suitable for a first curriculum? Name your reference.
3. **Example words and pictures**: right letter, right word, culturally suitable, child-appropriate picture.
4. **Stroke order, starting points and directions**: ${drafted ? `${drafted} stroke set(s) exist in the file and are listed for review; none is approved.` : 'no stroke data exists for this language yet, so there is nothing to approve. Stroke data must come from a cited educational reference and be entered with the stroke tool (`/stroke-author.html`); it needs its own review by someone other than the author.'}
5. **Lesson objectives**: the four stages are Discover, Trace, Guided, From memory. Say whether the progression suits ages 3-4, 5-6 and 7-8.
6. **How the app marks coverage**: the app checks that drawing covers the letter shape. It does **not** recognise handwriting and does not judge stroke order unless approved stroke data exists. Please confirm the wording shown to children and parents is honest and clear.

## How to record the result
Fill in the CSV and the form below, and return both. A reviewer entered in the educator tool (\`/educator.html\`) must be a real person who is not the author; the tool rejects AI names and an author reviewing their own work.
${BLANK_FORM(['Reviewer full name', 'Role and qualification', 'Institution / school', 'Languages the reviewer teaches or reads', 'Reference(s) used (title, publisher, year)', 'Review date (YYYY-MM-DD)', 'Decision (approve / approve with changes / reject)', 'Changes required', 'Signature'])}`;
  return { md, csv: csv(rows), contentHash, total };
}

const AREA = k => k.split('.')[0];
export function nativePackage(tag) {
  const en = STRINGS.en, tr = STRINGS[tag], rows = [['key', 'screen / area', 'English source', `${NATIVE[tag]} draft (AI-written)`, 'placeholders', 'corrected text', 'verdict (OK / change / unclear)', 'notes']];
  const keys = Object.keys(en).sort();
  for (const k of keys) rows.push([k, AREA(k), en[k], tr[k] ?? '', [...(en[k].match(/\{\w+\}/g) ?? [])].join(' '), '', '', '']);
  const extra = Object.keys(tr).filter(k => !(k in en)).sort();      // plural forms or keys with no English entry of the same name
  for (const k of extra) rows.push([k, AREA(k), '', tr[k], [...(tr[k].match(/\{\w+\}/g) ?? [])].join(' '), '', '', '']);
  const rtl = DIR[tag] === 'rtl';
  const md = `# Native-speaker review package: ${NATIVE[tag]} (${tag})

**Status: DRAFT. Every ${NATIVE[tag]} string was written by an AI model and has not been read by a native speaker.** The app labels this language as a preview for that reason.

Rows: ${rows.length - 1} strings. Columns: key, screen/area (the first part of the key names the screen), English source, current draft, placeholders, then blank columns for you.

## What to check
1. **Meaning and tone**: natural, kind, suitable for parents and for children aged 3-8. Terms for letters, tracing, writing and "grown-up" are the ones used in schools in your region.
2. **Native script display**: text is spelled correctly in ${NATIVE[tag]} script, with correct combining marks and punctuation. Tell us if a letter shows as a box or looks wrong on your device.
3. **Placeholders**: words in braces such as {name} and {n} must stay unchanged in the corrected text; the grammar around them must still work.
4. **Plural forms**: keys ending .one, .other, .few, .many, .two, .zero are the plural forms for the number {n}. Check each form is right for the numbers ${tag === 'ar' ? 'it is used with (Arabic has six forms)' : 'it is used with'}.
${rtl ? '5. **Right-to-left**: open the app, switch to this language and check the layout mirrors correctly: back arrows, tabs, progress, numbers and mixed Latin text (for example "ABC LY", the PIN and sums). Note anything out of order.\n' : ''}${rtl ? '6' : '5'}. **Pronunciation**: the app speaks letters with the device voice, which may be missing or wrong for ${NATIVE[tag]}. Please say which letters sound wrong, and whether a family recording would be better.

## How to record the result
Fill in the CSV and the form below. Approval in the project is recorded in \`src/i18n/review.json\` only with your real name and the date, entered by a maintainer from your returned form. An AI may not complete it.
${BLANK_FORM(['Reviewer full name', 'Native language and region/dialect', 'Qualification or experience', 'Review date (YYYY-MM-DD)', 'Decision (approve / approve with changes / reject)', 'Strings changed (count)', 'Signature'])}`;
  return { md, csv: csv(rows), rows: rows.length - 1 };
}

export function writeAll(outDir = path.join(ROOT, 'review-packages')) {
  fs.rmSync(outDir, { recursive: true, force: true }); fs.mkdirSync(outDir, { recursive: true });
  const index = [];
  for (const tag of TAGS) {
    const e = educatorPackage(tag); fs.writeFileSync(path.join(outDir, `educator-${tag}.md`), e.md); fs.writeFileSync(path.join(outDir, `educator-${tag}-characters.csv`), e.csv); index.push(`educator-${tag}: ${e.total} characters`);
    if (tag !== 'en') { const n = nativePackage(tag); fs.writeFileSync(path.join(outDir, `native-speaker-${tag}.md`), n.md); fs.writeFileSync(path.join(outDir, `native-speaker-${tag}-strings.csv`), n.csv); index.push(`native-speaker-${tag}: ${n.rows} strings`); }
  }
  fs.writeFileSync(path.join(outDir, 'README.md'), `# ABC LY review packages\n\nGenerated by \`npm run review:packages\`. Nothing here is approved. Send the educator files to teachers who read the language and the native-speaker files to native speakers; ask for the CSV and the filled form back.\n\n${index.map(i => `- ${i}`).join('\n')}\n\nEnglish interface text is the source, so it has a letter inventory review (educator-en) but no native-speaker file.\n`);
  return index;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(writeAll().join('\n'));
