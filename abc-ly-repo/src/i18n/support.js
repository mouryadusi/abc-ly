// The honest support ladder for a language. It is DERIVED from records, never typed in, and a level needs everything below it:
//   planned               in the catalog only
//   interface-translated  every interface string exists in the language (a translation alone is NOT support)
//   content-available     letters and an example-word list exist (drafts; nobody has checked them)
//   audio-available       licensed, verified native-speaker recordings exist for letter names, sounds and words
//   native-reviewed       a named native speaker reviewed the content and the interface (name and date on file)
//   fully-verified        also a named educator approved the letters, words and handwriting stroke data (every letter)
// Nothing is promoted automatically: a flag without a reviewer name and an ISO date, or audio without a licence, does not count.
// A language whose content was reviewed but has no verified audio therefore stays at content-available; the review is still on file.
export const LEVELS = ['planned', 'interface-translated', 'content-available', 'audio-available', 'native-reviewed', 'fully-verified'];
const dated = r => !!r && typeof r.reviewer === 'string' && r.reviewer.trim().length > 1 && /^\d{4}-\d{2}-\d{2}$/.test(r.date ?? '');
// evidence: { ui: boolean (all interface strings present), content, words, strokes: {approved,total},
//             interfaceReview: {reviewer,date}|null, audio: {name,sound,word: {verified,license}}|null }
export function supportLevel(ev) {
  const c = ev?.content, letters = c && typeof c === 'object' ? (c.groups ?? []).flatMap(g => g.characters ?? []).length : 0;
  const words = ev?.words ? Object.keys(ev.words.words ?? {}).length : 0;
  if (!ev?.ui) return 'planned';
  if (!letters || !words) return 'interface-translated';
  const a = ev.audio;
  if (!(a && ['name', 'sound', 'word'].every(k => a[k]?.verified === true && typeof a[k]?.license === 'string' && a[k].license.length > 2))) return 'content-available';
  if (!(dated(c.nativeReview) && dated(ev.interfaceReview))) return 'audio-available';
  const st = ev.strokes ?? { approved: 0, total: letters };
  const educator = c.educatorReviewed === true && dated(c.educatorReview) && ev.words.status === 'educator-reviewed' && dated({ reviewer: ev.words.reviewer, date: ev.words.reviewedOn }) && st.total > 0 && st.approved === st.total;
  return educator ? 'fully-verified' : 'native-reviewed';
}
export const levelRank = l => LEVELS.indexOf(l);
