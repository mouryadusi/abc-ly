# Script rendering guide

Changing the text is not enough to support a writing system. Check each of these per script before marking it ready.

| Script family | Languages (catalog) | What can go wrong | What the app does today |
|---|---|---|---|
| Arabic script (rtl) | Arabic, Persian, Urdu, Pashto, Sorani, Sindhi, Kashmiri | Letters change shape by position; diacritics stack; Urdu expects Nastaliq style; digits differ by language; mixed numbers and Latin text reorder | Arabic works with bundled Naskh font and rtl layout, browser-tested. Others: not implemented |
| Hebrew (rtl) | Hebrew | Niqqud marks, mixed-direction numbers | Not implemented |
| Indic scripts | Hindi, Marathi, Sanskrit, Nepali, Konkani, Bodo, Dogri, Maithili (Devanagari); Telugu, Tamil, Kannada, Malayalam, Bengali, Assamese, Gujarati, Punjabi (Gurmukhi), Odia, Santali (Ol Chiki), Meitei | Conjuncts, vowel signs and reordering; a code point is not a handwriting unit | Telugu and Hindi work with bundled fonts. Letters are stored as strings so combined characters stay together |
| Southeast Asian | Thai, Lao, Khmer, Burmese | No spaces between words, stacked marks, line breaking | Not implemented |
| Han, Kana, Hangul | Chinese, Japanese, Korean | Large inventories, regional glyph forms, font size (several MB per font) | Not implemented |
| Cyrillic, Greek, Armenian, Georgian, Ethiopic | various | Mostly font coverage; Ethiopic is a syllabary | Not implemented |
| Latin with diacritics | most European and African languages | Precomposed vs combining forms; case rules (Turkish dotted/dotless i) | English only; strings are NFC-checked in the catalog |

## Rules the code follows
- Text is stored and compared as Unicode NFC; the catalog test rejects non-NFC names.
- Direction is set per element (`lang` and `dir`), never inferred from the app language alone. Use `<bdi>` around mixed-direction fragments such as tags and numbers.
- Layout uses logical CSS properties; no `left`/`right` for content.
- Font stacks name a bundled font first, then system fallbacks, so a missing font degrades to readable text instead of boxes.
- Native names in the directory carry `lang` so the browser picks a suitable fallback font.

## Checks still to do (need devices and speakers)
Rendering of every catalog script on iPhone and iPad, Nastaliq for Urdu, text overflow in long translations, VoiceOver pronunciation per language.
