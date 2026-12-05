# ABC-LY Premium 1.0 — outstanding blockers (5 Dec 2026)

Each row: what is blocked, the evidence, and the exact action. "You" means the project owner or the named role.

| # | Blocker | Evidence | Action and who |
|---|---|---|---|
| 1 | No iOS project, no iOS build | Environment is Linux; `xcodebuild`, Xcode, macOS absent; `ls ios` fails | On a Mac with Xcode 26+: `scripts/mac/ios-build.sh prepare` then `simulator`. You (Mac) |
| 2 | No physical iPhone/iPad testing | No device | Run `docs/REAL_DEVICE_QA_CHECKLIST.md` on an old iPhone, a current iPhone and an iPad with Apple Pencil. You / testers |
| 3 | No signing, archive, TestFlight, submission | No Apple Developer account in this session | Join Apple Developer Program, create app record, `TEAM_ID=... scripts/mac/ios-build.sh archive`, validate and upload in Xcode. You |
| 4 | Bundle identifier is a placeholder | `capacitor.config.json` `appId: app.abcly.learn` | Choose and own a reverse-domain id before `cap add ios`. You |
| 5 | No Android project or build | No Android SDK/JDK/Gradle; no network installs | `docs/ANDROID_SETUP.md`. You (Android Studio) |
| 6 | Capacitor packages not installed, so no lockfile | `npm view`/installs refused in this environment | Install with `--save-exact` and commit `package-lock.json` (step 2 of the Mac script). You |
| 7 | 0/178 stroke sets and 0 inventories approved | `npm run strokes:check`, `docs/EDUCATOR_APPROVAL_REPORT.md` | Send `review-packages/educator-*.md/csv` to qualified teachers; approvals recorded in `/educator.html` under their real names. Educators |
| 8 | Telugu, Hindi, Arabic interface text unreviewed | `src/i18n/review.json` all `draft` | Send `review-packages/native-speaker-*` to native speakers. Reviewers |
| 9 | Only 4 of 107 languages have content; fonts for others not verified | Catalog tiers | Per-language content, font and review work; keep status "planned" until done. Owner / educators |
| 10 | No legal review of privacy notice, terms, COPPA/GDPR-K/DPDP, Kids Category | Drafts only | Engage a lawyer with `docs/CHILD_PRIVACY_ASSESSMENT.md`. You |
| 11 | No independent security review or penetration test | AI self-review only | Commission a mobile/web security review; fix findings 10 and 11 meanwhile (19 is only partly fixed). You |
| 12 | No VoiceOver/TalkBack/Dynamic Type testing | Automated DOM checks only | Section G of the QA checklist. Testers |
| 13 | No hosted privacy/support URL, no HTTPS site | Not deployed | Host `dist/`; set URLs in App Store Connect. You |
| 14 | No App Store screenshots/previews | Need a real build | Capture from the Simulator/device after item 1-2. You |
| 15 | Accounts, Supabase, sync, subscriptions not built | Decision: 1.0 offline-first (`BACKEND_AUTH_ASSESSMENT.md`) | Needs your commercial decision, a Supabase project and Apple/Google billing accounts. You |
| 16 | Real-device performance unknown | Lab numbers only (`docs/PERFORMANCE.md`) | Measure on the oldest device (QA checklist H). Testers |
| 17 | Keyboard/switch path for writing; game announcements; update prompt | Audit findings 10, 11 and 8 | Needs a design decision and VoiceOver testing. Engineering after item 2 |
