# Mac / Xcode execution package

**Status: NOT BUILT.** No `ios/` project exists in this repository, nothing has been compiled, and the app has never run on a Simulator, iPhone or iPad. This package is everything needed to do that from a clean checkout. The script was written and syntax-checked on Linux only (`test/mac-package.test.mjs`); it has not been run on a Mac.

## What each step needs
| Step | Needs | Command / action |
|---|---|---|
| 1 Clone, run tests | any computer with Node 20+ | `git clone`, `npm test` (192+ unit tests, no install) |
| 2 Install Capacitor, generate `ios/` | **macOS**, network access to npm | `scripts/mac/ios-build.sh prepare` |
| 3 Build for Simulator | **macOS + Xcode 26 or later** (see requirement below) | `scripts/mac/ios-build.sh simulator` |
| 4 Manual QA on Simulator | macOS + Xcode | `docs/REAL_DEVICE_QA_CHECKLIST.md`, Simulator column |
| 5 Install on a **physical iPhone and iPad** | an iPhone, an iPad, a cable or Wi-Fi pairing, **Apple Developer** account (a free account can run on your own device for 7 days) | Xcode > Product > Run with the device selected; checklist, Device column |
| 6 Archive and export | **Apple Developer Program** membership (paid), a team id | `TEAM_ID=XXXXXXXXXX scripts/mac/ios-build.sh archive` |
| 7 Validate, upload, TestFlight | Apple Developer account, App Store Connect app record | Xcode Organizer > Validate App > Distribute App, or Transporter. The script does **not** upload |
| 8 App Store submission | App Store Connect, hosted privacy policy URL and support URL, screenshots taken from the real app, age-rating answers, a lawyer's review of policy and terms | `docs/APP_STORE_METADATA_DRAFT.md` |

## Requirement checked against Apple (4 Dec 2026)
Apple's "Upcoming Requirements" page states: *"Apps uploaded to App Store Connect must be built with Xcode 26 or later using an SDK for iOS 26, iPadOS 26..."* (effective 28 April 2026): https://developer.apple.com/news/upcoming-requirements/?id=04282026a. Check that page again before uploading, because the minimum rises each spring. Capacitor's own minimum Xcode and iOS versions are in its release notes for the version you install; pick the current Capacitor major version and commit the lockfile.

## Decisions to make before step 2
1. **Bundle identifier.** `capacitor.config.json` has the placeholder `app.abcly.learn`. Use a reverse-domain you own, change `appId` before `cap add ios`, and never change it after release. The script prints a reminder while the placeholder is in use.
2. **Apple team.** Needed from step 5 onward.
3. **Capacitor version.** The script installs `@capacitor/core`, `@capacitor/cli` and `@capacitor/ios` with `--save-exact`. Commit `package.json` and `package-lock.json` afterwards; without the lockfile the build is not reproducible.

## What the script does
`prepare`: runs `npm test`; installs Capacitor once; builds `dist/` (`npm run native:prepare`); runs `npx cap add ios` if `ios/` is absent; `npm run native:configure` (Info.plist: microphone reason, orientations, no encryption exemption prompt, forbidden permission keys removed; privacy manifest, 1024 icon, launch image); `npx cap sync ios`; `npm run ios:check` (file checks only).
`simulator`: `xcodebuild` for the Simulator with signing off, then installs, launches and screenshots on the first available iPhone simulator (or `SIM_NAME`).
`archive`: Release archive with automatic signing for `TEAM_ID`, then export for App Store Connect.
Real tool output for every step is written to `native-reports/` (git-ignored). Attach those logs to any claim that a build passed.

## Expected first-run problems
| Symptom | Likely cause and fix |
|---|---|
| `xcode-select: error` / no `xcodebuild` | Install Xcode, open it once to accept the licence, `sudo xcode-select -s /Applications/Xcode.app` |
| No iPhone simulator found | Xcode > Settings > Components: download an iOS Simulator runtime |
| `ios:check` fails "bundled web app is the current dist/ build" | `npm run native:prepare && npx cap sync ios` again after any web change |
| Signing error on archive | Wrong `TEAM_ID`, or the bundle id is already registered to another team |
| Upload rejected for SDK version | Older Xcode than Apple's current minimum (see above) |
| Missing privacy manifest warning | `PrivacyInfo.xcprivacy` must be in the App target's Copy Bundle Resources (Xcode > target > Build Phases) |
| Blank white screen on device | Open Safari > Develop > the device > the web view and read the console; most likely a file missing from `dist/` |

## What a successful run proves, and what it does not
A green `simulator` stage proves the project compiles and launches on a Simulator. It does not prove: correct behaviour on a device, Apple Pencil feel, VoiceOver, performance on an older iPhone, App Store acceptance, or that the checklist passed. Record each of those separately.
