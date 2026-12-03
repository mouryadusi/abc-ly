# iOS phase QA report (2026-12-02)

Honest scope: this phase prepared the web app and repository for a Capacitor iOS build. **No iOS binary, Xcode project,
Simulator run or device test exists.** Nothing in this report is evidence that the app works on an iPhone or iPad.

## Verified on Linux (headless Chromium, Node 22, local PostgreSQL 16)
| Area | Result |
|---|---|
| Unit/integration tests (`npm test`) | 133 pass (124 before this phase, 9 new in `test/native.test.mjs`) |
| Browser tests (`npm run test:e2e`) | see "Final run" below |
| Native-shell stand-in (`test/native.e2e.cjs`) | With `window.Capacitor` injected: app starts, no script errors, service worker not registered; plain browser still registers it. This is a simulation, not WKWebView. |
| Info.plist configuration | Tested against a fixture written from the Capacitor template's layout: adds microphone reason, orientations, encryption flag; removes camera/location/contacts/photos/Bluetooth/Face ID/tracking keys; idempotent; refuses unknown shapes. Not yet run against the real generated plist. |
| App icon | 1024x1024, RGB, no alpha (App Store requirement), checked by test |
| Privacy manifest | No tracking, no collected data, no required-reason APIs declared by app code. Needs confirmation in Xcode's privacy report. |
| Web app permissions | Microphone requested in one place only (parent voice recording); no geolocation, camera, contacts, sharing or notification code |

## Fixes in this phase
- **Gate bypass: Back button / `#welcome`.** After first setup, a child could press Back or open `#welcome` and reach setup, then create profiles without the grown-up gate. Now redirects home. Existed in the original app.
- **Gate bypass: slow microphone prompt.** If the grown-up left while the permission prompt was open, recording started on a child screen and the dashboard rendered over it, and a double tap opened two recorders. Now one request at a time, recording only starts if the same letter is still on the parent screen, and the microphone is released otherwise.
- **Late renders over child screens.** Saving a PIN, importing a backup or deleting a clip after the grown-up had left could draw the parent dashboard over a child screen. The dashboard now renders only while the gate is open and the parent route is showing. Same protection when a PIN check finishes after leaving.
- 4 new checks in `features.e2e.cjs` cover these (they fail without the fixes; confirmed).
- Earlier in the project: the "Erase everything" button never worked in the original app (it shared its handler name with the eraser tool). Fixed.

## Known design limits (disclosed, unchanged)
- Daily time limit is per child; the break screen lets a sibling be chosen. "Forgot PIN" is answered with a multiplication question and removes the PIN. Both are child barriers, not security against a determined older child.
- Child data is local to the device; no accounts or sync exist.

## Not done / not possible here
See `BLOCKERS.md`.

## Final run (Linux, 2026-12-02)
- `npm test`: 133 pass, 0 fail.
- `npm run test:e2e` (headless Chromium): 12 + 23 + 16 + 83 + 16 + 304 + 53 + 15 + 4 = 526 pass, 0 fail (baseline at project start: 295).
- `npm run db:test`: all pass on local PostgreSQL 16 (not Supabase).
- `npm run strokes:check`: ok for en, hi, te, ar (0 approved stroke sets, as expected).
- Not run: anything on macOS, Xcode, Simulator, device, Safari or WKWebView.
