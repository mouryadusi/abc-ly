# Known limitations (4 Dec 2026)
- No Xcode project or Android project exists; nothing was built natively; no simulator or device testing.
- No educator approved any stroke set (0/178) or inventory; no native speaker reviewed any translation; translations are AI drafts. Only 4 of 107 catalog languages have any lessons.
- No accounts, backend or payments (deliberate for 1.0: offline-first).
- PIN is weak against someone with storage access; time limits depend on the device clock (PIN recovery wait is clamped).
- Storage is unencrypted web storage; iOS Keychain is not used.
- Cold start 3.3 s under throttled lab conditions, dominated by sequential ES-module loading; no bundler (a build tool could not be added offline). Real-device performance unmeasured.
- No App Store screenshots, listing text approvals, age-rating submission, signing, archive or upload.
- Privacy policy and terms are unreviewed drafts.

## Added 4 Dec 2026
- Writing stages need a pointer (finger, pen or mouse); there is no keyboard or switch-control path.
- Game answers are not announced to screen readers; focus moves on each answer.
- No "update available" prompt for the web version; the service worker updates when the app is closed.
- With storage blocked by the browser the app runs from memory and progress is lost on close, with no notice yet.
- PIN pause escalates (30 s doubling to 1 h), but a 4-6 digit PIN hash is still brute-forceable offline.
- "Mastered" counts two self-graded "I wrote it" taps.
- The PIN verifier is not in the iOS Keychain / Android Keystore.
- First-visit download is about 914 KB uncompressed (about 680 KB if the host compresses), of which about 480 KB are Telugu, Hindi and Arabic fonts fetched as soon as their text appears. In the native app these files are local.
- No Android or iOS project exists; the Mac and Android scripts have never run.

## Added 7 Dec (learning rebuild)
- No native-speaker audio exists. Device voices are unverified and a letter's sound is silent until a grown-up records it.
- Word lists are unreviewed drafts. Missing letter uses 25 / 28 / 21 / 27 words (en / hi / te / ar); only the first letter of a word is hidden.
- 103 of 107 languages are planned; nothing is translated or learnable for them. No language is above content-available.
- Not verified on WKWebView, iPhone or iPad: audio, voices, Arabic shaping, touch and scrolling. Browser tests use Chromium.
- Not done this round: a full redesign of every screen, keyboard path for writing stages, screen-reader announcements in games, tracing feedback changes, dynamic language-module loading for languages beyond the four.
