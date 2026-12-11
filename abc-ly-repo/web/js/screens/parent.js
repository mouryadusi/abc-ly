// Grown-ups area: progress and weekly practice, controls, family voice recordings, children, settings and
// a plain statement of what is and is not verified in this build.
import { langCtx, app, view, $, esc, ic, T, TP, page, store, persist, go, today, chars, fontOf, langName, langChips, applyUi, applyTheme, uiLang, activeProfile, stars3, avatar, CODES, DIR, UI_LANGS, NATIVE, rng } from '../core.js';
import { read as readDiag, clear as clearDiag, asText } from '../../../src/progress/diag.js';
import { forgetBackup, loadStatus, deleteProfile, updateProfile, summarize, exportProfile, eraseEverything, isMastered, AGE_BANDS, BUDDIES, MAX_CHILDREN } from '../../../src/progress/store.js';
import { importProfile, MAX_BYTES } from '../../../src/progress/backup.js';
import { week, weekTotals, readDay } from '../../../src/progress/activity.js';
import { LIMITS, EXTRA_MINUTES, timeUp, grantExtra, hasPin, setPin, clearPin, pinSupported } from '../../../src/controls/controls.js';
import { totalStars } from '../../../src/learning/rewards.js';
import { nextLetter, stars } from '../../../src/learning/journey.js';
import { earned } from '../../../src/learning/achievements.js';
import { saveClip, deleteClip, playClip, hasClip, clearClips, canRecord, record, MAX_CLIP_MS } from '../audio.js';
import { LANGUAGES, statusOf, matches, ordered, favourites, recents, toggleFavourite, noteRecent } from '../../../src/i18n/catalog.js';
import { badgeList } from './rewards.js';
import { dcSection, dcActions, dcWatch } from '../devicecheck.js';
import { openLetter } from './lesson.js';
import { lipi } from '../art/mascot.js';

const current = () => app.S.profiles.find(q => q.id === app.ui.pc) || activeProfile(app.S);
const uiChips = () => `<fieldset><legend>${T('parent.uiLang')}</legend><div class="chips">${UI_LANGS.map(c => `<label class="chip"><input type="radio" name="ui" value="${c}"${uiLang() === c ? ' checked' : ''}><span lang="${c}" dir="${DIR[c]}">${esc(NATIVE[c])}</span></label>`).join('')}</div></fieldset>`;
// Searchable directory of every planned language. Native names come first so nobody needs English to find theirs.
function langDir() {
  const ctx = langCtx(), q = app.ui.langQ || '', fav = new Set(favourites(app.S.prefs)), rec = new Set(recents(app.S.prefs));
  const rows = ordered(app.S.prefs, ctx).map(l => {
    const s = statusOf(l.tag, ctx), canUse = UI_LANGS.includes(l.tag), on = fav.has(l.tag), shown = matches(l.tag, q);
    return `<li class="lang-row" data-tag="${l.tag}"${shown ? '' : ' hidden'}><span class="lang-names"><span class="lang-native" id="ln-${l.tag}" lang="${l.tag}" dir="${l.dir}">${esc(l.native)}</span><span class="caption" lang="en" dir="ltr">${esc(l.english)} · ${l.tag}</span></span>
<span class="lang-tags"><span class="badge badge--${s.tier}">${T(s.tier === 'planned' ? 'lang.tier.planned' : 'lang.tier.preview')}</span>${on ? `<span class="badge">${T('lang.tag.fav')}</span>` : ''}${!on && rec.has(l.tag) ? `<span class="badge">${T('lang.tag.recent')}</span>` : ''}${uiLang() === l.tag ? `<span class="badge badge--now">${T('lang.current')}</span>` : ''}</span>
<span class="lang-acts"><button class="btn btn--parent btn--quiet btn--small" data-act="langfav" data-c="${l.tag}" aria-pressed="${on}" aria-label="${T(on ? 'lang.unfav' : 'lang.fav')}" aria-describedby="ln-${l.tag}">${ic('heart')}</button>${canUse && uiLang() !== l.tag ? `<button class="btn btn--parent btn--quiet btn--small" data-act="languse" data-c="${l.tag}">${T('lang.use')}</button>` : ''}</span></li>`;
  }).join('');
  const n = LANGUAGES.filter(l => matches(l.tag, q)).length;
  return `<fieldset class="langdir"><legend>${T('lang.title')}</legend><p class="caption">${T('lang.lede')}</p><p class="caption">${T('lang.note')}</p>
<input type="search" id="langq" class="langq" value="${esc(q)}" placeholder="${T('lang.search')}" aria-label="${T('lang.search')}" autocomplete="off" autocapitalize="off" spellcheck="false">
<p class="caption" id="langn" role="status" aria-live="polite">${n ? TP('lang.count', n) : T('lang.none')}</p><ul class="lang-list">${rows}</ul></fieldset>`;
}
function diagBlock() {
  const list = readDiag(store);
  return `<h3>${T('diag.title')}</h3><p class="caption">${T('diag.lede')}</p>${list.length ? `<pre class="diag" dir="ltr" tabindex="0">${esc(asText(list))}</pre><button class="btn btn--parent btn--quiet btn--small" data-act="diagclear">${T('diag.clear')}</button>` : `<p>${T('diag.none')}</p>`}`;
}
const radios = (name, values, cur, label) => `<div class="chips">${values.map(v => `<label class="chip"><input type="radio" name="${name}" value="${v}"${v === cur ? ' checked' : ''}><span>${label(v)}</span></label>`).join('')}</div>`;
const toggle = name => `<label class="switch"><input type="checkbox" role="switch" name="${name}"${app.S.prefs[name] ? ' checked' : ''}><span class="track" aria-hidden="true"></span><span><b>${T('ctl.' + name)}</b><small>${T('ctl.' + name + '.help')}</small></span></label>`;
const section = (id, icon, title, inner) => `<section class="card section panel" id="p-${id}" aria-labelledby="h-${id}"><h2 id="h-${id}">${ic(icon)}${title}</h2>${inner}</section>`;

function overview(cur) {
  const days = week(app.S, cur.id, today()), t = weekTotals(days), all = Object.values(app.S.progress[cur.id] ?? {}).flatMap(L => Object.values(L));
  const stat = (n, label) => `<li class="stat"><b><bdi>${n}</bdi></b><span>${label}</span></li>`;
  const fmt = new Intl.DateTimeFormat(uiLang(), { weekday: 'short', timeZone: 'UTC' });
  const name = d => fmt.format(new Date(d * 864e5)), max = Math.max(5, ...days.map(d => d.sec / 60));
  const summary = days.map(d => T('week.day', { day: name(d.day), min: Math.round(d.sec / 60), letters: d.letters.length })).join('. ');
  return `<ul class="stats">${stat(all.filter(isMastered).length, T('stat.mastered'))}${stat(totalStars(app.S.progress[cur.id]), T('stat.stars'))}${stat(t.letters, T('stat.weekLetters'))}${stat(t.minutes, T('stat.weekMinutes'))}</ul>
${section('week', 'chart', T('week.title'), `<div class="chart" role="img" aria-label="${esc(T('week.title') + '. ' + summary)}">${days.map(d => { const min = Math.round(d.sec / 60); return `<div class="col${d.day === today() ? ' now' : ''}"><bdi class="v">${d.letters.length || ''}</bdi><span class="track"><i style="height:${d.sec ? Math.max(6, Math.round(100 * d.sec / 60 / max)) : 0}%"></i></span><span class="d">${esc(name(d.day))}</span><bdi class="m">${min}</bdi></div>`; }).join('')}</div>
<p class="caption">${T('week.legend')} ${T('week.summary', { days: t.activeDays, tries: t.tries, passes: t.passes, games: t.games })}</p>`)}`;
}
function progress(cur) {
  const code = app.ui.pl && app.LANGS[app.ui.pl] ? app.ui.pl : cur.language; app.ui.pl = code;
  const l = app.LANGS[code], cs = chars(code), sm = summarize(app.S, cur.id, cs, code, today()), P = app.S.progress[cur.id]?.[code] ?? {};
  const row = (t, n) => `<div class="meter"><span>${t}</span><div class="bar" role="img" aria-label="${esc(T('a11y.meter', { t, n, total: sm.total }))}"><i style="width:${Math.round(100 * n / sm.total)}%"></i></div><span><bdi>${n}/${sm.total}</bdi></span></div>`;
  const letters = list => `<span class="letter-list" dir="${l.direction}">${list.slice(0, 12).map(c => `<button class="letter-btn" data-act="practise" data-c="${esc(c)}" lang="${code}" style="font-family:${fontOf(l)}" aria-label="${esc(T('a11y.practise', { c }))}">${esc(c)}</button>`).join('')}</span>`;
  const next = nextLetter(cs, P, cur.age);
  const tip = sm.due.length ? T('tip.due', { n: sm.due.length, name: cur.name }) : sm.needs.length ? T('tip.needs', { name: cur.name }) : next ? T('tip.next', { name: cur.name, c: next }) : T('tip.done', { name: cur.name });
  return `<section class="card section panel" id="p-progress" aria-labelledby="pr"><h2 id="pr">${esc(T('parent.progressIn', { name: cur.name, lang: langName(code) }))}</h2>${langChips('pl', code)}
<p class="tip">${ic('bulb')}<span>${esc(tip)}</span></p>
${row(T('m.introduced'), sm.introduced)}${row(T('m.recognised'), sm.recognised)}${row(T('m.traced'), sm.traced)}${row(T('m.guided'), sm.guided)}${row(T('m.memory'), sm.memory)}${row(T('m.mastered'), sm.mastered)}
<p class="caption">${T('parent.masteryNote')}</p>
<div class="needs"><b>${T('parent.needs')}</b> ${sm.needs.length ? letters(sm.needs) : T('parent.needsNone')}</div><p>${T('parent.due', { n: sm.due.length })}</p>
<details class="about-lang"><summary>${T('parent.aboutLang')}</summary><p class="caption">${esc(T(`langnote.${code}`))}</p></details></section>`;
}
function controls(cur) {
  const day = today(), used = Math.round(readDay(app.S, cur.id, day).sec / 60);
  return section('controls', 'shield', T('ctl.title'), `<fieldset><legend>${esc(T('ctl.limit', { name: cur.name }))}</legend>${radios('limit', LIMITS, cur.limit ?? 0, v => v ? T('ctl.minutes', { n: v }) : T('ctl.noLimit'))}</fieldset>
<p class="caption">${T('ctl.used', { n: used })}</p>${timeUp(app.S, cur.id, day) ? `<div class="row"><button class="btn btn--parent" data-act="extra">${T('ctl.extra', { n: EXTRA_MINUTES })}</button></div>` : ''}
<div class="switches">${toggle('sound')}${toggle('calm')}${toggle('words')}</div>
<div class="pin"><h3>${T('ctl.pin')}</h3>${!pinSupported() ? `<p class="caption">${T('ctl.pinUnsupported')}</p>` : hasPin(app.S) ? `<p>${T('ctl.pinOn')}</p><div class="row"><button class="btn btn--parent btn--quiet" data-act="pinoff">${T('ctl.pinRemove')}</button></div>`
    : `<form id="pinForm" class="row pin-row" novalidate><div class="field"><label for="pin1">${T('ctl.pinNew')}</label><input id="pin1" type="password" inputmode="numeric" autocomplete="new-password" maxlength="6"></div><button class="btn btn--parent" type="submit">${T('ctl.pinSet')}</button></form>`}
<p class="error" id="pinErr" role="alert"></p><p class="caption">${T('ctl.pinHelp')}</p></div>`);
}
function voice() {
  const code = app.ui.vl && app.LANGS[app.ui.vl] ? app.ui.vl : app.ui.pl; app.ui.vl = code;
  const l = app.LANGS[code], cs = chars(code), sel = cs.includes(app.ui.vc) ? app.ui.vc : null, kind = ['name', 'sound', 'word'].includes(app.ui.vk) ? app.ui.vk : 'name', count = cs.filter(c => hasClip(code, c, kind)).length;
  const open = app.ui.voiceOpen;
  return section('voice', 'mic', T('voice.title'), `<p>${T('voice.body')}</p><p class="caption">${T('voice.count', { n: count, total: cs.length, lang: langName(code) })}</p>
${!canRecord() ? `<p class="notice">${T('voice.unsupported')}</p>` : !open ? `<div class="row"><button class="btn btn--parent" data-act="voiceopen">${ic('mic')}${T('voice.open')}</button></div>` : `${langChips('vl', code)}
<fieldset><legend>${T('voice.kind')}</legend><div class="chips">${['name', 'sound', 'word'].map(k => `<label class="chip"><input type="radio" name="vk" value="${k}"${k === kind ? ' checked' : ''}><span>${T('voice.kind.' + k)}</span></label>`).join('')}</div></fieldset>
<div class="voice-grid" dir="${l.direction}">${cs.map(c => `<button class="letter-btn" data-act="vpick" data-c="${esc(c)}" data-has="${hasClip(code, c, kind) ? 1 : 0}" aria-pressed="${c === sel}" lang="${code}" style="font-family:${fontOf(l)}" aria-label="${esc(T(hasClip(code, c, kind) ? 'a11y.recorded' : 'a11y.notRecorded', { c }))}">${esc(c)}</button>`).join('')}</div>
${sel ? `<div class="recorder"><span class="rec-glyph" lang="${code}" dir="${l.direction}" style="font-family:${fontOf(l)}">${esc(sel)}</span><div class="row">
<button class="btn btn--parent${app.ui.rec ? ' recording' : ' btn--accent'}" data-act="record">${ic('mic')}${T(app.ui.rec ? 'voice.stop' : hasClip(code, sel, kind) ? 'voice.again' : 'voice.record')}</button>
${hasClip(code, sel, kind) && !app.ui.rec ? `<button class="btn btn--parent btn--quiet" data-act="vplay">${ic('speaker')}${T('voice.play')}</button><button class="btn btn--parent btn--quiet" data-act="vdelete">${ic('trash')}${T('voice.delete')}</button>` : ''}</div></div>` : `<p class="caption">${T('voice.pick')}</p>`}
<p id="voiceFb" class="feedback" role="status" aria-live="polite">${app.ui.voiceMsg ? T(app.ui.voiceMsg, { n: MAX_CLIP_MS / 1000 }) : ''}</p>`}`);
}
function children(cur) {
  const conf = app.ui.confirm === 'del' ? `<div class="card danger stack" role="alertdialog" aria-label="${T('a11y.confirm')}"><p><b>${esc(T('parent.confirmDel', { name: cur.name }))}</b></p><div class="row"><button class="btn btn--parent" data-act="del" data-id="${esc(cur.id)}">${T('act.delete')}</button><button class="btn btn--parent btn--quiet" data-act="cancel">${T('act.keep')}</button></div></div>` : '';
  return section('children', 'people', T('parent.children'), `<div class="row">${app.S.profiles.length < MAX_CHILDREN ? `<button class="btn btn--parent" data-go="add">${ic('plus')}${T('welcome.add.title')}</button>` : ''}
<button class="btn btn--parent btn--quiet" data-act="export">${ic('download')}${esc(T('parent.download', { name: cur.name }))}</button>
<label class="btn btn--parent btn--quiet file">${ic('upload')}${T('parent.restore')}<input type="file" name="import" accept="application/json,.json" class="visually-hidden"></label></div>
<p id="importFb" class="feedback" role="status" aria-live="polite">${app.ui.importMsg ? esc(T(app.ui.importMsg.key, app.ui.importMsg.vars)) : ''}</p>
<details class="edit-child"${app.ui.editOpen ? ' open' : ''}><summary>${esc(T('parent.edit', { name: cur.name }))}</summary><form id="editForm" class="stack" novalidate>
<div class="field"><label for="ename"><b>${T('setup.name')}</b></label><input id="ename" type="text" maxlength="40" autocomplete="off" value="${esc(cur.name)}"></div>
<fieldset><legend>${T('setup.age')}</legend>${radios('eage', AGE_BANDS, cur.age, a => T('setup.years', { a: rng(a.replace('-', '–')) }))}</fieldset>
<fieldset><legend>${T('ob.buddy')}</legend><div class="chips buddies">${BUDDIES.map(b => `<label class="chip chip--buddy"><input type="radio" name="ebuddy" value="${b}"${cur.buddy === b ? ' checked' : ''}><span>${lipi('happy', { colour: b })}<i class="visually-hidden">${T('buddy.' + b)}</i></span></label>`).join('')}</div></fieldset>
<p class="error" id="editErr" role="alert"></p><div class="row"><button class="btn btn--parent" type="submit">${T('parent.saveChild')}</button></div></form></details>
<div class="row"><button class="btn btn--parent btn--quiet danger-link" data-act="askdel">${ic('trash')}${esc(T('parent.deleteChild', { name: cur.name }))}</button></div>${conf}
<p class="caption">${T('parent.localOnly')}</p>`);
}
function settings() {
  const conf = app.ui.confirm === 'erase' ? `<div class="card danger stack" role="alertdialog" aria-label="${T('a11y.confirm')}"><p><b>${T('parent.confirmErase')}</b></p><div class="row"><button class="btn btn--parent" data-act="erase-all">${T('act.eraseAll')}</button><button class="btn btn--parent btn--quiet" data-act="cancel">${T('act.keep')}</button></div></div>` : '';
  return section('settings', 'gear', T('parent.settings'), `${uiChips()}${langDir()}<fieldset><legend>${T('parent.appearance')}</legend>${radios('theme', ['system', 'light', 'dark'], app.S.prefs.theme, t => T('theme.' + t))}</fieldset>
<div class="row"><button class="btn btn--parent btn--quiet danger-link" data-act="askerase">${T('parent.erase')}</button></div>${conf}`);
}
function trust() {
  const strokes = CODES.map(c => `<li>${T('trust.strokes', { lang: langName(c), n: app.STROKES[c]?.size ?? 0, total: chars(c).length })}</li>`).join('');
  return section('trust', 'check', T('trust.title'), `<h3>${T('trust.privacy')}</h3><p>${T('setup.privacy')}</p><p>${T('trust.voiceStays')}</p>
<p>${T(app.persisted ? 'trust.storage.yes' : 'trust.storage.no')}</p>${diagBlock()}<h3>${T('trust.status')}</h3><ul class="status-list"><li>${T('parent.i18nDraft')}</li><li>${T('trust.words')}</li><li>${T('trust.coverage')}</li><li>${T('trust.accounts')}</li></ul><ul class="status-list">${strokes}</ul>`);
}

const onScreen = () => app.ui.gate && location.hash === '#parent';
export function vParent() {
  // Slow work (microphone prompt, file read, PIN hashing) may finish after the grown-up has left.
  if (!onScreen()) return;
  const cur = current(); app.ui.pc = cur.id;
  const jump = [['progress', 'parent.title'], ['controls', 'ctl.title'], ['voice', 'voice.title'], ['children', 'parent.children'], ['settings', 'parent.settings'], ['trust', 'trust.title'], ['device', 'dc.title']];
  const badges = earned(app.S.progress[cur.id], app.LANGS);
  // Re-rendering after a choice keeps the reader's place and keyboard focus.
  const keep = view.dataset.kind === 'parent', y = scrollY, a = document.activeElement;
  const focus = keep && a && view.contains(a) ? (a.name ? `[name="${a.name}"][value="${CSS.escape(a.value)}"]` : a.dataset.act ? `[data-act="${a.dataset.act}"]${a.dataset.c ? `[data-c="${CSS.escape(a.dataset.c)}"]` : ''}` : '') : '';
  const note = { restored: 'storage.restored', lost: 'storage.lost', newer: 'storage.newer' }[loadStatus];
  page(`${note ? `<div class="card notice" role="alert"><p>${T(note)}</p></div>` : ''}<div class="parent-head"><h1>${T('nav.parent')}</h1><div class="chips" role="group" aria-label="${T('a11y.child')}">${app.S.profiles.map(q => `<label class="chip chip--child"><input type="radio" name="pc" value="${q.id}"${q.id === cur.id ? ' checked' : ''}><span>${avatar(q)}${esc(q.name)}</span></label>`).join('')}</div></div>
<nav class="jump" aria-label="${T('a11y.sections')}">${jump.map(([id, k]) => `<button class="jump-btn" data-act="jump" data-to="p-${id}">${T(k)}</button>`).join('')}</nav>
${overview(cur)}${progress(cur)}
<section class="card section panel" aria-labelledby="bg"><h2 id="bg">${ic('star')}${T('parent.badgesEarned')}</h2>${badges.length ? badgeList(badges, true) : `<p class="caption">${T('parent.noBadges')}</p>`}</section>
<div class="split">${controls(cur)}${voice()}${children(cur)}${settings()}</div>${trust()}${dcSection(section)}`, { tab: 'parent', kind: 'parent' });
  if (keep) { scrollTo(0, y); if (focus) view.querySelector(focus)?.focus({ preventScroll: true }); }
}
function download(cur) {
  const blob = new Blob([JSON.stringify(exportProfile(app.S, cur.id), null, 2)], { type: 'application/json' }), el = document.createElement('a');
  el.href = URL.createObjectURL(blob); el.download = `abcly-${cur.name.replace(/[^\p{L}\p{N}]+/gu, '-')}.json`; document.body.append(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(el.href), 1000);
}
async function stopRecording() { const r = app.ui.rec; if (!r) return; r.stop(); await r.done; }

const rerender = () => vParent();
dcWatch(rerender);
export const actions = {
  dcrun: (b, e) => dcActions.dcrun(b, e, rerender), dctap: (b, e) => dcActions.dctap(b, e, rerender), dcreport: (b, e) => dcActions.dcreport(b, e, rerender),
  jump(b) { const el = view.querySelector('#' + b.dataset.to); el.scrollIntoView({ block: 'start' }); const h = el.querySelector('h2'); h.tabIndex = -1; h.focus({ preventScroll: true }); },
  practise(b) { app.ui.lang = app.ui.pl; const p = current(); app.S.active = p.id; app.ui.gate = false; openLetter(b.dataset.c, 1); },
  export: () => download(current()),
  askdel() { app.ui.confirm = 'del'; vParent(); },
  askerase() { app.ui.confirm = 'erase'; vParent(); },
  cancel() { app.ui.confirm = ''; vParent(); },
  del(b) { deleteProfile(app.S, b.dataset.id); app.ui.confirm = ''; app.ui.pc = null; app.ui.lang = app.ui.ch = null; app.S.last = null; persist(); forgetBackup(store); app.S.profiles.length ? vParent() : go('welcome'); },
  async 'erase-all'() {
    app.S = eraseEverything(store); applyTheme(); applyUi();
    Object.assign(app.ui, { confirm: '', pc: null, pl: null, vl: null, lang: null, ch: null, game: null, ob: null, gate: false });
    await clearClips(); go('welcome');
  },
  diagclear() { clearDiag(store); vParent(); },
  langfav(b) { toggleFavourite(app.S.prefs, b.dataset.c); persist(); vParent(); },
  languse(b) { if (!UI_LANGS.includes(b.dataset.c)) return; app.S.prefs.ui = b.dataset.c; noteRecent(app.S.prefs, b.dataset.c); applyUi(); persist(); app.route(); },
  extra() { grantExtra(app.S, current().id, today()); persist(); vParent(); },
  pinoff() { clearPin(app.S); persist(); vParent(); },
  voiceopen() { app.ui.voiceOpen = true; vParent(); },
  async vpick(b) { await stopRecording(); app.ui.vc = b.dataset.c; app.ui.voiceMsg = ''; vParent(); },
  async record() {
    if (app.ui.rec) return void app.ui.rec.stop();
    if (app.ui.recStarting) return;
    const code = app.ui.vl, ch = app.ui.vc, kind = app.ui.vk ?? 'name';
    let rec;
    app.ui.recStarting = true;
    try { rec = await record(); } catch { app.ui.voiceMsg = 'voice.denied'; return vParent(); } finally { app.ui.recStarting = false; }
    // The prompt can be answered late: only record if the same letter is still on screen.
    if (!onScreen() || app.ui.vl !== code || app.ui.vc !== ch || (app.ui.vk ?? 'name') !== kind) return rec.stop();
    app.ui.rec = rec; app.ui.voiceMsg = 'voice.listening'; vParent();
    const blob = await rec.done; app.ui.rec = null;
    // A recording is kept only if the grown-up is still on this screen.
    if (!onScreen()) return;
    try { if (!blob.size) throw new Error('empty'); await saveClip(code, ch, blob, kind); app.ui.voiceMsg = 'voice.saved'; } catch { app.ui.voiceMsg = 'voice.failed'; }
    vParent();
  },
  vplay: () => playClip(app.ui.vl, app.ui.vc, app.ui.vk ?? 'name').catch(() => { $('#voiceFb').textContent = T('audio.clipFailed'); }),
  async vdelete() { await deleteClip(app.ui.vl, app.ui.vc, app.ui.vk ?? 'name'); app.ui.voiceMsg = 'voice.deleted'; vParent(); },
};
export const inputs = {
  // Filtering only hides rows, so typing never re-renders the page or loses the keyboard.
  langq(el) {
    app.ui.langQ = el.value; let n = 0;
    for (const row of view.querySelectorAll('.lang-row')) { const m = matches(row.dataset.tag, el.value); row.hidden = !m; n += m; }
    $('#langn').textContent = n ? TP('lang.count', n) : T('lang.none');
  },
};
export const changes = {
  pc(t) { app.ui.pc = t.value; app.ui.pl = null; app.ui.confirm = ''; app.ui.importMsg = null; vParent(); },
  pl(t) { app.ui.pl = t.value; vParent(); },
  async vk(t) { await stopRecording(); app.ui.vk = t.value; app.ui.voiceMsg = ''; vParent(); },
  async vl(t) { await stopRecording(); app.ui.vl = t.value; app.ui.vc = null; app.ui.voiceMsg = ''; vParent(); },
  ui(t) { if (!UI_LANGS.includes(t.value)) return; app.S.prefs.ui = t.value; noteRecent(app.S.prefs, t.value); applyUi(); persist(); app.route(); },
  theme(t) { app.S.prefs.theme = t.value; applyTheme(); persist(); },
  limit(t) { current().limit = Number(t.value); persist(); vParent(); },
  sound(t) { app.S.prefs.sound = t.checked; persist(); },
  calm(t) { app.S.prefs.calm = t.checked; applyTheme(); persist(); },
  words(t) { app.S.prefs.words = t.checked; persist(); },
  async import(t) {
    const f = t.files?.[0]; if (!f) return;
    const known = Object.fromEntries(CODES.map(c => [c, chars(c)]));
    const r = f.size > MAX_BYTES ? { ok: false, code: 'err.import.file' } : importProfile(app.S, await f.text(), known);
    app.ui.importMsg = r.ok ? { key: 'parent.restored', vars: { name: r.profile.name } } : { key: r.code, vars: r.vars };
    if (r.ok) { app.ui.pc = r.profile.id; app.ui.pl = null; persist(); }
    vParent();
  },
};
export const submits = {
  async pinForm() {
    if (!await setPin(app.S, $('#pin1').value.trim())) { const e = $('#pinErr'); if (e) e.textContent = T('ctl.pinBad'); return; }
    persist(); vParent();
  },
  editForm() {
    const f = view.querySelector('#editForm'), pickd = n => f.querySelector(`[name="${n}"]:checked`)?.value;
    const r = updateProfile(app.S, current().id, { name: $('#ename').value, age: pickd('eage'), buddy: pickd('ebuddy') });
    app.ui.editOpen = true;
    if (!r.ok) { $('#editErr').textContent = T(r.code, r.vars || {}); return; }
    persist(); vParent();
  },
};
