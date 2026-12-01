# ABC LY design system (v0.1, 29 Nov 2026)
Status: **in use.** `web/index.html` (the real app) uses the tokens and components on every screen. `web/prototype.html` still carries its own older styles and is kept only for regression tests. The logo is `web/assets/logo.svg`; icons are one hand-drawn stroke family in the sprite inside `web/index.html`.

## Files
`web/css/tokens.css` (all values) · `web/css/components.css` (button, card, glyph, notice, layout; tokens only) · `web/design-system.html` (specimen) · `test/tokens.test.mjs` · `test/ds.e2e.cjs`.

## Decisions and reasons
- **Palette:** warm paper background, indigo ink for primary actions, saffron as the single highlight. Reason: calm contrast, not a rainbow; saffron on white is only 2.08:1, so saffron is always paired with dark ink text (7.45:1).
- **Gentle feedback:** a miss uses the "retry" amber with a dashed border and a ↻ mark; success uses green with a ✓ mark. Never red, and meaning is never colour alone.
- **Type:** UI in Noto Sans with Telugu, Devanagari and Naskh Arabic fallbacks; Fraunces for Latin brand headings only. **Fonts must be self-hosted** (a remote font request would send a child's IP address to a third party). The font files are **not yet added**, so Telugu, Hindi and Arabic rendering with these fonts is unverified.
- **Space:** 4 px base, eight steps. **Shape:** three radii and two shadows only.
- **Touch targets:** 56 px for child screens, 44 px for parent screens.
- **Motion:** 120 ms and 240 ms; both become 0 under reduced motion.
- **Dark theme:** its own palette, not an inversion. The `prefers-color-scheme` block is tested to match the `data-theme="dark"` block.

## Not done
Logo, app icon, mascot, illustrations, icon family, onboarding and dashboard screens, tablet layouts, loading and empty and error screens, sound design.

Still not done: mascot, illustrations, sound design, self-hosted font files, loading and empty states beyond the home skeleton and badge empty state, tablet-specific polish beyond the writing layout.
