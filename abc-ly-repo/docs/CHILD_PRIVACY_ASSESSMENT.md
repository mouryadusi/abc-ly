# Child privacy assessment (4 Dec 2026) — engineering self-assessment, NOT legal advice

No legal review has happened. This document does not claim compliance with COPPA, GDPR-K, India's DPDP Act, Apple's Kids Category rules or any other law. It lists what the app does so a lawyer can assess it.

## Data handling as built (web/hybrid build)
| Data | Why | Where | Leaves the device? |
|---|---|---|---|
| Child nickname, age band, language, buddy | Personalise | Browser/app storage | No |
| Progress, daily activity counts | Learning, limits | Same | No |
| Parent PIN (salted hash) | Gate parent area | Same | No |
| Optional letter recordings | Parent-made pronunciations | IndexedDB | No |
| Local diagnostics (redacted errors) | Debugging | Same; parent can view and clear | No |

No accounts, analytics, advertising, tracking, third-party SDKs, location, camera, contacts or push. No network calls from the app (checked by the i18n and offline browser suites).

## Rights and deletion
Parents can export a child as JSON, delete a child, or erase everything. Erase also removes backup copy, quarantined data and diagnostics (tested). Device backups made by the operating system are outside the app's control.

## Questions for a lawyer
- Whether collecting a nickname and age band needs verifiable parental consent in each target market.
- Whether a local-only app needs the same disclosures; wording of the privacy policy and terms.
- Apple Kids Category and privacy-label answers (current expectation: "data not collected", valid only while nothing leaves the device).
- Indian DPDP rules for children's data.
- Any change (accounts, sync, analytics, payments) invalidates this assessment.

## Residual risks
The parent PIN is a deterrent, not strong security: its hash can be brute-forced offline by someone who can read device storage. Storage is not encrypted by the web layer; a native build should move secrets to the iOS Keychain (not done).
