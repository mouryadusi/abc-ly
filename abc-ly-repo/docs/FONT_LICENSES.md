# Font licences

## Bundled and redistributable (licence text in `web/fonts/licenses/`)
| Font | Use | Licence | Files |
|---|---|---|---|
| Andika | English letters and writing guide | SIL OFL 1.1 | `andika-400.woff2`, `andika-700.woff2` |
| Nunito | English interface text | SIL OFL 1.1 | `nunito-latin.woff2` |
| Noto Sans Telugu | Telugu letters | SIL OFL 1.1 | `noto-telugu.woff2` |
| Noto Sans Devanagari | Hindi letters | SIL OFL 1.1 | `noto-deva.woff2` |
| Noto Naskh Arabic | Arabic letters | SIL OFL 1.1 | `noto-arabic.woff2` |
| Baloo 2 / Baloo Tammudu 2 / Baloo Bhaijaan 2 | Friendly headings in Latin, Devanagari, Telugu, Arabic | SIL OFL 1.1 | `baloo-*.woff2` |

These were subset to the characters the app needs (`scripts/build-fonts.py`); the OFL allows this, provided the licence text ships with the fonts and the Reserved Font Name rules are followed (Andika is a Reserved Font Name; the subset files keep their original names).

## Not bundled
No font is bundled for any other language. Candidates for each script are the matching **Noto** families (Noto Sans / Serif, Noto Nastaliq Urdu, Noto Sans Hebrew, Noto Sans Meetei Mayek, Noto Sans Ol Chiki, CJK, Ethiopic, Thai, Lao, Khmer, Myanmar and so on), which Google publishes under the SIL OFL. **Verify each font's licence file and subset terms before bundling; this document does not record that check for them yet.** Chinese, Japanese and Korean fonts are several MB each and would need on-demand download and caching, not bundling.

Until fonts are bundled, any text in those scripts (for example the names in the language directory) uses the device's own fonts, which varies by device.
