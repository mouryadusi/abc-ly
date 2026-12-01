# ABC LY
Multilingual alphabet learning and handwriting for children. See `docs/PROGRESS.md` for what is verified and what is not.
## Run the tests (needs Node 18+)
    cd abc-ly-repo
    npm test          # content + stroke-engine tests
    npm run strokes:check   # stroke files obey the policy
    npm run strokes:queue   # refresh docs/REVIEW_QUEUE_te.md
    npm run coverage  # shows how many characters have authored stroke data (currently 0)
Open `web/prototype.html` in a browser to try the current learning app.
## Layout
`content/` language data (JSON, separate from code) · `content/strokes/` authored stroke data · `src/content` validation · `src/engine` stroke evaluation · `supabase/migrations` database · `docs/` · `web/` prototype

Educators: open `web/stroke-author.html` to author stroke data. Audit and test status: `docs/AUDIT_2026-11-29.md`, `docs/TESTING.md`.

## Run the app
`node scripts/serve.mjs` then open http://127.0.0.1:8080/web/index.html (ES modules need http, not file://). Tests: `npm test` (unit) and `npm run test:e2e` (needs Playwright and Chromium).
