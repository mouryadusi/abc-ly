# Release readiness — 3 Dec 2026

**Status level (4 Dec scale A–H): G — external release requirements pending, with D (automated tests passed) for the web layer. Not E, F or H.**

**Verdict: NOT READY for a public store release.** The web build is complete, reproducible and passes every automated check here. Release-critical items remain that need people, devices or accounts this environment did not have.

Classes: **A** implemented and verified here · **B** implemented, awaiting external validation · **C** blocked by credentials, hardware, services or human review · **D** not implemented.

| # | Area | Class | Evidence / what is missing |
|---|---|---|---|
| 1 | Baseline, build and tests reproduce | A | `build:verify` two identical builds; 192 unit + 644 browser checks pass (`test-reports/`) |
| 2 | UI/UX, responsive 360 px, RTL, no dead buttons | B | Automated checks and accessibility DOM suite pass; no screen reader, real device, or child usability test |
| 3 | Learning paths, spaced revision, progress | B | Implemented and unit-tested; no claim of pedagogical effect, no study with children |
| 4 | Language infrastructure (107 catalog, plurals, RTL, search, reporting) | A | Tests + coverage report |
| 4b | Language content | C | Only 4 languages have lessons; translations are unreviewed AI drafts; no native-speaker review; no fonts verified for new scripts |
| 5 | Educator CMS (create, edit, review, approve, export/import) | A | 24 browser + 13 unit tests |
| 5b | Educator approval of actual content | C | 0 of 178 stroke sets, 0 inventories approved |
| 6 | Offline, storage, migration, corruption, quota | B | Tested in Chromium; not on iOS/Android webviews or low-storage devices |
| 7 | Security and child privacy | B | Self-audit only (`docs/SECURITY_AUDIT_2026-12-02.md`); PIN is a parental speed bump, not strong security; no legal review; no compliance claim |
| 8 | Backend and accounts | D | 1.0 can ship without accounts (local-only data). Local Postgres schema tests pass; no Supabase project, no auth code. Nothing is operational |
| 9 | iOS (Capacitor) | C | Prepared and checked by scripts; `ios/` not generated; needs a Mac, Xcode, Apple Developer account, signing |
| 9b | Android | C | Not generated (`docs/ANDROID_SETUP.md`); needs Android SDK, JDK, Play account |
| 10 | Performance and crash diagnostics | B | Lab budgets met (cold 3.3 s at 4x CPU + slow network, warm 0.5 s, 430 KB); no real-device numbers; diagnostics are local-only |
| 11 | Automated tests | A | Full run logged; none deleted, skipped or weakened (changes disclosed in CHANGELOG) |
| 12 | Release pipeline (manifest, hashes, deterministic ZIP, secret scan, CI file) | A | `npm run release`; first run of the GitHub workflows not done |
| 13 | Privacy policy / terms / store listing | C | Drafts exist; need lawyer review |
| 14 | Payments / subscriptions | D | Not built |
| 15 | Web hosting with HTTPS | C | Not deployed |

## Known weaknesses
- PIN hash can be brute-forced offline by someone who can read device storage. Time limits can be bypassed by changing the clock (the PIN recovery wait is protected). Daily limit is per child.
- Cold start is dominated by the ES-module waterfall; bundling is not done.
- Accessibility is DOM-checked only.

## Before release (needs you)
Native-speaker and educator reviews; real-device and child testing; Mac/Xcode/Apple account; Android SDK/Play account; legal review; decision on accounts; hosting.

## 4 Dec additions
Child privacy assessment, terms draft, accessibility report, known limitations and App Store metadata drafts were added in `docs/`. The ask to build, archive and upload a real iOS app could not be done: this environment has no macOS, Xcode, Apple account, device or network package installs.
