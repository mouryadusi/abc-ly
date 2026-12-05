# Backend and authentication assessment (2026-12-02)

Question: how close is ABC LY to having accounts, sync and payments? **Answer: the database design is reasonable and tested
locally; none of the application side exists, and no real Supabase project has ever been used.**

## What exists
| Item | State | Evidence |
|---|---|---|
| Tables: children, progress, handwriting_attempts, entitlements, billing_events, consent_records | Written | `supabase/migrations/0001-0003` |
| Row-level security on every table; parents can only touch their own rows; billing_events has no client policy | Written | `supabase/tests/rls_isolation.sql` (4 cross-account attempts rejected) |
| Privileges revoked from anon/authenticated beyond need; TRUNCATE removed | Written | `supabase/tests/privileges.sql` (11 checks) |
| 8-child cap, race-safe (advisory lock) | Written | tested |
| Local PostgreSQL 16 tests with a stand-in for Supabase's `auth` schema | Pass | `npm run db:test` |

## What does not exist
1. **No auth client.** No sign-up, sign-in, sign-out, session refresh, password reset, email verification or account deletion code. Nothing calls Supabase.
2. **No sync.** The app stores everything locally (schema v2). There is no merge, conflict or offline-queue code. The local shape and the SQL differ in places (for example local progress is per language and character).
3. **No server code.** Receipt verification, App Store Server Notifications, Google Play RTDN, account deletion and consent webhooks all need Edge Functions or a server. None written.
4. **No tested Supabase.** The RLS tests ran against a stand-in. Behaviour of `auth.uid()`, JWT claims, PostgREST role switching and Supabase's default grants must be re-tested on a real project.
5. **No consent flow.** `consent_records` exists, but the app has no parental-consent screen, and COPPA/GDPR-K requirements for a child-directed service have had no legal review.
6. **No data export or deletion API** for a cloud account (GDPR access and erasure).

## Decisions needed from the owner
- Do accounts ship in 1.0 at all? The app works fully offline today and collects no data. Adding accounts makes it a service that collects data from parents of children, which brings consent, privacy-policy, App Store privacy-label and Kids Category obligations. A "no account, device-only" 1.0 is a legitimate and simpler release.
- If yes: Sign in with Apple is required by App Store rules when other third-party sign-in is offered; email-and-password alone does not require it.
- Which region to host data in (affects GDPR).

## Recommended order if accounts are wanted
1. Create a real Supabase project (needs your account); run the migrations; re-run `privileges.sql` and `rls_isolation.sql` against it with two real test users.
2. Parent sign-up with email verification and a consent record; account deletion that removes every row and the auth user.
3. One-way "back up to my account" before two-way sync; define conflict rules (latest write wins per character) and test with two devices.
4. Edge Functions for deletion and, later, purchases. Never put the service-role key in the app.
5. Third-party security and privacy review before launch.

## Not claimed
No backend feature is described as working. The SQL has not run on Supabase.


## Re-review 4 Dec 2026
Decision unchanged: **version 1.0 is offline-first with no accounts and no backend.** Nothing in the app calls a server, so there is no authentication or server authorisation to test. The local Postgres checks (`npm run db:test`) test the Supabase-style schema and row-level-security SQL on a local database only; they prove nothing about a hosted Supabase project, sign-in, sessions, rate limits or webhooks. Accounts, cloud sync and subscriptions are D (not built). If they are added, `CHILD_PRIVACY_ASSESSMENT.md`, the privacy policy and the store privacy label all change, and multi-device conflict handling needs design (the revision counter added on 4 Dec is a single-device guard only).
