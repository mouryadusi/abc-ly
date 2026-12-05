// Local-first child profiles and progress (schema v2). Storage is injected so Node can test it.
// Nothing here talks to a network. Cloud sync will be a separate module with server-side checks.
import { grade, dueList, isDue, dayNumber } from '../learning/srs.js';
import { logPractice } from './activity.js';
export const KEY = 'abcly:v2', PREV_KEY = 'abcly:v2:prev', CORRUPT_KEY = 'abcly:v2:damaged', DIAG_KEY = 'abcly:diag', V1_KEY = 'abcly:v1', MAX_CHILDREN = 8, AGE_BANDS = ['3-4', '5-6', '7-8'];
export const BUDDIES = ['indigo', 'coral', 'leaf', 'sky', 'plum', 'sun']; // the child's colour for the Lipi mascot
export const newRec = () => ({ seen: 0, tp: 0, gp: 0, i: 0, rg: 0, tried: 0 });
export const isMastered = r => !!(r && r.tp && r.gp && r.i >= 2); // traced + guided + two memory writes
// Fields added after the first release are optional in saved data and filled in here, so older saves load unchanged.
const fresh = () => ({ v: 2, active: null, profiles: [], progress: {}, activity: {}, prefs: { theme: 'system', slow: false, sound: true, calm: false, words: true }, lock: null, legacy: null, last: null });
const uid = () => (globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2, 10) + Date.now().toString(36));
// How the last load went, so the app can tell a grown-up instead of silently starting empty:
//   'ok' | 'fresh' (nothing saved yet) | 'restored' (main copy was damaged, last good copy used)
//   'lost' (nothing readable; the damaged text is kept under CORRUPT_KEY) | 'newer' (saved by a newer app; left untouched)
export let loadStatus = 'fresh';
const parse = raw => { try { const s = JSON.parse(raw); return s && typeof s === 'object' && !Array.isArray(s) ? s : null; } catch { return null; } };
const usable = s => s && s.v === 2 && Array.isArray(s.profiles) && s.progress && typeof s.progress === 'object';
export function load(st) {
  const merge = s => { const f = fresh(); return { ...f, ...s, prefs: { ...f.prefs, ...s.prefs } }; };
  let raw = null, prev = null; try { raw = st.getItem(KEY); prev = st.getItem(PREV_KEY); } catch { /* unreadable storage: start fresh */ }
  if (raw) {
    const s = parse(raw);
    if (usable(s)) { loadStatus = 'ok'; return merge(s); }
    if (s && typeof s.v === 'number' && s.v > 2) { loadStatus = 'newer'; readOnly = true; return fresh(); }
    // Damaged. Keep the evidence, then try the previous good copy before giving up.
    try { st.setItem(CORRUPT_KEY, raw); } catch { /* best effort */ }
    const p = prev && parse(prev);
    if (usable(p)) { loadStatus = 'restored'; return merge(p); }
    loadStatus = 'lost'; return fresh();
  }
  loadStatus = 'fresh';
  const s = fresh();
  try { const v1 = JSON.parse(st.getItem(V1_KEY) || 'null'); if (v1 && typeof v1 === 'object') s.legacy = v1; } catch { /* ignore unreadable v1 */ }
  return s;
}
// A newer app's data is never overwritten by an older one.
let readOnly = false;
// The previous good copy is kept next to the main one, so one failed or interrupted write cannot lose everything.
export function save(st, s) {
  if (readOnly) return false;
  try {
    const before = st.getItem(KEY), prior = before ? parse(before) : null;
    // Another tab saved after this one loaded: writing now would silently undo its changes (a new PIN, a deleted child, minutes played).
    // Refuse; the app reloads the saved state and carries on from it.
    if (usable(prior) && (prior.rev ?? 0) > (s.rev ?? 0)) { conflict = true; return false; }
    s.rev = Math.max(s.rev ?? 0, prior?.rev ?? 0) + 1;
    const text = JSON.stringify(s);
    if (before && before !== text && usable(prior)) { try { st.setItem(PREV_KEY, before); } catch { /* the copy is best effort */ } }
    st.setItem(KEY, text); return true;
  } catch { return false; }
}
// True after a save was refused because another tab had saved newer data; reading it clears it.
let conflict = false;
export const takeConflict = () => { const c = conflict; conflict = false; return c; };
export const resetForTests = () => { readOnly = false; loadStatus = 'fresh'; conflict = false; };
export function cleanName(n) {
  const v = String(n ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
  if (!v) return { ok: false, error: 'Please type a first name or nickname.', code: 'err.name.empty' };
  if ([...v].length > 20) return { ok: false, error: 'Please use 20 characters or fewer.', code: 'err.name.long' };
  // Control, invisible and direction-changing characters (zero-width spaces, right-to-left overrides) could make two names look identical or reorder text.
  if (/[\u0000-\u001f<>\p{Cf}\p{Co}\p{Cs}]/u.test(v.replace(/[\u200c\u200d]/g, ''))) return { ok: false, error: 'Please avoid symbols such as < and >.', code: 'err.name.symbols' };
  return { ok: true, value: v };
}
export function createProfile(s, { name, age, language, buddy }, { id = uid(), now = Date.now() } = {}) {
  const n = cleanName(name); if (!n.ok) return n;
  if (!AGE_BANDS.includes(age)) return { ok: false, error: 'Please choose an age group.', code: 'err.age' };
  if (!language) return { ok: false, error: 'Please choose a language.', code: 'err.lang' };
  if (s.profiles.length >= MAX_CHILDREN) return { ok: false, error: `You can add up to ${MAX_CHILDREN} children.`, code: 'err.max', vars: { n: MAX_CHILDREN } };
  if (s.profiles.some(p => p.name.normalize('NFC').toLowerCase() === n.value.toLowerCase())) return { ok: false, error: 'That name is already used.', code: 'err.dupe' };
  const colour = BUDDIES.includes(buddy) ? buddy : BUDDIES[s.profiles.length % BUDDIES.length];
  const p = { id, name: n.value, age, language, buddy: colour, limit: 0, createdAt: now };
  s.profiles.push(p); s.active = p.id; s.progress[id] = {};
  if (s.legacy && s.profiles.length === 1) { s.progress[id] = s.legacy; s.legacy = null; } // keep progress saved by the first prototype
  return { ok: true, profile: p };
}
export function updateProfile(s, id, { name, age, buddy }) {
  const p = s.profiles.find(q => q.id === id); if (!p) return { ok: false };
  const n = cleanName(name); if (!n.ok) return n;
  if (!AGE_BANDS.includes(age)) return { ok: false, error: 'Please choose an age group.', code: 'err.age' };
  if (s.profiles.some(q => q.id !== id && q.name.normalize('NFC').toLowerCase() === n.value.toLowerCase())) return { ok: false, error: 'That name is already used.', code: 'err.dupe' };
  p.name = n.value; p.age = age; if (BUDDIES.includes(buddy)) p.buddy = buddy;
  return { ok: true, profile: p };
}
export function deleteProfile(s, id) {
  const n = s.profiles.length; s.profiles = s.profiles.filter(p => p.id !== id); delete s.progress[id]; delete s.activity?.[id];
  if (s.active === id) s.active = s.profiles[0]?.id ?? null;
  return s.profiles.length < n;
}
export const activeProfile = s => s.profiles.find(p => p.id === s.active) ?? null;
export function rec(s, pid, lang, ch) { const P = (s.progress[pid] ??= {}); const L = (P[lang] ??= {}); return (L[ch] ??= newRec()); }
export const markSeen = (s, pid, l, c) => { rec(s, pid, l, c).seen = 1; };
// A "review" is practising a letter that was already attempted before and had come due.
export function recordAttempt(s, pid, l, c, stage, pass, today = dayNumber()) {
  const r = rec(s, pid, l, c), review = r.tried > 0 && isDue(r, today); r.seen = 1; r.tried++; grade(r, pass, today);
  if (pass) { if (stage === 1) r.tp = 1; if (stage === 2) r.gp = 1; }
  logPractice(s, pid, today, { letter: `${l}:${c}`, passed: pass, review });
  return r;
}
export function recordMemory(s, pid, l, c, ok, today = dayNumber()) {
  const r = rec(s, pid, l, c), review = (r.tried > 0 || r.i > 0) && isDue(r, today); r.seen = 1; if (ok) r.i++; grade(r, ok, today);
  logPractice(s, pid, today, { letter: `${l}:${c}`, passed: ok, review });
  return r;
}
export function recordRecognition(s, pid, l, c, firstTry) { const r = rec(s, pid, l, c); if (firstTry) r.rg = (r.rg || 0) + 1; return r; }
// needs = last attempt missed (older saves without a box: not yet traced and guided)
export function summarize(s, pid, chars, lang, today) {
  const P = s.progress[pid]?.[lang] ?? {}, rs = chars.map(c => P[c] ?? {});
  return { total: chars.length, introduced: rs.filter(r => r.seen).length, recognised: rs.filter(r => r.rg >= 1).length,
    traced: rs.filter(r => r.tp).length, guided: rs.filter(r => r.gp).length, memory: rs.filter(r => r.i >= 1).length,
    mastered: rs.filter(isMastered).length, needs: chars.filter(c => P[c]?.tried && (P[c].b !== undefined ? P[c].b === 0 : !(P[c].tp && P[c].gp))), due: dueList(chars, P, today) };
}
export const exportProfile = (s, pid, now = Date.now()) => ({ app: 'ABC LY', exportVersion: 2, exportedAt: new Date(now).toISOString(),
  profile: s.profiles.find(p => p.id === pid) ?? null, progress: s.progress[pid] ?? {}, activity: s.activity?.[pid] ?? {} });
// The backup copy holds older data, including children who were later deleted, so deleting must clear it too.
export function forgetBackup(st) { for (const k of [PREV_KEY, CORRUPT_KEY]) { try { st.removeItem(k); } catch { /* ignore */ } } }
export function eraseEverything(st) { readOnly = false; loadStatus = 'fresh'; conflict = false; for (const k of [KEY, PREV_KEY, CORRUPT_KEY, DIAG_KEY, V1_KEY]) { try { st.removeItem(k); } catch { /* ignore */ } } return fresh(); }
