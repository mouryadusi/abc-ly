// Local crash diagnostics. When something throws, a short redacted note is kept on the device so a grown-up can look at it or
// copy it into a bug report. Nothing is sent anywhere. Children's names are replaced before anything is stored, entries are
// capped, and "erase everything" removes the log.
import { DIAG_KEY } from './store.js';
export const MAX_ENTRIES = 20, MAX_TEXT = 300;

export function redact(text, names = []) {
  let s = String(text ?? '');
  for (const n of names.filter(x => x && x.trim().length > 1)) s = s.replace(new RegExp(n.trim().normalize('NFC').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'giu'), '[name]');
  return s.replace(/https?:\/\/[^\s)]+/g, u => { try { return new URL(u).pathname; } catch { return '[url]'; } })   // keep the file path, drop host and query
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[email]').replace(/\s+/g, ' ').slice(0, MAX_TEXT);
}
export function read(st) { try { const v = JSON.parse(st.getItem(DIAG_KEY) || '[]'); return Array.isArray(v) ? v.filter(e => e && typeof e.msg === 'string').slice(-MAX_ENTRIES) : []; } catch { return []; } }
export function record(st, err, { where = '', names = [], now = Date.now() } = {}) {
  const e = err instanceof Error ? err : { message: String(err?.message ?? err), stack: '' };
  const entry = { t: new Date(now).toISOString().slice(0, 19) + 'Z', where: redact(where, names).slice(0, 40), msg: redact(e.message, names), stack: redact((e.stack || '').split('\n').slice(0, 4).join(' | '), names) };
  const list = read(st), last = list.at(-1);
  if (last && last.msg === entry.msg && last.where === entry.where) { last.n = (last.n || 1) + 1; last.t = entry.t; }   // a loop of the same error is one entry
  else list.push(entry);
  try { st.setItem(DIAG_KEY, JSON.stringify(list.slice(-MAX_ENTRIES))); return true; } catch { return false; }
}
export const clear = st => { try { st.removeItem(DIAG_KEY); } catch { /* ignore */ } };
export const asText = list => list.map(e => `${e.t} ${e.where ? '[' + e.where + '] ' : ''}${e.msg}${e.n > 1 ? ` (x${e.n})` : ''}${e.stack ? '\n  ' + e.stack : ''}`).join('\n');
