# Security audit: parental controls and child data (2026-12-02)

Method: the author read the code for the grown-ups gate, PIN, time limit, storage, backup import/export, voice recordings and
the SQL schema, tried to bypass each in a real browser, and fixed what was found. **This is a self-audit, not an independent
review or penetration test.** Findings marked "tested" have an automated test.

## Findings fixed in this phase
| # | Finding | Severity | Fix | Evidence |
|---|---|---|---|---|
| 1 | Back button or the setup address, after first run, reopened child creation without the gate | High | Redirects home | tested |
| 2 | A slow microphone prompt answered after the grown-up left started recording on a child screen; double tap opened two recorders | High | One request at a time; recording only if the same letter is still on the parent screen | tested |
| 3 | Saving a PIN, importing a backup or deleting a clip after leaving drew the parent dashboard over a child screen | High | Dashboard renders only while unlocked and on its own route | tested |
| 4 | PIN check finishing after the child left pulled the screen back | Medium | Result ignored once the route changed | tested |
| 5 | "Forgot PIN" removed the PIN after one multiplication question a 9-year-old can solve | Medium | A reset must be started, wait 10 minutes, then answer a question; a clock set far ahead or behind cannot shorten the wait | tested |
| 6 | Damaged saved data silently became an empty app (children and progress lost) | Medium (data loss) | Damaged text is kept; last good copy restored; the grown-up is told; newer-version data is never overwritten | tested |
| 7 | Deleting a child left their data in the new backup copy | Medium (privacy) | Backup and damaged copies are purged on child deletion and on erase-all | tested |
| 8 | "Erase everything" never worked (shared a handler with the eraser tool) | Medium | Separate action | tested |

## Findings NOT fixable on the device (disclosed, not hidden)
| Finding | Why | Mitigation |
|---|---|---|
| The PIN hash is in browser storage. A 4-6 digit PIN has at most 1,000,000 combinations, so anyone who can read the storage can recover it offline in seconds. | Local-only app; no secret to protect it with | The PIN keeps young children out. It is not account security. The app says so. Real protection needs an account, or the iOS Keychain/biometrics (native work) |
| Time limits and lock-outs use the device clock; changing the clock bypasses them. | No trusted time source offline | Documented. Server time would need accounts |
| Daily limit is per child; the break screen lets a sibling be chosen. | Product design | Documented; revisit if parents ask |
| Data (names, progress, voice recordings) is stored unencrypted. | Browser storage | Nothing leaves the device. Backup files are plain JSON and the export screen warns they contain names |
| An older child who knows the arithmetic gate (no PIN set) can enter the grown-ups area. | Child barrier by design | Setting a PIN is offered in the grown-ups area |

## Checked and found sound
- No network requests are made by the app; CSP forbids remote scripts, frames, forms and object embeds.
- Imports are size-limited, parsed as data, and validated; imported text is escaped when rendered.
- Child names are validated (length, no control characters or angle brackets) and escaped in every template.
- Microphone is requested in one place, only from the grown-ups area, and the stream is released after recording or when abandoned.
- No camera, location, contacts, photo, tracking or advertising code exists.
- SQL: row-level security on every table, privileges revoked, 8-child cap with an advisory lock (tested on local PostgreSQL only).

## Not covered
Third-party penetration test; threat model review by a security specialist; iOS Keychain and biometrics; jailbroken devices;
Safari/WKWebView behaviour; accessibility of the gate for people who cannot solve arithmetic (the PIN path covers this).
