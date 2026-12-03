# Changelog

Dates are 2026. Version in package.json is 0.3.0; web build id comes from the content hash (see release/RELEASE-MANIFEST.json). Nothing below has been tested on a real device.

## Unreleased (1–3 Dec) — premium web build
### Added
- Redesigned, responsive, RTL-aware interface with a design system, parent gate, profiles, games and revision.
- 107-language catalog with script, direction and honest status tiers (4 `learning-preview`, rest `planned`; none "fully supported"); search in native script, favourites, coverage dashboard (`web/coverage.html`), `languages:report`, `lang:new`, `lang:status`.
- Plural-aware strings (`Intl.PluralRules`), Arabic letter-form display derived from the font, language-specific loading.
- Educator tool (`/educator.html`): inventories, lessons, validation, submit/review/approve, versioned history, integrity-checked export/import. Two-person approval; AI-named approvers rejected.
- Storage reliability: previous-copy backup, corrupt-data quarantine, newer-version read-only guard, persistent-storage request, safe "erase everything" that also removes diagnostics.
- Local-only diagnostics (`src/progress/diag.js`) with redaction; visible, clearable in the parent area. Nothing is sent anywhere.
- Parent PIN recovery with a 10-minute wait that cannot be shortened by moving the clock.
- iOS preparation scripts and docs (`ios:check`, `native:*`); Android doc stating it is not generated.
- Reproducible build with manifest, modulepreload hints, size budget; `build:verify`; `npm run release` (deterministic ZIP, secret scan, dependency rules); `npm run perf`.
- New suites: accessibility (65), languages (21), educator (24), diagnostics, release, performance, storage, forms, inventory, native, build.
### Fixed
- "Erase everything" never worked (shared a handler with the eraser tool).
- Several parent-gate bypasses; first-setup redirect loop.
### Tests changed (disclosed; none deleted or skipped)
- i18n key-set test allows plural-form keys; placeholder rule lets a plural form omit `{n}`.
- Features e2e "forgot PIN" test follows the 10-minute wait.
- i18n-usage test gained the `forms.` family.
### Not done
Native iOS/Android projects, real-device testing, accounts/backend, native-speaker translation review, educator approval of any content, fonts for scripts beyond the four preview languages. See `RELEASE_READINESS.md`.
