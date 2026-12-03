# Known issues and blockers
**Blocked on people or accounts**
- Handwriting: 0 of 178 characters have educator-approved stroke data. Until reviewed, the app shows tracing guides without claiming correct stroke order. Never invent stroke data.
- Translations (te/hi/ar) are machine/developer drafts; no native review recorded. Word lists are drafts.
- iOS: Capacitor setup prepared (IOS_SETUP.md) but no Xcode project generated or run. No Android project, signing, App Store Connect, IAP, or real-device testing. Needs Xcode on macOS and an Apple Developer account; this environment is Linux without them.
- Accounts, cloud sync, payments are not built. Supabase never run against a real project.
- GitHub workflows (`.github/workflows`) have never executed.
- Privacy policy/terms need legal review; terms of use not written.
- Audio: device speech voices only; quality varies and is unverified. Recorded native audio not sourced.

**Product limits**
- Time limit per child (see SECURITY.md). Data lives only in the browser; clearing site data loses it (backup export exists).
- Tested only in headless Chromium. Safari/iOS WebView, Firefox, real touch hardware untested.
- Accessibility: keyboard/focus/contrast considered, but no screen-reader (VoiceOver/TalkBack) testing done.
