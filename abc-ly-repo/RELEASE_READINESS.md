# Release readiness — 6 Dec 2026

> 6 Dec: a TestFlight build showed a white screen. A likely root cause is fixed in source and covered by emulation tests, but **not yet confirmed on an iPhone or Simulator**; see `docs/IOS_WHITE_SCREEN_DIAGNOSIS.md`. Levels C and F below are unchanged by this: the owner has archived and uploaded builds on their own Mac, but no passing device run has been reported to me.

**Verdict: NOT READY for any store release.** Each level below is reported on its own; there is no overall percentage. Level G is the ceiling until external requirements are done.

| Level | Meaning | Status | Evidence / what is missing |
|---|---|---|---|
| A | Implementation completed | **Partial** | The web/hybrid app, educator tool, storage recovery, diagnostics, review-package generators, release pipeline and native configuration scripts are implemented. **Not implemented:** iOS and Android projects (cannot be generated here), accounts, Supabase integration, cloud sync, subscriptions/purchases, Apple/Google sign-in, a keyboard/switch path for the writing stages, screen-reader announcements in games, Keychain/Keystore storage |
| B | Automated tests passed | **Yes, for what exists** | Node 214/214; headless Chromium 668 checks, 14 suites; local PostgreSQL checks; reproducible build. These say nothing about devices, Safari, screen readers or Supabase |
| C | Real-device testing completed | **No** | No simulator or device run of any kind. `docs/REAL_DEVICE_QA_CHECKLIST.md` is empty |
| D | Production configuration completed | **Partial** | Reproducible web build, manifest, deterministic ZIP, secret scan, CI file. No hosting/HTTPS, no real bundle id, no signing, no store accounts, no lockfile because there are no dependencies yet (Capacitor will add some) |
| E | Security and privacy independently verified | **No** | Self-review plus an AI read-only audit (`SECURITY_AUDIT_2026-12-04.md`); no human or third-party review; no legal review |
| F | Native release builds generated | **No** | No `ios/`, no `android/`, no archive. Mac and Android procedures are written and their file checks tested on stand-ins only (`MAC_XCODE_EXECUTION_PACKAGE.md`, `ANDROID_SETUP.md`) |
| G | Store submission package prepared | **Partial** | Draft metadata, privacy notice, terms, child-privacy assessment, accessibility report, review notes. Missing: screenshots from a real build, hosted privacy/support URLs, age-rating submission, legal review, verified privacy label |
| H | Store approval obtained | **No** | Nothing submitted |

## Content approvals (all pending, none claimed)
| Item | Status |
|---|---|
| Educator approval of letter inventories | 0 of 4 languages |
| Educator approval of stroke sets | 0 of 178 (`strokes:check`: 0 sets shipped) |
| Native-speaker review of te, hi, ar interface text | none; AI-written drafts. Review packages: `npm run review:packages` |
| Languages with any lessons | 4 of 107; all labelled preview/planned, none "fully supported" |

## Known high-impact gaps
See `docs/KNOWN_LIMITATIONS.md` and `docs/SECURITY_AUDIT_2026-12-04.md`. The PIN and time limit are family speed bumps, not security. Accessibility has only automated DOM checks. Findings 10 and 11 of the 4 Dec audit are open, and 19 is only partly fixed (PIN pause escalates; the hash is still offline-brute-forceable).

## What I cannot say
That the app builds on iOS or Android, runs on a device, passes VoiceOver, is legally compliant, is educationally validated, or is ready to submit.
