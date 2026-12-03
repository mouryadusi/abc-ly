# Architecture
Vanilla ES modules, no framework and no runtime dependencies. Pure logic lives in `src/` and is unit-tested in Node; `web/js` is a thin UI layer over it.

- **State:** one object persisted to localStorage (`src/progress/store.js`), versioned, validated on load, with JSON backup/restore (`backup.js`). Pronunciation recordings are kept separately in IndexedDB on the device.
- **Routing:** hash routes in `web/js/app.js`. Parent area (`parent`, `add`) sits behind a gate (`screens/gate.js`); child routes redirect to a break screen when the daily limit is reached (`src/controls`).
- **Learning:** `src/learning` (journey, spaced repetition, games, rewards, achievements). Handwriting: `src/engine/strokes.js` scores a drawn path against authored strokes; `web/js/writing.js` runs the four stages (watch, trace, guided, free). Only strokes with two-person approval and a matching font frame are used.
- **i18n:** `src/i18n`; all screens in en/te/hi/ar; draft status tracked in `review.json`.
- **Offline:** `web/sw.js` precaches the file list from `scripts/precache.mjs` (versioned cache in builds, network-first in dev).
- **Backend:** `supabase/migrations` define a schema with RLS. The app does not talk to it yet.
- **Not built:** accounts, cloud sync, payments, native shell (Capacitor/Swift).
