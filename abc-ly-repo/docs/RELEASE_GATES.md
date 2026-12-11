# Release gates — status on 2026-12-08 (branch dev-rc1-prep)

Each gate is tracked on its own. A gate is only marked done when its real evidence exists. Documentation alone never closes a gate. **No gate is closed. The app is not store-ready.**

| Gate | Status | Evidence in this repo | What is still missing |
|---|---|---|---|
| A Core implementation | Partial | Alphabet journey for en/te/hi/ar, tracing, Missing Letter, finish screen, parent area, audio service with honest "unavailable" state | Full premium redesign of every screen, cartoon teachers, other subjects, 100+ languages (103 planned, 4 have content) |
| B Automated QA | Passing on Chromium and Node only | 267 unit tests, 950 browser checks (Chromium), 822 bundle checks, local PostgreSQL db:test passing | Nothing runs on WKWebView, Android WebView, or real devices |
| C Accessibility verification | Chromium only | 360px en/ar checks, 40px touch targets, reduced motion, keyboard pen, large text at 200% and 300% (45 checks) | VoiceOver, TalkBack, Switch Control, real Dynamic Type (a feature-gated `font:-apple-system-body` rule is now in the CSS, but whether WKWebView scales with it is unverified), contrast audit by a person |
| D Security and privacy verification | Partial | Security audit doc, PBKDF2 600k PIN with upgrade, no analytics or network calls in the app, test hook gated | PIN is a parental speed bump, not strong authentication (offline guessing possible by anyone who can read device storage). No independent review. Backup/restore and deletion not verified on a device |
| E iOS native build | Not built here | Capacitor config, `ios:check`, white-screen diagnosis | Build on a Mac with Xcode (Build 4), run `npm run ios:check`, archive, test on a device |
| F Android native build | Not built here | `docs/ANDROID_SETUP.md`, `scripts/android-*.mjs` | No Android SDK here. Gradle build, signing, device test |
| G Real-device QA | Not done | Checklist docs | Every item |
| H Human educational and language approvals | Zero approvals | Review packages and the six-level support ladder | Educator and native-speaker review of word lists, letter forms and prompts; letter-sound recordings (licensed) |
| I Legal and store documentation | Drafts only | `store/listing.json` (length-tested), `docs/APP_STORE_METADATA_DRAFT.md`, privacy docs | Qualified legal review (children's privacy, terms, privacy policy), age-rating questionnaires, Play Data Safety form, real screenshots |
| J Store submission and approval | Not started | — | Everything. Nothing has been uploaded or submitted |

## Large text (new in this branch)
`test/textscale.e2e.cjs` raises the root font size to 200% and 300% on a 360px phone and checks nine screens in English and Arabic for sideways scrolling, off-screen controls and clipped button labels. It found real overflow, now fixed with reflowing layouts. This emulates a larger root font in Chromium. It is not iOS Dynamic Type; honouring the system setting in WKWebView is untested.

## Blockers outside the code
- GitHub push fails with 403 from this environment. Nothing is on the remote.
- Mac/Xcode and Android SDK are needed for gates E and F.
- People are needed for gates G, H and I.
