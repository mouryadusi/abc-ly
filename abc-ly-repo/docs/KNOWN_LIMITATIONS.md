# Known limitations (4 Dec 2026)
- No Xcode project or Android project exists; nothing was built natively; no simulator or device testing.
- No educator approved any stroke set (0/178) or inventory; no native speaker reviewed any translation; translations are AI drafts. Only 4 of 107 catalog languages have any lessons.
- No accounts, backend or payments (deliberate for 1.0: offline-first).
- PIN is weak against someone with storage access; time limits depend on the device clock (PIN recovery wait is clamped).
- Storage is unencrypted web storage; iOS Keychain is not used.
- Cold start 3.3 s under throttled lab conditions, dominated by sequential ES-module loading; no bundler (a build tool could not be added offline). Real-device performance unmeasured.
- No App Store screenshots, listing text approvals, age-rating submission, signing, archive or upload.
- Privacy policy and terms are unreviewed drafts.
