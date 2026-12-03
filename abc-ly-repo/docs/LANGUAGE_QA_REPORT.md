# Language QA report (2026-12-02)

Scope: the global-language architecture. Tested in headless Chromium and Node on Linux. **No device, Safari or WKWebView testing; no native-speaker review of anything.**

## Verified
| Check | Evidence |
|---|---|
| Catalog completeness: every requested language present exactly once (107) | `test/languages.test.mjs` compares against the brief's list |
| Identifiers: unique, BCP 47 shape, valid for `Intl.getCanonicalLocales` | same |
| Direction follows script; the 8 right-to-left languages are exactly the Arabic-script and Hebrew ones | same |
| Native names are written in their declared script and are NFC | same (Unicode script extension check) |
| Search by native script, English name, tag; accent and case insensitive; no-match state | unit + browser tests |
| Favourites and recents: known tags only, deduped, capped, corrupt data cleaned, persisted across reload | unit + browser tests |
| Status honesty: only 4 languages are previews; none fully supported; 103 planned with no strings, words or fonts | unit tests, report test, dashboard text |
| Translation workflow: no skipping, no AI approval, no self-review, forged approvals and overlong strings rejected | unit tests |
| Switching app language keeps the child and progress | browser test |
| Directory in en/te/hi/ar at 360px: no overflow, rtl for Arabic, every control named | browser test |
| Coverage dashboard and language docs are generated from files and fail tests if stale | `test/language-report.test.mjs` |

## Not verified or not done
- Native-speaker review of any interface text, including the new directory strings (Telugu, Hindi, Arabic drafts written by an AI model).
- Font coverage and rendering for any script beyond the four bundled; text overflow with long translations beyond the directory; screen-reader labels per language; offline language availability beyond the four bundled languages (the existing offline test covers those).
- Native names in the catalog were written by a developer; a speaker of each language should confirm them.
- Pluralisation for languages with several plural forms.

## Full run
`npm test` 149 pass; browser suites 542 pass (12+23+16+83+16+304+53+15+4+16); `npm run db:test` and `strokes:check` unchanged from the previous report. The existing "no English left" translation test passed unchanged once the English names in the directory were marked `lang="en"`.
