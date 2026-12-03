# ABC LY progress log (continue from the last verified state)
## Verified (commands run, results seen)
- `npm test`: 32 tests, 32 pass (content validation, stroke evaluator with synthetic fixtures, stroke-file gate, static SQL checks). The earlier 20 were re-run and confirmed on 29 Nov 2026.
- `test/author.e2e.cjs`: 5/5 pass (headless Chromium).
- `node --test` is dependency-free. `test/prototype.e2e.cjs` (Playwright, 12 checks) passed against `web/prototype.html` on 29 Nov 2026 in headless Chromium only.
## Written but NOT verified
- `supabase/migrations/0001_init.sql`: no Postgres available in the build sandbox; the SQL has never been run and the row-level-security rules have never been tested with two users.
## Done this cycle
Repo audit (`docs/AUDIT_2026-11-29.md`) · competitor research (`COMPETITOR_RESEARCH.md`) · stroke gate and authoring tool · Telugu review queue (52 of 52 awaiting) · `0002_hardening.sql` (written, not run).
## Not started
Telugu stroke data (blocked on a citable reference + educator) · native app shell · login / email verification / Google / Apple · cloud sync · offline packs · recorded audio · subscriptions and billing webhooks · admin content tool · privacy policy and terms · store listings and assets · real-device testing · security and performance testing.
## Provisional architecture (decided before research; to be confirmed or changed by the research report)
Web app reusing the prototype's canvas engine, wrapped for iOS/Android with Capacitor; Supabase (Postgres + Auth + row-level security); subscriptions through the store billing systems with server-side verification (a service such as RevenueCat is an option). Reasons: one codebase, fits a solo beginner on an 8 GB laptop, row-level security enforces isolation in the database. Risks: Capacitor canvas performance on low-end Android is untested.
## Added in cycle 2 (29 Nov 2026)
- `supabase/tests/rls_isolation.sql`: two-family isolation, forged-write, duplicate, limit and account-deletion checks. **Written, not run.**
- `npm run test:e2e` now runs both browser suites from the repo (prototype 12/12, authoring tool 5/5, headless Chromium).
- `npm test`: 33 tests (one new static check that the isolation script covers every table).
## Next
0. Telugu teacher + citable reference, then author vowels with the tool. 1. Run both migrations, then `supabase/tests/rls_isolation.sql`, on a TEST Supabase project and record the result table here. 2. Design system (tokens, components) before new screens. 3. Wire `src/` modules into the web app.

## Added in cycle 3 (29 Nov 2026)
- **Wired:** spaced revision and the missing-letter puzzle now live once in `src/learning/srs.js` and `src/learning/puzzle.js`; `web/prototype.html` imports them (module script), so the duplicate inline copies are gone. `scripts/serve.mjs` serves the repo (ES modules do not load from `file://`); run `node scripts/serve.mjs`, then open http://127.0.0.1:8080/web/prototype.html.
- **Not yet wired:** `src/engine/strokes.js` (evaluator) and the stroke validators. There is no production-ready stroke data, so the prototype still judges tracing by coverage only. Wire it when the first authored set exists.
- **Design system v0.1:** tokens, components and specimen, tested (see `docs/DESIGN_SYSTEM.md`). No product screen uses it yet.
- **Language checks added:** every character belongs to its language's own script; Arabic 28 letters, rtl, traditional start order; Telugu and Hindi vowel order; English order.
- **Tests:** `npm test` 58 of 58 (was 33). `npm run test:e2e`: prototype 12, authoring tool 5, design system 16, all pass in headless Chromium (was 12 + 5).
- **Honest completion estimate: about 12%.** Counted only what is implemented and tested: four-language learning loop in the prototype, content validation, revision, puzzle, stroke authoring tool, design tokens. Not counted: everything under "Not started" above plus SQL that has never run.
## Next
1. Apply the design system to the prototype's screens and build onboarding and the child dashboard. 2. Add self-hosted fonts and test Telugu, Hindi and Arabic rendering. 3. Run the migrations and `rls_isolation.sql` on a test Supabase project. 4. Telugu reference and teacher for stroke data.

## Added in cycle 4 (29 Nov 2026): the real app (`web/index.html`)
**Built and tested (headless Chromium, desktop and phone/tablet viewports):**
- Design system applied to every screen of the new app: welcome and setup, child home, letter lesson (Discover, Trace, Guided, From memory), Play, parent gate, parent dashboard.
- Local child profiles (up to 8, matching the database cap), name and age-group validation, per-child progress, switching, deleting, downloading a child's data as a file, erasing everything. Progress saved by the first prototype (`abcly:v1`) is adopted by the first child and left in place as a backup.
- All four languages load from `content/*.json` (the single source) and are checked by `validateLanguage` at load. Arabic is laid out right to left, with `lang` and `dir` set on letters.
- Writing canvas (pointer input, undo, redo, eraser, clear) with coverage checking from `src/engine/coverage.js`. Mastery still needs trace + guided + two memory writes.
- Spaced revision from `src/learning/srs.js`. Games: Missing letter, Memory pairs (pairs grow with age group), Listen and find (only plays if the device has a voice for the language; otherwise says so). Games record "recognised" but never count towards mastery.
- Badges from real progress only (no streaks, no timers). Parent dashboard shows introduced, recognised, traced, written with a guide, written from memory, mastered, needs practice, due today.
- Friendly error state with Retry when lessons cannot load; saving-failed notice; skeleton loading state.
**Code layout:** screens in `web/js/app.js` and `web/js/writing.js`; rules in `src/` (`progress/store.js`, `learning/*`, `engine/coverage.js`). `web/prototype.html` is kept only so its 12 regression tests still run; it still holds its own embedded language data and screens and should be retired once the app has replaced it.
**Run it:** `node scripts/serve.mjs`, then open http://127.0.0.1:8080/web/index.html
**Honest completion estimate: about 20%.** Counted: implemented and browser-tested local-only learning app, profiles, games, parent dashboard, design system in use, unit-tested logic. Not counted: everything below.
## Still not built or not verified
- **Blocked on external things:** Telugu stroke data (needs a citable reference and a reviewer); real database security (needs a test Supabase/Postgres to run `rls_isolation.sql`); recorded pronunciations (needs licensed or commissioned recordings); store accounts, signing, billing credentials; legal review of privacy policy and terms.
- **Independent work not yet done:** accounts and sign-in, cloud sync, offline language packs and service worker, subscriptions and billing code, iOS and Android shells, self-hosted fonts (the font files are not in the repo, so Telugu, Hindi and Arabic use whatever the device has), mascot and illustrations, sound effects, stroke-order animation, admin content tool, Tamil/Kannada and other languages, privacy policy and terms drafts, store listing assets, accessibility audit with a real screen reader, performance and security testing, real-device testing.
- **Known limitations:** tracing is judged by coverage only; thresholds are guesses until tuned on real children's writing. Telugu rendering was only seen with the sandbox's fallback fonts. The parent gate is a deterrent, not security. All data is local to one browser.
## Next
1. Offline: service worker and cache of the app shell and four content files, with a test that loads the app with the network off. 2. Self-hosted fonts (OFL) and rendering checks. 3. Wire stroke-order evaluation as soon as the first reviewed stroke set exists. 4. Privacy policy and terms drafts based on the data flows that now exist. 5. When a test Supabase project exists: run both migrations and the isolation script.

## Added in cycle 5 (30 Nov 2026): four-language interface, Arabic right to left
- **Incident, fixed:** while building this cycle I overwrote `web/css/app.css` (the real app's stylesheet) with a file for the old prototype. I noticed because `test/app.e2e.cjs` started failing, restored the original from the 29 Nov 21:41 zip, and moved my styles out. The final diff against that zip is: new `src/i18n/`, `test/i18n*.{mjs,cjs}`, `docs/I18N.md`, small edits to `web/js/app.js` and `web/css/app.css` (one physical `right` changed to `inset-inline-end`), and one locator in `test/app.e2e.cjs` scoped to the learning-language chips. `web/prototype.html` and its test are back to their cycle-3 state. **Lesson: check for files from other sessions before writing; there is no git history in this folder.**
- **Added:** interface language for the real app (see `docs/I18N.md`). Chrome only; most screens still English.
- **Fixed:** the language caption on Home mixed English text into an Arabic page and put its full stop on the wrong side; it now carries its own `lang` and `dir`.
- **Tests:** `npm test` 87 of 87. `npm run test:e2e`: prototype 12, authoring tool 5, design system 16, app 77, interface language 16, all passing in headless Chromium. Two new checks: no network request leaves the app, and no page errors.
- **Honest completion estimate: about 22%** (was about 20%). Only the interface-language work is new; everything under "Still not built or not verified" in cycle 4 still applies.
## Next
1. Translate the remaining screens (setup, lesson, games, parent dashboard) and add a language choice on first run. 2. Native-speaker review of all drafts. 3. Offline service worker. 4. Self-hosted fonts and a Telugu/Hindi/Arabic rendering check with real fonts (the sandbox screenshot shows the Telugu chip with a fallback font). 5. A test Supabase project to run the migrations and `rls_isolation.sql`.

## Cycle 6 (30 Nov 2026): full interface translation, with review tracking
**Recovery point:** `abc-ly-repo.RECOVERY-as-received.zip` is the repo exactly as received at the start of this cycle (also the first git commit in the working copy).
**Baseline verified before any change:** 87 unit tests and 126 browser tests passed.
- **Every screen is now translated** (draft) in Telugu, Hindi and Arabic: first-run welcome, child setup and its errors, home, language notes, group titles, all four lesson stages and feedback, audio notices, the three games, achievements, the grown-ups gate and dashboard, settings, confirmations and the load-error screen. About 190 keys per language in `src/i18n/strings.app.js`; English wording unchanged, so existing tests keep their meaning.
- **First-run interface language:** the very first screen has an "App language" selector (native names), so a grown-up can read the setup in their own language.
- **Error codes:** `src/progress/store.js` errors now carry a `code` (English text kept); achievements carry a stable `key`. The app translates by code.
- **Number ranges in Arabic:** age ranges such as 5–6 keep their order inside right-to-left text (isolated with a Unicode isolate); the brand name is kept on one line.
- **Native-speaker review is tracked separately:** `src/i18n/review.json` (te, hi, ar = `draft`, no reviewer) and `docs/I18N_REVIEW.md` (checklist). A unit test fails if a language is marked reviewed without a named reviewer and date, or if a draft names one. Settings shows a draft notice in every language.
- **Completeness tests:** `test/i18n-usage.test.mjs` (every key the app uses exists; every dynamic key family exists in all four languages; no translation is a copy of English; English notes and titles match the content files). `test/i18n-screens.e2e.cjs` walks 19 screens in each of te, hi, ar at 360 px and fails on any English word in visible text or labels, wrong lang or dir, or sideways scroll. Mutation check done: re-hard-coding one English heading made it fail.
- **Findings fixed along the way:** Telugu notice used Latin "AI" (replaced); first-run chooser first built as chips collided with an existing test selector (now a styled select); the select had default browser styling (restyled with tokens, RTL-aware).

**Tests now:** `npm test` 94 of 94; `npm run test:e2e` 12 + 5 + 16 + 77 + 16 + 169 = 295 of 295, all headless Chromium. No physical iOS or Android device has been used.

**Honest status:** estimated overall completion about 24% (was about 22%). Translation coverage moved a lot; the big items did not move: accounts and backend (never run on a real Postgres), offline packs, billing, native apps, verified stroke data, illustrations and mascot, redesigned onboarding and dashboard.
**Not verified:** how Telugu, Hindi and Arabic look with the intended self-hosted fonts (fonts not added; screenshots in this cycle used whatever the test machine had, and the Telugu chip rendered poorly there); any translation by a native speaker; wording of plurals and numbers in Arabic.
**Next:** (1) native-speaker review of te, hi, ar using `docs/I18N_REVIEW.md`; (2) self-host Noto fonts and test rendering; (3) apply the design system to the screens and build the mascot and onboarding; (4) run migrations and `rls_isolation.sql` on a separate test Supabase project; (5) Telugu stroke reference and teacher.
- 2 Dec 2026 (premium-v1): new design system and mascot, 4-language onboarding/home/lesson/rewards/games/parent, bundled fonts, two-person stroke review tool, PIN + limits, backup, offline PWA + build, SQL privileges. Gate-bypass fixes with tests. 124 unit / 522 browser checks pass in headless Chromium. Still NOT launch-ready; see KNOWN_ISSUES.md.


## 2026-12-02: second major phase
Done (all with tests): damaged-data recovery and backup copy with privacy purge; browser persistence request and status shown to grown-ups; plural rules (Arabic six forms) and `TP()`;
Arabic letter-shape card; 10-minute PIN-reset wait; gate and microphone bypass fixes; reproducible build with manifest, `build:verify`, size budget; iOS project checker (`ios:check`);
educator inventory pipeline (`lang:new`, `lang:status`, approval rules); language directory and coverage dashboard (earlier same day); security audit; backend assessment; release-readiness assessment.
Outstanding: see RELEASE_READINESS_2026-12-02.md and BLOCKERS.md.
