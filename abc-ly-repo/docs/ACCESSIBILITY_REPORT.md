# Accessibility report (4 Dec 2026)
## Tested (automated, headless Chromium, 360 px and desktop) — `test/a11y.e2e.cjs`, 65 checks
Named buttons and inputs, one h1 per screen, page language and direction, logical tab order, visible focus, touch targets, colour contrast of design tokens, reduced-motion handling, dialogs and error messages announced.
## Not tested
VoiceOver, TalkBack, Dynamic Type on iOS, real devices, switch control, Arabic screen reading. No automated tool such as axe was run. **No accessibility conformance is claimed.**

## Added 8 Dec 2026
- **Keyboard pen** on the writing pad (`web/js/writing.js`): Tab reaches it; arrow keys move a visible pen; Space/Enter lowers or lifts it; Shift = bigger steps; Escape lifts. "Pen down" / "Pen up" are announced in an assertive status region; instructions are linked with `aria-describedby`; focus ring uses `:focus-visible`. Tested: `test/keyboard.e2e.cjs` (14 checks, Chromium).
- **Games:** answering no longer jumps the page to the top; focus moves to the result line (`role="status"`). Tested in `test/flow.e2e.cjs`.
- **Reduced motion:** the new star bump and the finish-screen bounce run only when the user has not asked for reduced motion.
- **Not verified:** VoiceOver, TalkBack, Switch Control, Dynamic Type at the largest sizes on a device. These need physical devices; see docs/REAL_DEVICE_QA_CHECKLIST.md.
