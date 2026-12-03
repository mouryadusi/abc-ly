// Positional letter shapes for Arabic-script letters. Nothing is drawn by hand or stored: the shapes come from
// the font, asked for with zero-width joiners (U+200D), so they are always the font's own initial/medial/final forms.
// Which letters connect to the NEXT letter is a fact about the script, listed below. Letters that do not connect
// forward have only an alone and an end form.
const ZWJ = '‍';
// Arabic letters that join to the letter before them only.
export const NO_FORWARD_JOIN = new Set([...'اأإآءدذرزوؤة']);
const ARABIC = /^\p{Script=Arabic}$/u;
export function positionalForms(ch) {
  if (![...ch].length || [...ch].length !== 1 || !ARABIC.test(ch)) return null;
  const forward = !NO_FORWARD_JOIN.has(ch) && ch !== 'ء';
  return { isolated: ch, initial: forward ? ch + ZWJ : null, medial: forward ? ZWJ + ch + ZWJ : null, final: ch === 'ء' ? null : ZWJ + ch, forward };
}
