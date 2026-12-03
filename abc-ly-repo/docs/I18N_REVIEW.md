# Native-speaker review checklist (Telugu, Hindi, Arabic)
**Status today: all three are DRAFT.** Written by an AI model. No native speaker has reviewed them. `src/i18n/review.json` is the single place that may say otherwise, and only with a named reviewer and a date. A unit test fails if a language is marked reviewed without both, or if a draft names a reviewer. The app shows a draft notice in Settings in every language.

## How to review
Open the app with the language selected in "App language" and walk every screen (first-run welcome, home, each letter stage, games, grown-ups area), or read `src/i18n/strings.app.js` (about 170 strings per language). Mark each item below. Record the reviewer's name and date in `review.json` only when all items pass.

## Checklist (all three languages)
1. Wording is natural for a parent and a 4 to 7 year old child, not a literal translation.
2. Register is warm and polite, never scolding. A miss is "try again", not "wrong".
3. Letter and grammar terms are the ones taught in schools in that language (vowel, consonant, trace, stroke).
4. Numbers, plurals and gender agree (Arabic: 3 to 10 take the plural noun, 11 and above the singular; check "{n} children", "{a} years", "{moves} tries").
5. Placeholders such as {name}, {lang}, {n} read correctly in the sentence order of the language.
6. Punctuation and spacing are right for the script. No stray Latin text except "ABC LY".
7. Words that sound the same as the letter being taught do not cause confusion.
8. Nothing implies mastery, recognition or approval the app does not provide.

## Language-specific
- **Telugu:** check conjunct and vowel-sign spelling; check "గీయండి" (draw or trace) is the word schools use for tracing.
- **Hindi:** check "ट्रेस" versus a Hindi word for tracing; check nukta spelling (e.g. साफ़, ज़).
- **Arabic:** check diacritics are minimal and consistent; check right-to-left punctuation with the Latin brand name "ABC LY"; check the plural rules in item 4.

## Known untranslated content
None in the interface. Language notes and letter-group titles are now translated (`langnote.*`, `group.*` keys). Still English-only by design: the English wording of the source table, and the name "ABC LY".


## Added 2026-12-02
The language directory strings (`src/i18n/strings.lang.js`, keys `lang.*`) are also AI-written drafts in Telugu, Hindi and Arabic and need the same native review. Per-string review records go in `content/i18n/ledger.json` (see TRANSLATION_WORKFLOW.md).
