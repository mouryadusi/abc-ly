// Educator content tool: inventories and lesson objectives for any catalogued language, with versions,
// a second-person approval and an integrity-checked export. All rules live in src/content/inventory.js, shared with the tests.
import { LANGUAGES, byTag } from '../../../src/i18n/catalog.js';
import { KINDS, newInventory, validateInventory, lessonErrors, submit, approve, requestChanges, markEdited, exportInventory, importInventory } from '../../../src/content/inventory.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = () => new Date().toISOString().slice(0, 10);
const KEY = t => `abcly:educator:${t}`;
let inv = null;

const save = () => { try { localStorage.setItem(KEY(inv.tag), JSON.stringify(inv)); } catch { /* the download is the real copy */ } };
// Editing a field must not rebuild the form (that would drop the cursor or the next field's text); only structural changes do.
const touch = (structural = true) => { markEdited(inv, $('au').value); save(); structural ? render() : status(); };
const say = (err, ok = '') => { $('err').textContent = err; $('ok').textContent = ok; };
function open(next) {
  inv = next; $('lg').value = inv.tag; for (const [id, v] of [['st', inv.source.title], ['sp', inv.source.publisher], ['su', inv.source.url], ['sy', inv.source.year ?? ''], ['ar', inv.assignedReviewer ?? ''], ['au', inv.review.author ?? '']]) $(id).value = v;
  say(''); render();
}
function startFor(tag) { let saved = null; try { saved = JSON.parse(localStorage.getItem(KEY(tag)) || 'null'); } catch { /* ignore */ } return saved && saved.tag === tag && Array.isArray(saved.groups) ? saved : newInventory(tag); }

function render() {
  const l = byTag.get(inv.tag), locked = inv.review.status === 'in-review' || inv.review.status === 'approved';
  $('langnote').textContent = `${l.english} (${l.native}). Script ${l.script}, written ${l.dir === 'rtl' ? 'right to left' : 'left to right'}. ${l.note}`;
  $('groups').innerHTML = inv.groups.map((g, gi) => `<fieldset class="group" data-g="${gi}"><legend>Lesson ${gi + 1}</legend>
<div class="grid2"><div><label for="gt${gi}">Title</label><input id="gt${gi}" data-f="title" value="${esc(g.title)}" type="text"></div><div><label for="go${gi}">Learning objective</label><input id="go${gi}" data-f="objective" value="${esc(g.objective)}" type="text"></div></div>
<table class="chars"><thead><tr><th>Character</th><th>Kind</th><th>Parts (if several code points)</th><th>Page or reference</th><th></th></tr></thead><tbody>
${(g.characters ?? []).map((c, ci) => `<tr data-c="${ci}"><td><input aria-label="Character ${ci + 1}" data-f="ch" lang="${inv.tag}" dir="${l.dir}" value="${esc(c.ch)}" type="text" size="4"></td>
<td><select aria-label="Kind of character ${ci + 1}" data-f="kind">${KINDS.map(k => `<option${k === c.kind ? ' selected' : ''}>${k}</option>`).join('')}</select></td>
<td><input aria-label="Parts of character ${ci + 1}" data-f="components" lang="${inv.tag}" dir="${l.dir}" value="${esc((c.components ?? []).join(' '))}" type="text"></td>
<td><input aria-label="Reference for character ${ci + 1}" data-f="ref" value="${esc(c.ref ?? '')}" type="text"></td>
<td><button class="btn btn--parent btn--quiet" type="button" data-act="delchar" aria-label="Remove character ${ci + 1}">Remove</button></td></tr>`).join('')}</tbody></table>
<div class="row"><button class="btn btn--parent btn--quiet" type="button" data-act="addchar">Add a character</button><button class="btn btn--parent btn--quiet" type="button" data-act="delgroup">Remove this lesson</button></div></fieldset>`).join('') || '<p class="caption">No lessons yet.</p>';
  status();
}
function status() {
  const locked = inv.review.status === 'in-review' || inv.review.status === 'approved';
  const problems = [...lessonErrors(inv), ...validateInventory(inv)];
  $('problems').innerHTML = problems.length ? problems.map(p => `<li>${esc(p)}</li>`).join('') : '<li class="good">No problems found. This checks the rules only; it cannot check that the characters are right.</li>';
  $('facts').innerHTML = `<dt>Status</dt><dd id="f-status">${esc(inv.review.status)}</dd><dt>Version</dt><dd id="f-version">${esc(inv.version)}</dd><dt>Author</dt><dd>${esc(inv.review.author) || '-'}</dd><dt>Reviewer</dt><dd>${esc(inv.review.reviewer) || '-'}</dd>`;
  $('history').innerHTML = (inv.history ?? []).map(h => `<li>v${esc(h.version)}: ${esc(h.action)} by ${esc(h.by)} on ${esc(h.on)}${h.note ? ' (' + esc(h.note) + ')' : ''}</li>`).join('') || '<li class="caption">No history yet.</li>';
  for (const id of ['st', 'sp', 'su', 'sy', 'ar']) $(id).disabled = locked;
  $('addgroup').disabled = locked;
  $('groups').querySelectorAll('input,select,button').forEach(el => { el.disabled = locked; });
  for (const id of ['st', 'sp', 'su', 'sy', 'ar']) $(id).disabled = locked;
  $('edit').disabled = inv.review.status === 'draft'; $('submit').disabled = inv.review.status !== 'draft'; $('approve').disabled = $('changes').disabled = inv.review.status !== 'in-review';
}

function readSource() { inv.source = { title: $('st').value.trim(), publisher: $('sp').value.trim(), url: $('su').value.trim(), year: $('sy').value.trim() ? Number($('sy').value) || null : null }; inv.assignedReviewer = $('ar').value.trim(); }
$('lg').innerHTML = LANGUAGES.map(l => `<option value="${l.tag}" lang="${l.tag}">${esc(l.native)} · ${esc(l.english)} (${l.tag})</option>`).join('');
$('lg').addEventListener('change', () => { open(startFor($('lg').value)); });
$('new').addEventListener('click', () => { if (inv.groups.length && !confirm('Discard the current draft for this language and start empty?')) return; open(newInventory($('lg').value)); save(); });
for (const id of ['st', 'sp', 'su', 'sy', 'ar']) $(id).addEventListener('change', () => { readSource(); touch(false); });
$('addgroup').addEventListener('click', () => { inv.groups.push({ id: `g${inv.groups.length + 1}`, title: '', objective: '', characters: [] }); touch(); });
$('groups').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return; const gi = +b.closest('[data-g]').dataset.g, g = inv.groups[gi];
  if (b.dataset.act === 'addchar') g.characters.push({ ch: '', kind: 'letter' });
  else if (b.dataset.act === 'delchar') g.characters.splice(+b.closest('[data-c]').dataset.c, 1);
  else if (b.dataset.act === 'delgroup') inv.groups.splice(gi, 1);
  touch();
});
$('groups').addEventListener('change', e => {
  const f = e.target.dataset.f; if (!f) return; const gi = +e.target.closest('[data-g]').dataset.g, g = inv.groups[gi], row = e.target.closest('[data-c]');
  if (!row) g[f] = e.target.value.trim();
  else { const c = g.characters[+row.dataset.c], v = e.target.value.trim(); if (f === 'components') { const parts = v.split(/\s+/).filter(Boolean); if (parts.length) c.components = parts; else delete c.components; } else if (f === 'ref') { if (v) c.ref = v; else delete c.ref; } else c[f] = f === 'ch' ? v.normalize('NFC') : v; }
  touch(false);
});
$('submit').addEventListener('click', () => { readSource(); const r = submit(inv, $('au').value, today()); if (r.ok) save(); say(r.ok ? '' : r.errors.join('. ') + '.', r.ok ? 'Submitted. A different reviewer can now approve it, or ask for changes.' : ''); render(); });
$('approve').addEventListener('click', () => {
  if (!$('qual').checked) { say('Confirm that you checked every character and objective against the source.'); return; }
  const r = approve(inv, $('rv').value, today()); if (r.ok) save(); say(r.ok ? '' : r.errors.join('. ') + '.', r.ok ? 'Approved. Download the file to keep the approval.' : ''); render();
});
$('changes').addEventListener('click', () => { const r = requestChanges(inv, $('rv').value, $('note').value, today()); if (r.ok) save(); say(r.ok ? '' : r.errors.join('. ') + '.', r.ok ? 'Sent back to draft with your note.' : ''); render(); });
$('edit').addEventListener('click', () => { markEdited(inv, $('au').value, today()); save(); say('', `Version ${inv.version} started. It is a draft again and needs a new review.`); render(); });
$('dl').addEventListener('click', () => {
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([exportInventory(inv)], { type: 'application/json' }));
  a.href = url; a.download = `inventory-${inv.tag}-v${inv.version}.${inv.review.status}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); say('', 'File downloaded.');
});
function load(text) {
  const r = importInventory(text); $('loaderr').textContent = r.ok ? '' : r.errors.join('. ') + '.';
  // Opening a file replaces the saved draft for that language; say so first when the draft has content.
  if (r.ok) { let have = null; try { have = JSON.parse(localStorage.getItem('abcly:educator:' + r.inventory.tag) ?? 'null'); } catch { /* unreadable draft */ }
    if (have?.groups?.length && JSON.stringify(have) !== JSON.stringify(r.inventory) && !confirm(`This replaces your saved draft for ${r.inventory.tag} (version ${have.version ?? 1}) with the file. Continue?`)) { say('', 'Nothing was changed.'); return; } }
  if (r.ok) { open(r.inventory); say('', r.warnings.length ? r.warnings.join(' ') : 'File opened and its integrity check passed.'); save(); }
}
$('load').addEventListener('click', () => load($('paste').value));
$('file').addEventListener('change', async () => { const f = $('file').files[0]; if (f) { if (f.size > 2_000_000) { $('loaderr').textContent = 'That file is too large.'; return; } load(await f.text()); } });

open(startFor('ta'));
document.body.dataset.ready = '1';
