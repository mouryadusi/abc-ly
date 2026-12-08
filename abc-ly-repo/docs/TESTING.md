# Testing
| Command | What it checks | Last result (29 Nov 2026) |
|---|---|---|
| `npm test` | content validation, stroke engine, stroke-file gate, static SQL checks, revision, puzzle, memory-pairs and achievement logic, profile store (validation, migration, isolation, delete, export), coverage check, script and order checks, design-token contrast | 73 of 73 pass |
| `npm run strokes:check` | shipped stroke files obey the policy | ok (0 sets in every language) |
| `node test/author.e2e.cjs` | stroke authoring tool in headless Chromium | 5 of 5 pass |
| `npm run test:e2e` | prototype (12), stroke authoring tool (5), design specimen (16), real app journeys (77), headless Chromium, served over http | 110 of 110 pass |
| `node test/app.e2e.cjs` | real app: onboarding, profiles, four languages, trace/guided/memory mastery, games, parent gate and dashboard, export, delete, theme, v1 migration, load-failure recovery, layouts at 360/820/1280 px, basic accessibility checks | 77 of 77 pass (run 4 times, no flakes) |
| `supabase/tests/rls_isolation.sql` | two-family isolation on a real database | **NOT RUN** (needs Supabase/Postgres) |

## Not tested
Real iPhone, iPad or Android; Safari or Firefox; the SQL in a real Postgres; two-user data isolation; authentication; offline; payments; accessibility tooling; performance; Telugu rendering with the real font.
The migration tests read SQL text only. A pass there does not prove the database is secure.

Accessibility checks in the app suite are basic DOM checks (named buttons, labelled inputs, one h1, page language). They are not an audit with a screen reader or an automated tool such as axe.

## Cycle 5 results (30 Nov 2026, headless Chromium, desktop and 360 px phone width)
| Command | Result |
|---|---|
| `npm test` | 87 of 87 pass (adds interface-string parity, script and placeholder checks) |
| `npm run test:e2e` | prototype 12, authoring tool 5, design system 16, app 77, interface language 16: all pass |
| `node test/i18n.e2e.cjs` | switches the real app between English, Telugu, Hindi and Arabic, checks `lang` and `dir`, mirrored tab order, no sideways scroll at 360 px, persistence after reload, no external requests |
Not tested: real devices, Safari, Firefox, screen readers in Arabic, Arabic plural forms, real fonts.

## Update 30 Nov 2026 (cycle 6)
| Command | What it covers | Result |
|---|---|---|
| `npm test` | all previous suites + translation usage and review-file tests | 94 of 94 pass |
| `npm run test:e2e` | prototype 12, authoring tool 5, design system 16, app 77, interface language 16, all-screens translation completeness 169 | 295 of 295 pass |
Baseline before changes: 87 unit and 126 browser tests, all passing. Browser: headless Chromium only. Not tested: Safari, Firefox, real devices, screen readers, the intended fonts.

## Update 2 Dec 2026 (premium-v1)
| Command | Result |
|---|---|
| `npm test` | 124 of 124 pass |
| `npm run test:e2e` (headless Chromium) | prototype 12, author 23, design system 16, app 83, i18n 16, all-screens translations 304, features 53, offline 15 = 522 of 522 pass |
| `npm run db:test` | 22 isolation + 11 privilege checks pass on **local PostgreSQL 16 with an auth shim, not Supabase** |
Not tested: real devices, Safari, Firefox, screen readers, Supabase, GitHub Actions. Changed tests are listed in `docs/QA_REPORT.md`.


## Current counts (2026-12-02)
Unit/integration 178 (`npm test`); browser 546 across 10 suites (`npm run test:e2e`); database 22 + 11 on local PostgreSQL; strokes check; build reproducibility (`npm run build:verify`); iOS file checks (`npm run ios:check`, run on a Mac after `cap add ios`).
Browser tests run in headless Chromium only; none has run in Safari, WKWebView or on a device.


## Full run, 3 Dec 2026 (headless Chromium at desktop and 360 px, Node 22, local Postgres 16)
Logs are in `test-reports/`.
| Command | Result |
|---|---|
| `npm test` | 192 of 192 pass, 0 skipped |
| `npm run test:e2e` | 644 checks in 13 suites, all pass: prototype 12, author 23, design system 16, app 83, i18n 16, i18n screens 304, features 55, offline 15, native 4, languages 21, educator 24, accessibility 65, performance 6 |
| `npm run db:test` | all database checks pass (local PostgreSQL, **not** Supabase) |
| `npm run strokes:check` | ok, 0 stroke sets shipped |
| `npm run build:verify` | two builds identical, 76 files |
| `npm run perf` | all budgets met (lab, throttled; see PERFORMANCE.md) |
| `npm run release` | deterministic ZIP, secret scan clean |
| `node scripts/release-check.mjs` | exits 1 by design: open human/external items remain |
No tests were deleted or skipped. Tests changed during this work are disclosed in CHANGELOG.md.
Not tested: real devices, Safari, Firefox, screen readers, Android, iOS native build, Supabase, authentication (none exists).


## Full run, 5 Dec 2026 (after the audit fixes; headless Chromium, Node 22, local Postgres 16) — logs in `test-reports/`
| Source of result | Command | Result |
|---|---|---|
| Automated, Node | `npm test` | 208 of 208 pass, 0 skipped (final run 5 Dec evening) |
| Automated, headless Chromium | `npm run test:e2e` | 651 checks in 14 suites, all pass: prototype 12, author 23, design system 16, app 83, i18n 16, i18n screens 304, features 55, offline 15, native 4, languages 21, educator 25, accessibility 65, performance 6, security 7 (final run total 652) |
| Automated, local PostgreSQL (not Supabase) | `npm run db:test` | all pass |
| Automated, build | `npm run build:verify`, `npm run release` | identical rebuilds; deterministic ZIP; secret scan clean |
| Simulator | none run | – |
| Physical device | none run | – |
| External independent review | none | an AI read-only review (not independent in the professional sense) is in `SECURITY_AUDIT_2026-12-04.md` |
These sources are reported separately on purpose; there is no single completion percentage.
Tests changed this round (none deleted or skipped): grade test now advances the day between passes and a new test covers same-day repeats; PIN-recovery test expects an unfinished reset to expire and Back to cancel it; release test sets `ALLOW_DIRTY_RELEASE`; features e2e "PIN stored only as a salted hash" now looks for the bare PIN as a value, because the old substring check could match four digits inside random hex (it failed once in a run). The perf test now measures the first painted screen and real long tasks (the old long-task check could never fail).


## Run of 6 Dec 2026 (white-screen fix) — logs in `test-reports/`
| Source | Command | Result |
|---|---|---|
| Automated, Node | `npm test` | 214 of 214 pass |
| Automated, headless Chromium | `npm run test:e2e` | 668 checks in 15 suites, all pass (new: `capacitor-entry.e2e.cjs`, 16, runs the app behind an emulation of Capacitor's "no extension means root index.html" rule) |
| Automated, file check | `node scripts/bundle-check.mjs dist` | 718 of 718 |
| Local PostgreSQL / build reproducibility / strokes | `db:test`, `build:verify`, `strokes:check` | pass |
| iOS Simulator | not run (no Mac) | – |
| iPhone / TestFlight | not run | – |
Tests changed (none deleted or skipped): `offline.e2e.cjs` expected the root to redirect to the folder `/web/` (the buggy behaviour) and now expects `/web/index.html`; the `ios-check` fixture now copies the whole web build into `public/` and has version fields.

## Run of 7 Dec 2026 (learning rebuild) — logs in `test-reports/`
Node 241 of 241; headless Chromium 720 checks in 17 suites, 0 failed (new: `touch.e2e.cjs` 30, `audio.e2e.cjs` 22); bundle check 739 of 739; build reproducible; local PostgreSQL checks pass. Performance (4x CPU, fast 3G): cold start to first painted screen 3195 ms (was 3251), first-visit download 938 KB (was 919 KB), budgets 4000 ms / 1300 KB. WKWebView, Simulator and devices: not run.

## Run of 8 Dec 2026 (completion flow, scrolling) — logs in `test-reports/`
Node 241 of 241; headless Chromium 731 checks in 18 suites, 0 failed (new: `flow.e2e.cjs`, 14: alphabet finish screen, Back guard, practice wins, real touch swipes); bundle check 774 of 774; build reproducible. Performance (4x CPU, fast 3G): cold start to first painted screen 3199 ms, first-visit download 944 KB (budgets 4000 ms / 1300 KB). WKWebView, Simulator and devices: not run.

## Run of 8 Dec 2026 (security and accessibility) — logs in `test-reports/`
Node 243 of 243; headless Chromium 751 checks in 19 suites, 0 failed (new: `keyboard.e2e.cjs` 14); bundle check 774 of 774; build reproducible; local PostgreSQL checks pass. VoiceOver, TalkBack, Switch Control, WKWebView, Simulator and devices: not run.
