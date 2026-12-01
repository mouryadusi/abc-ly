// Local-first child profiles and progress (schema v2). Storage is injected so Node can test it.
// Nothing here talks to a network. Cloud sync will be a separate module with server-side checks.
import { grade, dueList, isDue, dayNumber } from '../learning/srs.js';
import { logPractice } from './activity.js';
export const KEY = 'abcly:v2', V1_KEY = 'abcly:v1', MAX_CHILDREN = 8, AGE_BANDS = ['3-4', '5-6', '7-8'];
export const BUDDIES = ['indigo', 'coral', 'leaf', 'sky', 'plum', 'sun']; // the child's colour for the Lipi mascot
export const newRec = () => ({ seen: 0, tp: 0, gp: 0, i: 0, rg: 0, tried: 0 });
export const isMastered = r => !!(r && r.tp && r.gp && r.i >= 2); // traced + guided + two memory writes
// Fields added after the first release are optional in saved data and filled in here, so older saves load unchanged.
const fresh = () => ({ v: 2, active: null, profiles: [], progress: {}, activity: {}, prefs: { theme: 'system', slow: false, sound: true, calm: false, words: true }, lock: null, legacy: null, last: null });
const uid = () => (globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2, 10) + Date.now().toString(36));
export function load(st) {
  try { const raw = st.getItem(KEY); if (raw) { const s = JSON.parse(raw); if (s && s.v === 2 && Array.isArray(s.profiles)) { const f = fresh(); return { ...f, ...s, prefs: { ...f.prefs, ...s.prefs } }; } } } catch { /* fall through to fresh state */ }
  const s = fresh();
  try { const v1 = JSON.parse(st.getItem(V1_KEY) || 'null'); if (v1 && typeof v1 === 'object') s.legacy = v1; } catch { /* ignore unreadable v1 */ }
  return s;
}
export function save(st, s) { try { st.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }
export function cleanName(n) {
  const v = String(n ?? '').replace(/\s+/g, ' ').trim();
  if (!v) return { ok: false, error: 'Please type a first name or nickname.', code: 'err.name.empty' };
  if ([...v].length > 20) return { ok: false, error: 'Please use 20 characters or fewer.', code: 'err.name.long' };
  if (/[\u0000-\u001f<>]/.test(v)) return { ok: false, error: 'Please avoid symbols such as < and >.', code: 'err.name.symbols' };
  return { ok: true, value: v };
}
export function createProfile(s, { name, age, language, buddy }, { id = uid(), now = Date.now() } = {}) {
  const n = cleanName(name); if (!n.ok) return n;
  if (!AGE_BANDS.includes(age)) return { ok: false, error: 'Please choose an age group.', code: 'err.age' };
  if (!language) return { ok: false, error: 'Please choose a language.', code: 'err.lang' };
  if (s.profiles.length >= MAX_CHILDREN) return { ok: false, error: `You can add up to ${MAX_CHILDREN} children.`, code: 'err.max', vars: { n: MAX_CHILDREN } };
  if (s.profiles.some(p => p.name.toLowerCase() === n.value.toLowerCase())) return { ok: false, error: 'That name is already used.', code: 'err.dupe' };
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
  if (s.profiles.some(q => q.id !== id && q.name.toLowerCase() === n.value.toLowerCase())) return { ok: false, error: 'That name is already used.', code: 'err.dupe' };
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
export function eraseEverything(st) { for (const k of [KEY, V1_KEY]) { try { st.removeItem(k); } catch { /* ignore */ } } return fresh(); }
