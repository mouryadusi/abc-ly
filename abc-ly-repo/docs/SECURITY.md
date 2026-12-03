# Security (current state)
**Implemented**
- No secrets in the repo; no network calls from the app; CSP meta tag on pages; fonts and assets self-hosted.
- Parent PIN: PBKDF2 hash with salt, lockout after repeated failures. Without a PIN the gate is an arithmetic question, which is a child barrier, not security. The PIN itself can be recovered offline by anyone who can read the device storage (see the audit).
- Gate hardening: Back button and `#welcome` cannot add a child; slow microphone/PIN/file operations cannot re-open the parent area after leaving (tested).
- Imports are size-limited and validated.
- SQL: RLS on all tables, privileges revoked from anon/authenticated where unneeded, 8-child cap enforced with an advisory lock.

- Storage: damaged data is quarantined and the last good copy restored; newer-version data is never overwritten; deleting a child purges the backup copy.
- Forgot PIN needs a 10-minute wait, then a question. See SECURITY_AUDIT_2026-12-02.md for all findings and what cannot be fixed on-device.

**Limits (read these)**
- All data is in the browser's storage; anyone with the device and browser can read it. No encryption at rest.
- Daily time limit is per child; the break screen lets a sibling be chosen.
- SQL tests ran only on local PostgreSQL 16 with a shim for Supabase auth. **Not tested against Supabase.**
- No security review by a third party. No penetration test.
