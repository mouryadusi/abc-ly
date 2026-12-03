# Educator content approval report (3 Dec 2026)

**Approved content: none.** No person qualified to approve has reviewed any content in this project. The software never approves anything itself.

| Item | Approved | Notes |
|---|---|---|
| Stroke sets (en, te, hi, ar) | 0 of 178 letters | `npm run strokes:check` reports 0 sets in every language. Approval needs a reviewer who is not the author, a date, a content hash and a frame check. |
| Letter inventories | 0 | The educator tool (`/educator.html`) can create, edit, submit, review and approve them; none has been through that process. |
| Example words | 0 | Written as drafts. |
| Interface translations (4 learning-preview languages) | 0 native-speaker reviews | AI-written drafts. All other catalog languages have no translations. |

## What the tooling enforces (tested)
- Draft, in-review, approved; every edit returns the inventory to draft and bumps its version.
- Reviewer must differ from the author and match the assigned reviewer; names that identify an AI are rejected.
- A composed unit needs its components and kind. Export carries a SHA-256 integrity value; import verifies it.
- Approval history is kept with the file.

## What is still needed
Qualified educators and native speakers to review each language's letters, groups, stroke order, words and wording. Until then, languages stay "planned" or "learning-preview".
