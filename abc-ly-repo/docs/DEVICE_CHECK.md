# Device check (run this on a real iPhone or iPad)

Scrolling and touch cannot be verified from this repository's test machine, because it has no iPhone or WKWebView. The app therefore has a built-in **Device check** that runs inside the real web view on the device and reports what it finds.

## How to run it
1. Install the Release build on the device (TestFlight or Xcode).
2. Open **Grown-ups** (pass the gate), scroll to the bottom or tap **Device check** in the section bar, then **Start the check**.
3. Follow the three prompts: swipe up inside the dashed box, swipe the page itself, tap the test button three times.
4. Tap **Show report as text** and send me (or paste) the lines. Each line starts with PASS, WARN, FAIL, INFO or PENDING.

## What it checks
Touch points; that neither the page nor the body has `overflow: hidden`; that the document is the scroller; `viewport-fit=cover` and the real safe-area insets; whether the app is running natively; whether progress is stored durably; how many device voices exist; the root text size (shows whether a larger system text size is applied); Reduce Motion; and three live gestures (inner scroll, page scroll, taps).

## What it cannot tell you
It does not test VoiceOver, keyboard entry, the tracing canvas under a pencil, or every screen. If a swipe works in the box but not on the page, or the reverse, that is the useful finding. A result is only evidence for that one device and iOS version.

Nothing from the check is stored or sent. The report lines are in English because they are for support. Tests: `test/devicecheck.test.mjs` (logic, fault injection), `test/devicecheck.e2e.cjs` (real touch swipes in Chromium only).
