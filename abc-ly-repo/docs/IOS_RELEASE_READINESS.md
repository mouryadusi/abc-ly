# iOS release readiness — 2026-12-10, branch dev-abcly-redesign

**No iOS build, archive, Simulator run, device test, TestFlight upload or Apple review has happened.** This environment has no macOS, Xcode or device. A passing web build is not an iOS release.

| Item | Source-side status | Verified how | Still needs |
|---|---|---|---|
| Bundle identifier `app.abcly.learn` | Set in `capacitor.config.json` (appId) and checked by `ios:check` against the Xcode project | Unit tests with a fake project | Run `npm run ios:check` on the real project |
| Version / build | Web package 0.3.0. The Xcode MARKETING_VERSION and build (set Build 4; Build 3 was used) live in your project | `ios:check` supports `EXPECT_VERSION` / `EXPECT_BUILD` | Set and check on the Mac |
| App icon | Source icon valid (1024, no alpha, not blank); five failure causes now checked separately | Unit tests with fault injection | See `IOS_LOGO_DIAGNOSIS.md`; look at it on a Release build on a device |
| Privacy manifest | `native/ios/PrivacyInfo.xcprivacy`: no tracking, no collected data | `ios:check` | Confirm it is in the App target |
| Permissions | Only the microphone string is allowed; camera, location, etc. are rejected by the check | `ios:check` | Read the strings once in Xcode |
| Export compliance | `ITSAppUsesNonExemptEncryption = false` written by `ios-configure` (the app uses only the platform's standard PBKDF2/SubtleCrypto for the parent PIN) | Source | Your own confirmation of the export answers in App Store Connect |
| Minimum iOS / device families | `ios:check` requires iPhone and iPad and a set deployment target | Unit tests | Choose the target you will support and test on it |
| Signing, archive, TestFlight | Procedure in `IOS_SETUP.md` | Not done | Apple team, certificates and an upload by you |
| Release configuration | Web debugging must be off and no remote server URL; both checked | `ios:check` | Run on the Release build |
| Offline launch | Chromium emulation of Capacitor's file rules passes | `test/capacitor-entry.e2e.cjs`, `test/offline.e2e.cjs` | Airplane-mode launch on a device |

## Dependencies and vulnerabilities
`package.json` has no dependencies and no lock file, so there is nothing for `npm audit` to report for the web app. The Capacitor packages and the iOS project are installed on your Mac; run `npm audit` and check the Capacitor release notes there. I could not do this: network access for installs and registry lookups is off here.

## Submission
Nothing has been submitted. Apple's review, the age-rating questionnaire, privacy answers and children's-category rules are decisions and approvals only you and Apple can complete. Draft listing text is in `store/listing.json`.
