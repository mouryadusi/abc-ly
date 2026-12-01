// Example words shown on the Discover screen. They are content for children, so each file records its review
// status; a file may only say "educator-reviewed" when it names the reviewer and date.
export function validateWords(lang, file) {
  const e = [];
  if (!file || file.language !== lang.code) return [`words file does not match "${lang.code}"`];
  if (!['draft', 'educator-reviewed'].includes(file.status)) e.push('status must be draft or educator-reviewed');
  if (file.status === 'educator-reviewed' && !(typeof file.reviewer === 'string' && file.reviewer.trim() && /^\d{4}-\d{2}-\d{2}$/.test(file.reviewedOn || ''))) e.push('reviewed words need a reviewer and date');
  if (file.status === 'draft' && (file.reviewer || file.reviewedOn)) e.push('a draft must not name a reviewer');
  const known = new Set(lang.groups.flatMap(g => g.characters));
  for (const [ch, w] of Object.entries(file.words ?? {})) {
    if (!known.has(ch)) e.push(`${ch}: not a ${lang.code} character`);
    if (typeof w?.word !== 'string' || !w.word.trim() || w.word !== w.word.normalize('NFC')) e.push(`${ch}: word missing or not NFC`);
    else if (!w.word.toLowerCase().startsWith(ch.toLowerCase())) e.push(`${ch}: "${w.word}" does not begin with the letter`);
    if (w?.pic !== undefined && (typeof w.pic !== 'string' || w.pic.length > 8)) e.push(`${ch}: picture must be a single emoji`);
  }
  return e;
}
