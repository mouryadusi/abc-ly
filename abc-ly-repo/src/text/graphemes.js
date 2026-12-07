// Letters as people see them, not as JavaScript counts them. A Telugu or Hindi syllable such as "ల్లు" is several code
// points but one thing to a child; an Arabic letter may carry marks. Everything that cuts, hides or compares letters uses this.
const VIRAMAS = new Set(['्', '్', '্', '੍', '્', '୍', '்', '್', '്']);
const hasSegmenter = typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function';
// Fallback for engines without Intl.Segmenter: a base character plus every following mark / joiner, and a virama
// glues the next consonant on (so a conjunct stays one unit). Good enough for the four shipped scripts; tests compare it with the native one.
function fallback(text) {
  const out = [];
  for (const ch of text) {
    const last = out[out.length - 1];
    const mark = /^[\p{M}‌‍]$/u.test(ch);
    if (last && (mark || VIRAMAS.has([...last].pop()))) out[out.length - 1] = last + ch; else out.push(ch);
  }
  return out;
}
export function graphemes(text, lang = 'und', { native = true } = {}) {
  const s = String(text ?? '').normalize('NFC');
  if (hasSegmenter && native) { try { return [...new Intl.Segmenter(lang, { granularity: 'grapheme' }).segment(s)].map(x => x.segment); } catch { /* unknown tag: use the fallback */ } }
  return fallback(s);
}
export const graphemeCount = (t, l) => graphemes(t, l).length;
// Arabic joining: these letters join to the letter BEFORE them but never to the one after, so a word's next letter starts afresh.
const RIGHT_JOINING = new Set([...'اأإآدذرزوؤةى']);
export const joinsForward = ch => !RIGHT_JOINING.has([...ch][0]) && /[؀-ۿ]/.test(ch);
// When a letter is hidden inside a cursive word, the letters after it must still be drawn in the joined shape they would have in the
// real word. U+200D (zero width joiner) asks the font for that shape. Non-cursive text is returned unchanged.
export const joinedRemainder = (hidden, rest) => (joinsForward(hidden) && rest ? '‍' + rest : rest);
