# QA report (this development round)
Executed here: 124 unit tests, 522 browser checks (headless Chromium; prototype 12, author 23, design system 16, app 83, i18n 16, i18n-screens 304, features 53, offline 15), 22+11 SQL checks on local PostgreSQL 16. All passed on the last run. Not executed: any device, Safari, Supabase, GitHub Actions.

**Defects found and fixed**
- Original app: "Erase everything" confirm never worked (shared `data-act="erase"` with the eraser tool).
- `#welcome` and Back button allowed adding children without the parent gate.
- Microphone prompt answered after leaving re-opened the parent area, could create two recorders; late PIN checks could pull the screen back.
- Pre-0003 SQL granted excess privileges (TRUNCATE etc.), fixed in migration 0003.

**Tests changed (disclosed):** stroke fixtures now need a matching font frame; `rls_isolation.sql` accepts "permission denied" as well as zero rows; app e2e onboarding became multi-step and the capital-I drawing uses three strokes; author e2e rewritten for the two-person review flow.
