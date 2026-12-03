// Language catalog helpers: lookup, search, favourites/recents, and support status. Status is never stored by
// hand; it is derived from what exists (interface strings, lesson content, approved stroke data), so a language can
// only look supported if the files behind it are there.
import { ROWS, GROUPS } from './catalog.data.js';

export { GROUPS };
export const LANGUAGES = ROWS.map(([tag, english, native, script, dir, group, note = '']) => Object.freeze({ tag, english, native, script, dir, group, note }));
export const byTag = new Map(LANGUAGES.map(l => [l.tag, l]));
export const RTL_SCRIPTS = new Set(['Arab', 'Hebr', 'Thaa', 'Syrc', 'Nkoo', 'Adlm']);
// Unicode script (extensions) each ISO 15924 code must be written in. Used to check native names.
export const SCRIPT_PROPERTY = { Latn: 'Latin', Cyrl: 'Cyrillic', Deva: 'Devanagari', Arab: 'Arabic', Beng: 'Bengali', Gujr: 'Gujarati', Guru: 'Gurmukhi', Orya: 'Oriya', Taml: 'Tamil', Telu: 'Telugu', Knda: 'Kannada', Mlym: 'Malayalam', Olck: 'Ol_Chiki', Mtei: 'Meetei_Mayek', Hebr: 'Hebrew', Grek: 'Greek', Geor: 'Georgian', Armn: 'Armenian', Hans: 'Han', Hant: 'Han', Jpan: 'Han', Kore: 'Hangul', Thai: 'Thai', Mymr: 'Myanmar', Khmr: 'Khmer', Laoo: 'Lao', Ethi: 'Ethiopic' };

// Support tiers. There is deliberately no "fully supported" tier: that needs native review of the interface,
// educator-approved handwriting and reviewed word lists, and nothing has any of those yet.
//   learning-preview: interface strings and letter lessons exist, but translations and handwriting are unreviewed drafts
//   planned:          in the catalog only; nothing is translated and nothing can be learned
export const TIERS = ['learning-preview', 'planned'];
export function statusOf(tag, ctx) {
  const learn = ctx.learning.has(tag), ui = ctx.ui.has(tag), s = ctx.strokes?.[tag] || { approved: 0, total: 0 };
  return {
    tag, tier: learn || ui ? 'learning-preview' : 'planned',
    interface: ui ? (ctx.review?.[tag]?.status === 'source' ? 'source' : ctx.review?.[tag]?.reviewer ? 'native-reviewed' : 'machine-draft') : 'not-translated',
    learning: learn ? 'available' : 'none', strokesApproved: s.approved, strokesTotal: s.total,
    fullySupported: false,
  };
}

const fold = s => s.normalize('NFKD').replace(/\p{M}+/gu, '').toLowerCase();
const haystack = new Map(LANGUAGES.map(l => [l.tag, fold(`${l.english} ${l.native} ${l.tag} ${l.note}`) + ' ' + l.native.toLowerCase()]));
export const matches = (tag, q) => { const n = fold(q.trim()); return !n || haystack.get(tag).includes(n) || haystack.get(tag).includes(q.trim().toLowerCase()); };
export const search = q => LANGUAGES.filter(l => matches(l.tag, q));

export const MAX_RECENT = 5, MAX_FAVOURITES = 20;
const clean = (list, max) => (Array.isArray(list) ? list.filter((t, i) => byTag.has(t) && list.indexOf(t) === i).slice(0, max) : []);
export const favourites = prefs => clean(prefs.langFav, MAX_FAVOURITES);
export const recents = prefs => clean(prefs.langRecent, MAX_RECENT);
export function noteRecent(prefs, tag) { if (byTag.has(tag)) prefs.langRecent = clean([tag, ...recents(prefs).filter(t => t !== tag)], MAX_RECENT); }
export function toggleFavourite(prefs, tag) {
  if (!byTag.has(tag)) return false;
  const f = favourites(prefs); prefs.langFav = f.includes(tag) ? f.filter(t => t !== tag) : clean([...f, tag], MAX_FAVOURITES);
  return prefs.langFav.includes(tag);
}
// Order for the directory: favourites, recents, languages that can be used today, then everything else by English name.
export function ordered(prefs, ctx) {
  const fav = favourites(prefs), rec = recents(prefs).filter(t => !fav.includes(t)), first = new Set([...fav, ...rec]);
  const avail = LANGUAGES.filter(l => !first.has(l.tag) && statusOf(l.tag, ctx).tier !== 'planned');
  const taken = new Set([...first, ...avail.map(l => l.tag)]);
  const rest = LANGUAGES.filter(l => !taken.has(l.tag)).sort((a, b) => a.english.localeCompare(b.english, 'en'));
  return [...[...fav, ...rec].map(t => byTag.get(t)), ...avail, ...rest];
}
