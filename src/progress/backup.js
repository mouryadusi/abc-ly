// Restoring a downloaded child file. The file is untrusted input: everything is rebuilt field by field
// from known keys and known letters, so a damaged or edited file cannot inject anything into saved data.
import { createProfile, newRec, BUDDIES, AGE_BANDS } from './store.js';
import { LIMITS } from '../controls/controls.js';
import { newDay, KEEP_DAYS } from './activity.js';
import { GAP } from '../learning/srs.js';

export const MAX_BYTES = 2_000_000;
const own = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const int = (v, max) => (Number.isFinite(v) && v > 0 ? Math.min(Math.floor(v), max) : 0);

export function parseBackup(text) {
  if (typeof text !== 'string' || text.length > MAX_BYTES) return null;
  try {
    const d = JSON.parse(text);
    return d && d.app === 'ABC LY' && (d.exportVersion === 1 || d.exportVersion === 2) && d.profile && typeof d.progress === 'object' ? d : null;
  } catch { return null; }
}
// `known` maps language code -> array of characters shipped in this build.
export function importProfile(s, text, known) {
  const d = parseBackup(text);
  if (!d) return { ok: false, code: 'err.import.file' };
  const p = d.profile;
  const language = own(known, p.language) ? p.language : Object.keys(known)[0];
  const age = AGE_BANDS.includes(p.age) ? p.age : '5-6';
  const made = createProfile(s, { name: p.name, age, language, buddy: BUDDIES.includes(p.buddy) ? p.buddy : undefined });
  if (!made.ok) return made;
  made.profile.limit = LIMITS.includes(p.limit) ? p.limit : 0;
  const id = made.profile.id, progress = (s.progress[id] = {});
  for (const [code, chars] of Object.entries(known)) {
    if (!own(d.progress, code)) continue;
    for (const ch of chars) {
      if (!own(d.progress[code], ch)) continue;
      const r = d.progress[code][ch], out = newRec();
      if (!r || typeof r !== 'object') continue;
      for (const k of ['seen', 'tp', 'gp']) out[k] = r[k] ? 1 : 0;
      for (const k of ['i', 'rg', 'tried']) out[k] = int(r[k], 1e6);
      if (Number.isInteger(r.b) && r.b >= 0 && r.b < GAP.length) out.b = r.b;
      if (Number.isInteger(r.due) && r.due >= 0 && r.due < 1e6) out.due = r.due;
      (progress[code] ??= {})[ch] = out;
    }
  }
  const days = Object.keys(d.activity ?? {}).filter(k => /^\d{1,6}$/.test(k)).sort((a, b) => b - a).slice(0, KEEP_DAYS);
  for (const k of days) {
    const a = d.activity[k], out = newDay();
    if (!a || typeof a !== 'object') continue;
    for (const f of ['sec', 'extra']) out[f] = int(a[f], 86_400);
    for (const f of ['tries', 'passes', 'reviews', 'games']) out[f] = int(a[f], 1e5);
    out.letters = Array.isArray(a.letters) ? a.letters.filter(x => typeof x === 'string' && x.length <= 12).slice(0, 200) : [];
    ((s.activity ??= {})[id] ??= {})[k] = out;
  }
  return { ok: true, profile: made.profile };
}
