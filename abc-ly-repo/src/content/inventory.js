// Character inventories for new languages: what a learner studies, decided by an educator and recorded with its
// source. A handwriting unit is NOT a Unicode code point. A conjunct like Telugu క్ష, a Devanagari ligature or an
// Arabic letter with a mark is one unit made of several code points, so each unit is checked as one user-perceived
// character and anything composed must say what it is made of. Nothing here invents content: a new inventory is
// empty and cannot be approved until a named author and a different named reviewer sign it against a source.
import { sha256Hex } from './sha256.js';
import { byTag, SCRIPT_PROPERTY } from '../i18n/catalog.js';

export const KINDS = ['vowel', 'consonant', 'vowel-sign', 'conjunct', 'letter', 'digit', 'syllable', 'character', 'mark'];
const seg = new Intl.Segmenter('und', { granularity: 'grapheme' });
export const units = s => [...seg.segment(s)].length;
export const hash = inv => sha256Hex(JSON.stringify(inv.groups ?? []));

export function newInventory(tag) {
  const l = byTag.get(tag); if (!l) throw new Error(`${tag} is not in the language catalog`);
  return { schema: 1, tag, name: l.english, nativeName: l.native, script: l.script, direction: l.dir,
    version: 1, source: { title: '', publisher: '', url: '', year: null }, assignedReviewer: '', groups: [],
    review: { status: 'draft', author: '', reviewer: '', date: '', hash: '' }, history: [],
    policy: 'Empty on purpose. Characters are added by a qualified educator from the cited source. Nothing is invented or guessed.' };
}
export function validateInventory(inv) {
  const e = [], l = byTag.get(inv.tag);
  if (!l) return [`unknown language tag "${inv.tag}"`];
  if (inv.schema !== 1) e.push('unsupported schema');
  if (inv.script !== l.script) e.push(`script ${inv.script} does not match the catalog (${l.script})`);
  if (inv.direction !== l.dir) e.push(`direction ${inv.direction} does not match the catalog (${l.dir})`);
  const prop = SCRIPT_PROPERTY[l.script], re = prop && new RegExp(`\\p{scx=${prop}}`, 'u'), seen = new Set();
  for (const g of inv.groups ?? []) {
    if (!g.id || !g.title) e.push('every group needs an id and a title');
    for (const c of g.characters ?? []) {
      const at = `${g.id}:${c.ch}`;
      if (typeof c.ch !== 'string' || !c.ch) { e.push(`${g.id}: empty character`); continue; }
      if (c.ch !== c.ch.normalize('NFC')) e.push(`${at}: not NFC-normalised`);
      if (seen.has(c.ch)) e.push(`${at}: listed twice`); seen.add(c.ch);
      if (re && !re.test(c.ch)) e.push(`${at}: not written in ${l.script}`);
      if (!KINDS.includes(c.kind)) e.push(`${at}: kind must be one of ${KINDS.join(', ')}`);
      // Several code points can be one handwriting unit (conjuncts, syllables). Unicode's own grapheme rules differ between
      // scripts and versions, so the educator confirms it instead: list the parts, and mark the unit as a conjunct or syllable.
      const cps = [...c.ch].length;
      if (cps > 1) {
        if (!(Array.isArray(c.components) && c.components.length > 1 && c.components.join('') === c.ch)) e.push(`${at}: made of ${cps} code points; list them in "components" so the educator confirms it is one unit`);
        else if (!['conjunct', 'syllable'].includes(c.kind)) e.push(`${at}: a unit made of several code points must be a conjunct or syllable`);
      }
    }
  }
  return e;
}
// What stops an inventory from being called approved.
export function approvalErrors(inv) {
  const e = [], r = inv.review ?? {};
  if (r.status !== 'approved') return ['not approved'];
  if (!inv.groups?.some(g => g.characters?.length)) e.push('the inventory is empty');
  if (!inv.source?.title || !inv.source?.publisher) e.push('a source (title and publisher) is required');
  if (!r.author?.trim() || !r.reviewer?.trim()) e.push('an author and a reviewer are required');
  else if (r.author.trim().toLowerCase() === r.reviewer.trim().toLowerCase()) e.push('the reviewer must be a different person from the author');
  if (isAiName(r.author) || isAiName(r.reviewer)) e.push('an AI cannot author or approve an inventory');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r.date ?? '')) e.push('a review date is required');
  if (r.hash !== hash(inv)) e.push('the inventory changed after it was approved');
  return [...e, ...validateInventory(inv)];
}
export const isApprovedInventory = inv => approvalErrors(inv).length === 0;

// ---- workflow: draft -> in-review -> approved, with versions and an approval history ----
// Names that identify an AI system. Whole words only ("Aisha" and "Botha" are people), and checked on the author and the reviewer separately.
const AI = /\b(ai|a\.i\.|model|machine|claude|gpt[-\s\d.]*|llm|bot|chatbot|assistant|copilot|gemini)\b/i;
export const isAiName = n => AI.test(String(n ?? ''));
const clean = n => (n ?? '').trim().replace(/\s+/g, ' ');
const same = (a, b) => clean(a).toLowerCase() === clean(b).toLowerCase();
const push = (inv, action, by, on, note = '') => { (inv.history ??= []).push({ version: inv.version, action, by: clean(by), on, hash: hash(inv), note }); };
const today = () => new Date().toISOString().slice(0, 10);
// Call after ANY change to groups or source. A reviewed or approved inventory goes back to draft as a new version,
// so an approval always refers to exactly the content that was checked.
export function markEdited(inv, by = '', on = today()) {
  if (inv.review.status === 'draft') return inv;
  const was = inv.review.status; inv.version = (inv.version ?? 1) + 1;
  inv.review = { status: 'draft', author: inv.review.author, reviewer: '', date: '', hash: '' };
  push(inv, `edited after ${was}`, by || inv.review.author, on); return inv;
}
export function lessonErrors(inv) {
  const e = [];
  for (const g of inv.groups ?? []) if (!clean(g.objective)) e.push(`${g.id || 'group'}: a learning objective is required`);
  if (!inv.groups?.some(g => g.characters?.length)) e.push('the inventory is empty');
  if (!clean(inv.source?.title) || !clean(inv.source?.publisher)) e.push('a source (title and publisher) is required');
  return e;
}
export function submit(inv, by, on = today()) {
  const name = clean(by), e = [];
  if (inv.review.status === 'approved') e.push('already approved; edit it to start a new version');
  if (!name) e.push('your name is required'); else if (AI.test(name)) e.push('an AI cannot author or submit an inventory');
  e.push(...lessonErrors(inv), ...validateInventory(inv));
  if (e.length) return { ok: false, errors: e };
  inv.review = { status: 'in-review', author: name, reviewer: '', date: on, hash: hash(inv) }; push(inv, 'submitted for review', name, on);
  return { ok: true, errors: [] };
}
export function approve(inv, by, on = today()) {
  const name = clean(by), e = [];
  if (inv.review.status !== 'in-review') e.push('only an inventory that was submitted for review can be approved');
  if (!name) e.push('the reviewer name is required'); else if (AI.test(name)) e.push('an AI cannot approve an inventory');
  if (same(name, inv.review.author)) e.push('the reviewer must be a different person from the author');
  if (clean(inv.assignedReviewer) && !same(name, inv.assignedReviewer)) e.push(`this inventory is assigned to ${clean(inv.assignedReviewer)} for review`);
  if (inv.review.hash !== hash(inv)) e.push('the inventory changed after it was submitted');
  e.push(...validateInventory(inv));
  if (e.length) return { ok: false, errors: e };
  inv.review = { ...inv.review, status: 'approved', reviewer: name, date: on }; push(inv, 'approved', name, on); return { ok: true, errors: [] };
}
export function requestChanges(inv, by, note, on = today()) {
  const name = clean(by), e = [];
  if (inv.review.status !== 'in-review') e.push('nothing is waiting for review');
  if (!name) e.push('the reviewer name is required'); else if (AI.test(name)) e.push('an AI cannot review an inventory');
  if (!clean(note)) e.push('say what needs to change');
  if (e.length) return { ok: false, errors: e };
  const author = inv.review.author; inv.review = { status: 'draft', author, reviewer: '', date: '', hash: '' }; push(inv, 'changes requested', name, on, clean(note)); return { ok: true, errors: [] };
}
// ---- export / import with an integrity check ----
const canonical = inv => JSON.stringify({ ...inv, integrity: undefined });
export const integrityOf = inv => sha256Hex(canonical(inv));
export function exportInventory(inv) { return JSON.stringify({ ...inv, integrity: integrityOf(inv) }, null, 1) + '\n'; }
export function importInventory(text) {
  let inv; try { inv = JSON.parse(text); } catch { return { ok: false, errors: ['not valid JSON'] }; }
  if (!inv || typeof inv !== 'object' || Array.isArray(inv) || !Array.isArray(inv.groups) || !inv.review || typeof inv.tag !== 'string') return { ok: false, errors: ['not an ABC LY inventory file'] };
  const e = validateInventory(inv), warnings = [];
  if (!['draft', 'in-review', 'approved'].includes(inv.review.status)) e.push('unknown review status');
  if (!Number.isInteger(inv.version) || inv.version < 1) e.push('the version must be a whole number from 1');
  if (inv.history !== undefined && (!Array.isArray(inv.history) || inv.history.some(h => !h || !Number.isInteger(h.version)))) e.push('the history is malformed');
  if (inv.integrity && inv.integrity !== integrityOf(inv)) e.push('the file was changed after it was exported (integrity check failed)');
  if (!inv.integrity) warnings.push('no integrity value; the file cannot be checked for tampering');
  if (inv.review.status === 'approved' && approvalErrors(inv).length) e.push('the file claims to be approved but is not: ' + approvalErrors(inv).join('; '));
  if (inv.review.status === 'in-review' && inv.review.hash !== hash(inv)) e.push('the file claims to be in review but its content changed after submission');
  return { ok: e.length === 0, errors: e, warnings, inventory: inv };
}
