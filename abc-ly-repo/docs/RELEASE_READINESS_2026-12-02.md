> Superseded by `RELEASE_READINESS.md` (3 Dec 2026).

# Release readiness assessment (2026-12-02)

**Verdict: NOT READY for App Store or Play Store submission. ABC LY is a working, well-tested web app and a prepared (not generated) iOS project.**
Everything below was run on Linux in headless Chromium, Node 22 and local PostgreSQL 16 unless stated.

## Status by area
| Area | Implemented | Browser-tested | Device-tested | Notes |
|---|---|---|---|---|
| Onboarding, child profiles, home, lessons, handwriting tracing, 5 games, rewards, parent area | Yes | Yes (546 browser checks) | No | Redesign done in earlier phases; visual review at 360/390/1280 px |
| Learning progression (daily plan, spaced repetition, mastery rules, ages) | Yes | Yes | No | Not reviewed by an educator |
| Handwriting | Tracing with guides | Yes | No | **0 of 178 stroke sets educator-approved**; stroke order is not verified |
| Languages | 4 with lessons; 107 catalogued; directory, search, favourites | Yes | No | All 4 are unverified previews; 103 planned; none fully supported |
| Plurals, Arabic letter shapes | Yes | Yes | No | Arabic/Telugu/Hindi text is AI-written draft, no native review |
| Offline, storage reliability | Service worker, versioned cache, damaged-data recovery, backup copy, persistence request | Yes | No | iOS WebKit storage durability unknown |
| Parental controls, child data | Hardened (8 findings fixed) | Yes | No | Self-audit only; PIN cannot resist someone who can read device storage |
| Educator pipeline | Inventory validation and approval rules, scaffold, status; stroke tool with two-person approval | Unit tests | n/a | Approval UI added 3 Dec (see RELEASE_READINESS.md); 0 inventories approved |
| Build | Reproducible (2 builds identical), manifest with hashes, size budget | Yes | n/a | `npm run build:verify` |
| Capacitor iOS | Config, scripts, icon, launch image, privacy manifest, `ios:check` | Simulated only | **No** | `ios/` not generated: needs a Mac |
| Backend, accounts, sync, payments | SQL schema + local tests | Local Postgres only | n/a | **No application code**; see BACKEND_AUTH_ASSESSMENT.md |

## Test evidence (this run)
- `npm test`: 178 pass, 0 fail (was 94 at project start).
- `npm run test:e2e`: 12 + 23 + 16 + 83 + 16 + 304 + 55 + 15 + 4 + 18 = 546 pass, 0 fail (was 295).
- `npm run db:test`: all pass on local PostgreSQL 16 (not Supabase).
- `npm run strokes:check`: ok, 0 approved sets.
- `npm run build:verify`: two builds identical, 74 files, 1.28 MB.

## Changed existing tests (disclosed)
- Key-set checks now allow plural forms (Arabic needs six; English two).
- "Forgot PIN" test follows the new 10-minute wait.
- Earlier phases: stricter stroke fixtures, `rls_isolation.sql` accepts permission-denied, onboarding helpers, author tool tests rewritten.
No test was deleted and no feature disabled to make tests pass.

## Blockers (owner / other people)
1. Mac + Xcode: generate `ios/`, build, run on iPhone and iPad, VoiceOver, safe areas, storage durability, archive (docs/IOS_SETUP.md).
2. Apple Developer account: signing, TestFlight, App Store Connect, screenshots from the real app, review notes.
3. Educators: approve inventories and 178 stroke sets (Telugu first: `docs/REVIEW_QUEUE_te.md`).
4. Native speakers: review Telugu, Hindi, Arabic interface text and word lists; confirm catalog native names.
5. Legal review of privacy policy; terms of use not written; Kids Category and COPPA position.
6. Decide whether 1.0 has accounts. If yes: real Supabase project, auth client, consent flow, deletion, sync, receipts (none built).
7. Fonts and content for any further language.
8. GitHub workflows have never run.

## What I would do next
With a Mac: generate and run the iOS project and fix what WKWebView shows. Without one: build the inventory approval screen, the
long-text/overflow test for every language, and a VoiceOver-oriented accessibility pass in the browser (roles, labels, focus order, reduced motion).
