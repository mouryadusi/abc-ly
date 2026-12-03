# Translation workflow

## Statuses
`not-translated` -> `machine-draft` -> `human-translated` -> `native-reviewed` -> `educationally-reviewed` -> `approved`

Rules enforced by `src/i18n/workflow.js` and `test/languages.test.mjs`:
- One rung at a time; no skipping.
- Each step needs a named person, their role (`translator`, `native-reviewer`, `educator`, `approver`) and a date.
- A machine or AI can never confirm anything. Names starting with "AI", "model", "machine", "Claude", "GPT" and the role `machine` are refused.
- A reviewer cannot review their own translation.
- The history of every step is kept and must match the final status.

## Where records live
- `src/i18n/review.json`: language-level status. Today te, hi, ar are `draft` (written by an AI model), en is `source`. Nobody is recorded as reviewer.
- `content/i18n/ledger.json`: optional per-string records, keyed `lang:key`, with status, author, context, `maxChars` (checked against the real string) and history. Empty today.

## Per-string fields
Source text (English string), target language, translation, status, reviewer, history, context (note for the translator), character limit (`maxChars`).
The source and translation live in `strings*.js` so the app and tests read one place; the ledger adds review facts.

## Steps for a new language
1. A translator produces the draft; add it to the strings files (the tests will list missing keys, wrong script and placeholder mismatches).
2. Record `human-translated` in the ledger when a person did the work. Until then it stays `machine-draft`.
3. A native speaker who did not translate reviews on a device in the real UI (checklist in `I18N_REVIEW.md`) and the step is recorded.
4. An educator reviews the educational terms; an approver signs off. Only `approved` strings may be called production-ready in the language's `review.json` entry, and only when the whole language reaches it.

## Current honesty statement
Machine- or AI-written translations are marked `draft` and shown as unverified. No language has a native reviewer.
