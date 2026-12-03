# Content authoring and approval

Two things are authored and approved separately, each by people, never by the software or an AI:
1. the **character inventory** of a language (what a learner studies), and
2. the **stroke data** of each character (how it is written).

## 1. Inventory
`npm run lang:new -- ta` creates `content/drafts/ta/inventory.json` (empty, from the catalog's script and direction) and an empty `strokes.json`.
An educator fills in `groups[].characters[]` from a **cited source** (`source.title`, `publisher`, optional url and year).

Each character: `ch` (NFC text), `kind` (vowel, consonant, vowel-sign, conjunct, letter, digit, syllable, character, mark). A unit made of several code points
(a conjunct, a syllable) must list `components` and be a conjunct or syllable. A handwriting unit is not a code point, so the educator decides what counts as one.
`npm run lang:status` shows every language's stage; `-- --check` validates drafts.

Approval (`src/content/inventory.js`) requires: a non-empty inventory, a source, an author and a **different** reviewer, neither an AI, a date, and a hash
of the groups that must still match (any later edit un-approves it), and all validation errors fixed. There is no UI for approval yet: the reviewer edits
the `review` block by hand (hash printed by `node -e` helper in `docs/TRANSLATION_WORKFLOW.md` terms) and the tests check it.

## 2. Strokes
Unchanged: the stroke authoring tool (`web/stroke-author.html`, `npm run strokes:add`) with two-person review, frame check and content hash. See `STROKE_DATA_POLICY.md`.
Coverage: `npm run strokes:check`, `docs/REVIEW_QUEUE_te.md` (queue per language).

## 3. Pipeline per new language
catalog entry -> interface strings (draft, then reviewed per `TRANSLATION_WORKFLOW.md`) -> fonts and licence -> inventory approved -> strokes approved -> word list reviewed ->
`content/<tag>.json` and registration in the app. The coverage dashboard changes only when files exist. Today: 4 languages have lessons, 0 inventories or strokes are approved.

## Not built
An approval screen for inventories; a shared review queue for many educators; accounts for reviewers. Approvals are recorded in files committed to Git, so the Git history is the audit trail.


## Educator tool (added 3 Dec 2026)
`/educator.html` (served with the app, also in the build) edits an inventory without touching JSON: language and source, letters and groups (including composed units with components), checks, submit for review, assign a reviewer, approve or request changes, download, and load a previous file. Work autosaves in the browser (`abcly:educator:<tag>`), and the file it exports carries a SHA-256 integrity value that import verifies.
It cannot make a person qualified: the approver must be a human who is not the author. The older "edit the review block by hand" instructions above remain only as a fallback. Nothing has been approved yet (see `EDUCATOR_APPROVAL_REPORT.md`).
