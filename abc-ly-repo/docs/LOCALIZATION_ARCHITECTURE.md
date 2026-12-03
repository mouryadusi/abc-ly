# Localization architecture

## Two separate settings
- **App language** (`prefs.ui`, set under Grown-ups > Settings): the language of buttons and messages. Today `UI_LANGS = en, te, hi, ar` in `src/i18n/strings.js`.
- **Learning language** (per child, `profile.language`): which alphabet the child studies. Letters and words keep their own direction and font regardless of the app language, so Arabic letters stay right-to-left inside an English interface and the reverse.

Changing either never touches progress, which is stored by child and learning language.

## Pieces
| Piece | Where | Role |
|---|---|---|
| Catalog | `src/i18n/catalog.data.js`, `catalog.js` | Identity of every target language: BCP 47 tag, English and native name, ISO 15924 script, direction. Also search (accent- and case-insensitive, native or English), favourites, recents. |
| Status | `catalog.js` `statusOf` | Derived from existing files only. Tiers: `planned`, `learning-preview`. No "fully supported". |
| Interface strings | `strings.js`, `strings.app.js`, `strings.v1.js`, `strings.lang.js` | One key per message, every key required in every interface language (tests), placeholders must match, text must be in the language's script. Missing keys fall back to English, then to the key, so a gap never crashes. |
| Review state | `review.json`, `content/i18n/ledger.json`, `workflow.js` | Who reviewed what. See `TRANSLATION_WORKFLOW.md`. |
| Lesson content | `content/<tag>.json`, `content/words/`, `content/strokes/` | Script inventory, words, stroke data. Validated at build. |
| Fonts | `web/fonts`, `css/fonts.css` | Bundled OFL fonts for the four languages. |
| Directory UI | `web/js/screens/parent.js` `langDir` | Searchable list with status, favourites, recents. |
| Coverage report | `scripts/language-coverage.mjs` | Generates `web/coverage.html` and docs from the repository; tests fail if stale. |

## Direction and layout
CSS uses logical properties; `<html dir>` follows the app language; letters, names and inputs carry their own `lang` and `dir`.
Directory rows use `lang` and `dir` per language name, and mixed text uses `<bdi>`.

## Persisted data
`prefs.langFav` (max 20) and `prefs.langRecent` (max 5) hold BCP 47 tags only; unknown or corrupt values are dropped on read.
No language data leaves the device.

## Plurals
Messages that depend on a number are stored as `key.zero|one|two|few|many|other` and read with `TP(key, n)` (`tp()` in `strings.js`). The category
comes from `Intl.PluralRules` for the interface language, so Arabic uses six forms and English/Telugu/Hindi two. A form may leave out `{n}`
("one letter"). `test/i18n.test.mjs` requires every language to have exactly the categories its rules use. Never build a plural with `n === 1 ? ... : ...`.

## Fonts
`web/css/fonts.css` declares "ABC Display" and "ABC Text" once per script with a `unicode-range`. The browser fetches a font file only when
text in that script appears, so a child learning English never downloads the Telugu font. All files are in the offline bundle, so every
bundled language works offline. Adding a script means adding a subset font with its licence (`FONT_LICENSES.md`) and one `@font-face` line;
the build-size test will fail if the bundle grows past budget, which is the prompt to move large fonts (CJK) to on-demand download.

## Adding or loading languages
New languages are added as content (see `GLOBAL_LANGUAGE_SUPPORT.md`). Lesson files are fetched at start (4.5 KB in total). Moving to fetch-on-selection is a small change in `web/js/app.js` and becomes worthwhile when lesson files grow.
