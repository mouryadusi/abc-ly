# Real-device QA checklist

Nothing below has been done. Every box is empty on purpose. Record results with device model, OS version, build number, date and tester name. Use the columns: **Sim** = iOS Simulator, **Dev** = physical device. Android: use the same list on a real phone and tablet.
Test devices to cover: one small, older iPhone (the oldest the app supports), one current iPhone, one iPad (with Apple Pencil if available), and one Android phone.

## A. Install and first run
- [ ] Fresh install opens to the welcome screen, no crash (Sim / Dev)
- [ ] Cold start time on the oldest device, timed with a stopwatch: ___ s (lab figure to compare: 3.0 s throttled, not a device number)
- [ ] Airplane mode on first launch: all four languages load, lessons work
- [ ] Upgrade over an older build keeps children, progress, PIN and prefs
- [ ] Delete app and reinstall: data is gone (and no iCloud backup restored it, if backups are off)

## B. Child journey (ages 3-4, 5-6, 7-8)
- [ ] Create a child, choose language, reach home; app language chooser works in en/te/hi/ar
- [ ] Discover > Trace > Guided > From memory on one letter in each language
- [ ] A 3-4 year old can start a lesson without reading (icons, voice)
- [ ] Each game opens, can be completed, and has a clear way out
- [ ] Stars, stickers, revision queue update correctly after practice
- [ ] Daily limit: playing stops at the limit; the break screen cannot be bypassed by the back swipe, app switching or a URL

## C. Writing canvas
- [ ] Finger drawing is smooth; page does not scroll or bounce while drawing
- [ ] Apple Pencil draws with finger and palm resting on the screen (palm rejection acceptable)
- [ ] No text selection, magnifier or callout popups while drawing
- [ ] Undo, redo, erase, clear and retry work; strokes survive rotation
- [ ] Honest wording: results say what was covered, never "recognised"

## D. Languages and scripts
- [ ] Telugu, Hindi, Arabic text shows with the bundled fonts everywhere (no boxes, no fallback fonts in letters)
- [ ] Arabic: layout mirrors; letters join correctly; letter forms (initial/medial/final) match a printed reference; numbers and Latin text order correctly
- [ ] Hindi and Telugu: conjuncts and vowel signs are in the right place
- [ ] Spoken letter: voice present or the app says none is installed (Sim / Dev, each language)
- [ ] Switching language keeps the screen and does not lose progress

## E. Parent area and privacy
- [ ] Gate asks a sum or the PIN; PIN is hidden while typed; five wrong tries pause it
- [ ] Gate cannot be skipped: back swipe, app switcher, rotating, deep link, killing and reopening
- [ ] Area locks after the app is backgrounded and after 5 minutes idle
- [ ] Forgot PIN: 10-minute wait; Back cancels; after 30 more minutes it expires
- [ ] Microphone prompt appears only when recording starts; denial shows a clear message; recording plays back; no mic indicator remains after stopping
- [ ] Export one child gives only that child; backup and restore round-trips; corrupt file is refused with a message
- [ ] Delete a child and Erase everything remove data (check storage afterwards if you can)
- [ ] No network traffic: use a proxy or Settings > Privacy > App Privacy Report for 7 days; expect none

## F. Reliability
- [ ] Kill the app mid-lesson and reopen: progress kept
- [ ] Low storage: app shows a saving problem, not silent loss
- [ ] Two windows or Split View with the app twice (iPad): no data overwritten
- [ ] Incoming call, notification, rotation, low-power mode, Dark mode: no broken layout

## G. Accessibility (real assistive technology)
- [ ] VoiceOver: every control named, logical order, game answers announced, no trap (iPhone and iPad)
- [ ] Dynamic Type at largest sizes: no clipped or overlapping text
- [ ] Reduce Motion on: no large animations
- [ ] Switch Control or keyboard: lessons that need drawing offer another way (known gap: they do not)
- [ ] Contrast in Light and Dark; touch targets at least 44 pt

## H. Performance and battery
- [ ] Instruments (Time Profiler, Allocations) during a lesson on the oldest device: no hitches > 100 ms, memory stable
- [ ] 10 minutes of tracing: device not hot; battery drop recorded: ___ %

## I. Store readiness (needs the real build)
- [ ] Screenshots taken from the app on each required device size
- [ ] Privacy label answers match the App Privacy Report result
- [ ] Parental gate sits in front of anything that leaves the app (the app has no external links today; confirm)
- [ ] TestFlight build installs on a tester's device
