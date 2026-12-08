# Security and privacy re-audit — 4 Dec 2026

Scope: web/hybrid app source at the commit after d7160b5. Method: an independent read-only review by a separate reviewer (an AI agent that had not seen the earlier work, so a different read from mine, **not** a human or third-party security audit), plus my own reproduction of each claim. **No penetration test by an independent person has happened. Nothing here is a certification.** Earlier findings: `SECURITY_AUDIT_2026-12-02.md`.

## Findings and what was done
| # | Finding | Severity (my rating) | Status |
|---|---|---|---|
| 1 | Two tabs or windows overwrote each other's saved data (a new PIN, a deleted child, erased data, minutes played could be undone by a stale tab; used time could be rolled back) | High | **Fixed.** Saves carry a revision; a stale tab is refused and reloads; `storage` events refresh other tabs. Tests: unit (store) and browser (`security.e2e.cjs`). Not tested: two native windows on iPad |
| 2 | `#constructor` / `#toString` in the URL counted as a route and stopped the time limit counting | High (only where the URL bar is visible) | **Fixed** (`Object.hasOwn`). Browser test |
| 3 | A started "Forgot PIN" stayed armed for ever; Back did not cancel it | Medium | **Fixed.** Back cancels; a finished wait expires after 30 minutes. Unit tests. Still true: a child who starts the reset, waits 10 minutes and answers the sum can remove the PIN within the 30-minute window. This is a speed bump, not security |
| 4 | Grown-ups area never re-locked | Medium | **Fixed** for backgrounding and 5 minutes idle. Browser test for backgrounding; the idle timer is not tested in a browser. Still true: an adult who leaves the area open and hands over the device within the 5 minutes |
| 5 | Repeated taps on Check pushed a letter's next review 30 days away | Medium (learning) | **Fixed** for the revision schedule (a pass only climbs a box when the letter is due). Not changed: "mastered" counts two self-graded "I wrote it" taps, so a child can reach it quickly. Documented |
| 6 | The educator "AI name" check refused real names like "Aisha" and missed "GPT-5 model" as a reviewer | Medium | **Fixed** (whole words, author and reviewer checked separately). Unit tests. A name check cannot stop a person typing a false human name; real approval still depends on a real person |
| 7 | Imported educator files could inject markup via status/version | Low (CSP blocks script) | **Fixed** (escaped and validated) |
| 8 | Service worker updates could lag | Medium | **Partly fixed** (`updateViaCache: 'none'`). There is still no "update available" prompt; a new release waits until the app is closed. Not tested in a browser |
| 9 | Blocked storage left the app on the loading skeleton | Medium | **Fixed** (runs from memory, progress is not kept; browser test). No notice is shown to the user yet |
| 10 | Writing stages need a pointer; keyboard/switch users cannot proceed | Medium (accessibility) | **Partly fixed (8 Dec).** The writing pad is now a keyboard pen (arrow keys, Space lowers/lifts, Escape lifts) with announcements and 14 browser checks. **Not verified** with VoiceOver, TalkBack or Switch Control; those need a device. Strokes drawn this way go through the same coverage and stroke-template checks, so they can pass or fail like any other. |
| 11 | Game answers are not announced to screen readers; focus jumps | Medium (accessibility) | **Partly fixed (8 Dec).** After an answer the page keeps its scroll position and focus moves to the result line, which is a live status region (tested in Chromium). **Not verified** with a screen reader on a device. |
| 12 | Educator import silently replaced the saved draft | Low | **Fixed** (asks first; browser test) |
| 13 | Stale storage notice after "Erase everything" | Low | **Fixed** |
| 14 | Names could contain invisible or direction-changing characters, and look-alike names | Low | **Fixed** (refused; NFC comparison). Unit tests incl. Telugu, Hindi, Arabic names |
| 15 | Diagnostic redaction was case-sensitive | Low | **Fixed**. Remaining: one-letter names are not redacted; the download file name contains the child's name (the parent's own device) |
| 16 | Content files were not strictly validated (`code`, `font`, `speechLang` end up in HTML attributes) | Low (shipped content only) | **Fixed** (format checks) |
| 17 | Memory game can stick after Back/Forward within 900 ms | Low | **Fixed** (5 Dec). Browser test fails without the fix |
| 18 | Release script allowed a dirty tree | Low | **Fixed** (refuses unless `ALLOW_DIRTY_RELEASE=1`) |
| 19 | PIN throttle is 5 tries per 30 s with no escalation; `window.__t.state()` exposes state (incl. the PIN hash) to any script on the page | Low-Medium | **Partly fixed** (5 Dec): each round of five wrong tries now doubles the pause up to 1 hour (unit test). **Fixed (8 Dec):** `window.__t` now exists only in a browser on localhost / 127.0.0.1, never in the installed app (tested). PBKDF2 cost raised from 120,000 to 600,000 iterations; older PINs are upgraded in place after the next correct entry (unit test). The hash can be brute-forced offline by anyone who can read device storage (4-6 digits). A native build should keep the PIN verifier in the iOS Keychain/Android Keystore (not done) |
| 20 | Microphone stream could stay open if the recorder failed to start | Low | **Fixed** |

## Residual risks (not fixed, must be disclosed)
- The PIN and the sum gate are not security boundaries: anyone with access to the device's storage, the web inspector or a rooted/jailbroken device can read or change data.
- The daily limit uses the device clock. Moving the clock forward ends a day early; backward gives more time. The PIN recovery wait is clamped; the time limit is not.
- Data is unencrypted web storage. iOS/Android file protection and OS backups apply. `allowBackup` is set off for Android by the configure script (unverified on a device); iOS backup behaviour is unverified.
- No third-party code, analytics, ads or network calls exist in the app, so there is no third-party SDK to review. Dependencies: none. A native build adds Capacitor; its version and advisories must be checked when it is installed.
- No dependency vulnerability scanner was run (nothing to scan; the check is `release.mjs`'s "no dependencies" rule).
- Secret scanning is a pattern check (`scripts/release.mjs`), not a full scanner.
