# Changelog

Dates are 2026. Version in package.json is 0.3.0; web build id comes from the content hash (see release/RELEASE-MANIFEST.json). Nothing below has been tested on a real device.

## 11 Dec (branch dev-device-check, merged into dev-abcly-redesign) — Device check
- New **Device check** in the grown-ups area (`web/js/devicecheck.js`, logic in `src/device/devicecheck.js`, guide in `docs/DEVICE_CHECK.md`): runs inside the real web view on an iPhone/iPad and reports touch support, scroll-blocking CSS, the document scroller, viewport-fit/safe-area insets, native vs browser, durable storage, voices, root text size and Reduce Motion, plus three live gestures (inner swipe, page swipe, three taps). Nothing is stored or sent; report lines are English, for support. This is how scrolling and touch get verified on a real device; it has not been run on one yet.
- Tests: `test/devicecheck.test.mjs` (4 unit, fault injection) and `test/devicecheck.e2e.cjs` (12 checks, real touch swipes via Chromium CDP; says nothing about WKWebView).
- New dc.* strings in en/te/hi/ar are unreviewed drafts. No existing test changed.

## 10 Dec (branch dev-abcly-redesign) — icon checks, auto-advance, mode routing tests
- iOS icon (the "invisible logo" report): the repository's icon is valid (1024x1024, no alpha, not blank) and the cause is not reproduced here. `scripts/ios-check.mjs` now fails separately on a missing/invalid `Contents.json`, a listed file that is missing, a non-1024 or alpha icon, a blank/truncated icon, and a project that does not set `ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon`. Each has a fault-injection test in `test/ios-check.test.mjs`. See `docs/IOS_LOGO_DIAGNOSIS.md`. Not verified on a device.
- Check now moves a child on: after the last practice stage for their age is passed (or the memory self-check is confirmed), the next letter opens after 2.8 s in Discover, with a "Stay here" button; any tap, key, stage choice or leaving the screen cancels it. The last letter still goes to the finish screen. New strings fb.auto, tool.stay, fb.stay (en/te/hi/ar, unreviewed drafts).
- `test/modes.e2e.cjs` (31 checks, 4 languages): choosing a letter or the Learn card opens Discover, each of Discover/Trace/Guided/From memory opens its own screen (From memory shows no answer), Check on an empty page records nothing, a pass saves progress, auto-advance goes to a different letter, Stay here and any tap cancel it.
- Build: shipped JS drops whole-line `//` comments (not in sw.js or boot-guard.js) and CSS collapses newlines; the offline bundle is 1,336,819 bytes (budget test unchanged, 1.3 MB). Source files are unchanged.
- Test changed (disclosed): `test/ios-check.test.mjs` fixture project file now includes the AppIcon build setting (a real Capacitor project has it); one test added.

## 9 Dec (branch dev-premium-final) — Add and take away, build trim, DB check
- New game "Add and take away" (`src/learning/sums.js`): addition only within 5 for ages 3-4; addition and subtraction within 10 (5-6) and 20 (7-8); never negative; equation always left-to-right, labelled for screen readers. Tests: `test/sums.test.mjs` (4 unit, 5000 sums per band re-checked, fault injection), `test/sums.e2e.cjs` (37 checks, 4 languages, 200%/300% text).
- Production build now drops CSS comments (`scripts/build.mjs`). The offline bundle had crossed the 1.3 MB budget test by 1 KB; the budget test is unchanged. Headroom is now about 1.5 KB, so the next feature must trim something else.
- `npm run db:test` run against a local PostgreSQL 16: all checks passed. The app itself does not use PostgreSQL (offline-first localStorage/IndexedDB); the SQL under `supabase/` is an optional, unconnected backend design and says nothing about a real Supabase project.
- Test changed (disclosed): game list in `test/i18n-usage.test.mjs` now includes `sums`. New play.sums.* strings in en/te/hi/ar are unreviewed drafts.

## 9 Dec (branch dev-premium-1.0) — Count them, source-ZIP verification
- New game "Count them" (numbers and counting): count 1-5 / 1-10 / 1-20 pictures by age band and pick the number (`src/learning/counting.js`, screen in play.js). Digits 0-9 are used in every language (local digits not built). The picture group is labelled and each picture is its own list item so a screen reader user can count by moving through them. Tests: `test/counting.test.mjs` (4 unit, 5000 questions per band re-checked) and `test/count.e2e.cjs` (37 checks incl. 200% and 300% text).
- `scripts/verify-source-zip.mjs`: extracts a source ZIP into a fresh directory, checks for secrets and build output, then runs the unit tests and the reproducible build from there.
- README corrected (stale test counts). Test changed (disclosed): game list in `test/i18n-usage.test.mjs` now includes `count`. New strings play.count.* in en/te/hi/ar are unreviewed drafts.

## 9 Dec (branch dev-final-rc1) — Word building game
- New game "Build the word": spell a picture word from shuffled letters, using each language's own word list (`src/learning/wordbuild.js`, screen in `web/js/screens/play.js`). Tiles are visible letters, so Telugu/Hindi syllables stay whole and Arabic letters join when placed. A wrong letter is a gentle miss; Take back removes one letter; finishing speaks the word through the audio service (honest "unavailable" when no voice or recording).
- Tests added: `test/wordbuild.test.mjs` (5 unit tests, 2000 generated questions per language re-checked by an independent verifier, fault injection) and `test/build.e2e.cjs` (37 checks, 4 languages, touch). The unit test found a real flaw (a 2-letter word could be handed over already in order); fixed.
- Test changed (disclosed): `test/i18n-usage.test.mjs` game family list now includes `build`.
- New strings (play.build.*) in en/te/hi/ar are unreviewed drafts; no native-speaker review has happened. Reports regenerated.

## 8 Dec (RC prep) — large text, store listing drafts, release gates
- Layouts now reflow at 200% and 300% text size instead of scrolling sideways (CSS block at the end of `web/css/app.css`). New `test/textscale.e2e.cjs`, 45 checks, en and ar, nine screens. Chromium emulation only; iOS Dynamic Type is not honoured or tested.
- `store/listing.json` (draft, not submitted) with `test/store-listing.test.mjs` checking App Store and Google Play length limits and the honest disclosures. Limits are from memory of the store rules and need re-checking before use.
- `docs/RELEASE_GATES.md`: gates A to J, none closed.
- Tests changed: none altered or removed; two added files. The stage-tab grid minimum width was tuned after the flow test showed a layout change at normal size.
- iOS Dynamic Type: feature-gated `font:-apple-system-body` rule (end of `web/css/app.css`) plus source-level `test/dynamic-type.test.mjs`. Not verified in WKWebView.

## 6 Dec — white screen on iPhone
- Root cause (strongly supported, reproduced in a Capacitor-rule emulation, not yet proven in WKWebView): the root `index.html` redirected to the extensionless path `web/`, which Capacitor's iOS file handler answers with the root page again, so the app looped and never loaded. The root page now redirects to `web/index.html`. Details: `docs/IOS_WHITE_SCREEN_DIAGNOSIS.md`.
- Added `web/boot-guard.js` (visible start-up failure report), start-up stage tracking, `scripts/bundle-check.mjs`, `native:prepare` and `ios:check` start-up checks, version/build checks, and `test/capacitor-entry.e2e.cjs` (16 checks) plus bundle-check unit tests.
- Tests changed: the ios-check test fixture now copies the whole web build into `public/` (as `cap sync` does) because the new check needs the real files; the fake project gained version fields.

## Unreleased (4–5 Dec) — audit fixes, startup, review and native packages
### Fixed (found by an independent AI read-only audit; details in docs/SECURITY_AUDIT_2026-12-04.md)
- Two tabs overwriting each other's data (revision guard + storage sync); URL-hash route bypass of the time limit; "Forgot PIN" staying armed; grown-ups area never re-locking (now locks when hidden and after 5 minutes idle); revision boxes inflated by repeat taps; educator AI-name check; educator import markup injection and silent draft overwrite; names with invisible/bidi characters; blocked storage freezing the loading screen; stale notice after erase; content-file field validation; microphone left open on recorder failure; release allowed on a dirty tree.
### Also fixed on 5 Dec
- Memory game freezing after leaving on a mismatch; PIN pause now escalates (30 s doubling, cap 1 hour).
### Performance
- Static first-paint shell (first contentful paint 2.5 s → 0.96 s in the throttled lab), content files fetched in one parallel wave and preloaded; first painted screen 3.4 s → 2.9 s. The perf harness was corrected: the earlier one stopped timing before the large script fonts downloaded (its 430 KB figure was incomplete; the real first-visit download is 914 KB) and its long-task check could never fail.
### Added
- `npm run review:packages` (educator and native-speaker review packages; blank approval forms), `android:configure` / `android:check`, `scripts/mac/ios-build.sh`, docs: MAC_XCODE_EXECUTION_PACKAGE, REAL_DEVICE_QA_CHECKLIST, ANDROID_SETUP, SECURITY_AUDIT_2026-12-04.
- Tests: 15 new unit tests, browser suites `security.e2e.cjs` (6) and one new educator check.
### Tests changed (disclosed; none deleted or skipped)
- See docs/TESTING.md, "Tests changed this round".

## 1–3 Dec — premium web build
### Added
- Redesigned, responsive, RTL-aware interface with a design system, parent gate, profiles, games and revision.
- 107-language catalog with script, direction and honest status tiers (4 `learning-preview`, rest `planned`; none "fully supported"); search in native script, favourites, coverage dashboard (`web/coverage.html`), `languages:report`, `lang:new`, `lang:status`.
- Plural-aware strings (`Intl.PluralRules`), Arabic letter-form display derived from the font, language-specific loading.
- Educator tool (`/educator.html`): inventories, lessons, validation, submit/review/approve, versioned history, integrity-checked export/import. Two-person approval; AI-named approvers rejected.
- Storage reliability: previous-copy backup, corrupt-data quarantine, newer-version read-only guard, persistent-storage request, safe "erase everything" that also removes diagnostics.
- Local-only diagnostics (`src/progress/diag.js`) with redaction; visible, clearable in the parent area. Nothing is sent anywhere.
- Parent PIN recovery with a 10-minute wait that cannot be shortened by moving the clock.
- iOS preparation scripts and docs (`ios:check`, `native:*`); Android doc stating it is not generated.
- Reproducible build with manifest, modulepreload hints, size budget; `build:verify`; `npm run release` (deterministic ZIP, secret scan, dependency rules); `npm run perf`.
- New suites: accessibility (65), languages (21), educator (24), diagnostics, release, performance, storage, forms, inventory, native, build.
### Fixed
- "Erase everything" never worked (shared a handler with the eraser tool).
- Several parent-gate bypasses; first-setup redirect loop.
### Tests changed (disclosed; none deleted or skipped)
- i18n key-set test allows plural-form keys; placeholder rule lets a plural form omit `{n}`.
- Features e2e "forgot PIN" test follows the 10-minute wait.
- i18n-usage test gained the `forms.` family.
### Not done
Native iOS/Android projects, real-device testing, accounts/backend, native-speaker translation review, educator approval of any content, fonts for scripts beyond the four preview languages. See `RELEASE_READINESS.md`.

## 7 Dec — stuck "Our promise to grown-ups", long press, logo
- The main button of every first-run step is now pinned to the bottom of the screen; on the promise step it had been partly below the fold (y 813 of 844) and the mascot is hidden on short screens.
- Long press no longer selects text, shows the copy callout or drags the logo in child screens. Fields, selects, the grown-ups panels and the parent area stay selectable. VoiceOver is unaffected.
- The logo is a button to the learning home once a child exists (not during first-run or inside a lesson); `touch-action: manipulation` on controls.
- New `test/touch.e2e.cjs` (30 checks; fails 12+ of them without the fix). No test deleted or changed. Chromium touch emulation only, not WKWebView.

## 7 Dec (2) — Missing letter, pronunciation service, language ladder (branch dev-learning-rebuild)
- **Missing letter rebuilt.** Level 1 is the first letter of a real word from the language's own word list, with its picture; the question is re-checked by an independent `verifyGap`. Level 2 (after five questions) is the old alphabet-order gap, now with a clear question. Letters are cut by grapheme (`src/text/graphemes.js`), Arabic words keep their joined shapes, and words whose first visible unit is a letter plus a vowel sign are not used (listed in docs/MISSING_LETTER_VALIDATION.md).
- **One audio service** with three kinds (name, sound, word), no wrong-language voice, honest "not available" messages, cancellation on repeat taps and navigation, late-loading voices. Parent area can record each kind.
- **Interactive letter:** Listen (name), Sound (needs a recording; says so otherwise), word, slow, watch.
- **Support ladder** (`src/i18n/support.js`): planned, infrastructure, content-drafted, native-reviewed, educator-approved, fully-supported. Derived from records with named reviewers and dates. Today 4 languages are content-drafted and 103 planned.
- Reports: docs/LANGUAGE_COVERAGE_AND_AUDIO.md, docs/MISSING_LETTER_VALIDATION.md (`npm run learning:report`).
- **Tests changed (none deleted or skipped):** `app.e2e.cjs` waits for `.gap-word, .seq` (the game now has two question shapes) and waits for the audio message, which is now asynchronous; `i18n-usage.test.mjs` declares the new `voice.kind.` key family. New: `wordgap.test.mjs` (22 with audio-plan), `audio-plan.test.mjs`, `support-level.test.mjs`, `audio.e2e.cjs` (22).

## 8 Dec — completion flow, points, scrolling (branch dev-premium-ownership)
- **Defects found:** (1) the last letter's Next silently wrapped to letter one, so finishing an alphabet had no ending; (2) Back on the first letter wrapped to the last letter; (3) games gave no visible reward at all; (4) the "next stage" button crashed if there was no further stage.
- **Fixed:** an alphabet / revision finish screen with restart, play and home; Back disabled on the first letter; "Practice wins" (first-try game answers, derived from saved data, no storage change) shown in every game, kept apart from stars so mastery still needs tracing, guided writing and memory; guard on the next-stage button.
- **Scrolling:** the page is the scroller (no nested scroll containers). Real touch-swipe tests (`flow.e2e.cjs`, 14 checks) confirm swipes beside and below the writing square scroll the page. A swipe on the square itself draws, by design. I could not reproduce a scrolling failure in Chromium; if it persists on the iPhone it is native-shell related (send `CapacitorView.swift`).
- Tests: new `flow.e2e.cjs`; no existing test changed this round.

## 8 Dec (2) — security and accessibility (branch dev-security-a11y)
- **PIN:** PBKDF2 raised to 600,000 iterations with in-place upgrade of older hashes; a 4-digit PIN can still be brute-forced offline by someone who can read the device's storage (the PIN is a parental speed bump, not a security boundary).
- **Test hook:** `window.__t` (exposes saved data) removed from the installed app and any hosted site; only on localhost/127.0.0.1 in a browser.
- **Keyboard pen** for writing, announcements, and focus/scroll kept in games (see docs/ACCESSIBILITY_REPORT.md).
- **Language ladder renamed** to planned, interface-translated, content-available, audio-available, native-reviewed, fully-verified. Today: 103 planned, 4 content-available.
- Tests: new `keyboard.e2e.cjs` (14), PIN upgrade unit test, `support-level.test.mjs` rewritten for the new ladder (same intent: no automatic promotion), `touch.e2e.cjs` (+3), `flow.e2e.cjs` (+3). No test deleted or weakened.
