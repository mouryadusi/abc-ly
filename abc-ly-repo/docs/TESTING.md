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
