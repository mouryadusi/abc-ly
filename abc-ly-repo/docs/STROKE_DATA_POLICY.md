# Stroke data policy
- Stroke sets live in `content/strokes/<lang>.json`. A set is **production-ready** only if `source.kind = "authored"`, it cites a `reference`, and a named `reviewedBy` educator signed it off (`isProductionReady`).
- `test-fixture` data exists only in tests and is rejected as production data.
- **Telugu: 0 of 52 characters have stroke data today.** Next step: obtain a citable Telugu handwriting reference (school primer or similar) and a Telugu teacher to review, then author vowels first, consonants second. Until then the app must keep using font-glyph tracing and "coverage-only" checking, and must say so.
- The evaluator checks stroke count, order, start point, direction and path adherence. It does not recognise characters. Tolerances (start 15, path 12 on a 100×100 box) are provisional and need tuning with real children's writing.

## Pipeline (built 29 Nov 2026)
1. Educator draws strokes in `web/stroke-author.html` (order and direction matter), enters a citable reference and their name, exports JSON.
2. Add the set to `content/strokes/<lang>.json`.
3. `npm run strokes:check` must pass. It rejects fixtures, unknown characters, duplicates, blank reference or reviewer, and wrong writing direction.
4. `npm run strokes:queue` refreshes `docs/REVIEW_QUEUE_te.md`.
The tool cannot verify that the named reviewer really reviewed the data. That trust is a human process, so keep the review record outside the code too.

## Candidate Telugu references (found by web search, NOT opened or verified for stroke order)
- CIIL / NCERT "Telugu Primer": https://www.ciil.gov.in/primers/Telugu_Primer.pdf
- A "Telugu Alphabet Workbook" PDF linked from a blog: http://www.mainetelugu.com/telugu/Telugu_Alphabet_Workbook.pdf
- Basic Telugu open textbook with writing activities: https://openbooks.lib.msu.edu/basictelugu/chapter/1-1/
A paper found on Scribd says Telugu stroke order is not uniform (some clockwise, some counter-clockwise), so data must come from a reviewed source per letter. Sources also disagree on letter counts (52, 56 and 60 appear), which is why `content/te.json` keeps conjuncts separate and marks the grouping unreviewed.
