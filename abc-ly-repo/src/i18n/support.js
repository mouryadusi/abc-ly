// The honest support ladder for a language. It is DERIVED from records, never typed in, and a level needs everything below it:
//   planned            in the catalog only
//   infrastructure     a scaffolded draft (npm run lang:new) or a content module with no letters or words yet exists
//   content-drafted    letters and a word list exist; nothing has been checked by a person
//   native-reviewed    a named native speaker reviewed the content (name and date on file)
//   educator-approved  a named educator approved letters, words and handwriting stroke data (all letters)
//   fully-supported    also: interface strings native-reviewed AND licensed native-speaker audio for names, sounds and words
// Nothing here is promoted automatically: a flag without a reviewer name and an ISO date does not count.
export const LEVELS = ['planned', 'infrastructure', 'content-drafted', 'native-reviewed', 'educator-approved', 'fully-supported'];
const dated = r => !!r && typeof r.reviewer === 'string' && r.reviewer.trim().length > 1 && /^\d{4}-\d{2}-\d{2}$/.test(r.date ?? '');
// evidence: { content: object|null, words: object|null, strokes: {approved,total}, interfaceReview: {reviewer,date}|null, audio: {name,sound,word} of {verified,license}|null }
export function supportLevel(ev) {
  const c = ev?.content;
  if (!c || typeof c !== 'object') return ev?.draft ? 'infrastructure' : 'planned';
  const letters = (c.groups ?? []).flatMap(g => g.characters ?? []).length, words = ev.words ? Object.keys(ev.words.words ?? {}).length : 0;
  if (!letters || !words) return 'infrastructure';
  if (!dated(c.nativeReview)) return 'content-drafted';
  const st = ev.strokes ?? { approved: 0, total: letters };
  const educator = c.educatorReviewed === true && dated(c.educatorReview) && ev.words.status === 'educator-reviewed' && dated({ reviewer: ev.words.reviewer, date: ev.words.reviewedOn }) && st.total > 0 && st.approved === st.total;
  if (!educator) return 'native-reviewed';
  const a = ev.audio, audioOk = !!a && ['name', 'sound', 'word'].every(k => a[k]?.verified === true && typeof a[k]?.license === 'string' && a[k].license.length > 2);
  return dated(ev.interfaceReview) && audioOk ? 'fully-supported' : 'educator-approved';
}
export const levelRank = l => LEVELS.indexOf(l);
