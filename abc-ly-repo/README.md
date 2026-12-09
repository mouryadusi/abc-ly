# ABC LY
Multilingual alphabet learning and handwriting for children (English, Telugu, Hindi, Arabic; the interface is available in all four, Arabic right-to-left). Local-only web app: no accounts, no tracking, no network calls after load.

**Status: NOT ready for store submission.** See `docs/LAUNCH_CHECKLIST.md` and `docs/KNOWN_ISSUES.md`. Nothing here has been run on a real device, and there is no iOS or Android project yet.

## Run
    cd abc-ly-repo
    node scripts/serve.mjs        # then open http://127.0.0.1:8080/web/index.html (ES modules need http, not file://)
    npm run build                 # production-style bundle in dist/ (content gates + service-worker precache)

## Test
    npm test                      # unit tests (Node 22 or later, no install step: the project has no dependencies)
    npm run test:e2e              # browser checks in headless Chromium (needs Playwright installed globally or PLAYWRIGHT_PATH set)
    npm run db:test               # SQL isolation + privilege checks (needs a local PostgreSQL; not Supabase)
    npm run strokes:check         # stroke files obey the policy
    npm run release:check         # lists every open launch item (currently non-zero by design)

## Verify a source ZIP
    node scripts/verify-source-zip.mjs path/to/abc-ly-source.zip   # extracts to a fresh directory, checks for secrets/build output, runs unit tests and the build there

Current counts and results are in `docs/TESTING.md` and `docs/RELEASE_GATES.md`; no store readiness is claimed.

## iOS
Capacitor setup is prepared but not yet built; see `docs/IOS_SETUP.md`, `docs/IOS_QA_REPORT.md` and `docs/BLOCKERS.md`.

## Languages
107 target languages are catalogued; 4 have lesson content, all unverified previews; none are fully supported. See `docs/GLOBAL_LANGUAGE_SUPPORT.md`. `npm run languages:report` regenerates `web/coverage.html`.

## Layout
`content/` language data and authored stroke data · `src/` pure logic (content validation, stroke engine, learning, progress, controls, i18n) · `web/` the app (`js/screens`, `js/art`, `css`, bundled OFL fonts) · `supabase/` migrations and SQL tests (never run against Supabase) · `scripts/` build, serve, tooling · `docs/`.

Educators: `web/stroke-author.html` is the two-person stroke review tool (`docs/STROKE_DATA_POLICY.md`). Translators: `docs/I18N_REVIEW.md`.
