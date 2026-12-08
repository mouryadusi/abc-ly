# Market and technology research — what is verified and what is not

This research was cut short: a delegated research run stopped on a usage limit, several pages could not be fetched (robots rules, allow-list) and the search tool returns link lists, not page text. So this file records only what I read myself, and lists the rest as **not researched**. Nothing below is a recommendation to ship a model; no model has been added to the app.

## Verified (page read on 2026-12-06/08)
| Fact | Source |
|---|---|
| Meta MMS-TTS: 1107 languages; model weights licence **CC-BY-NC 4.0** (non-commercial). Not usable in a commercial children's app without separate permission. | https://huggingface.co/facebook/mms-tts |
| Khan Academy Kids policy: no targeted advertising; collects a child's name and age entered by a parent plus usage information; may collect analytics for usage trends (vendor not named in the policy text); parents can request deletion. A competitor benchmark for a privacy stance, not a design to copy. | https://www.khanacademy.org/kids/privacy-policy |

## Not verified (do not rely on these)
- **Piper, eSpeak NG, Coqui XTTS, Kokoro, Apple speech:** language coverage, voice quality for te/hi/ar, licence of each voice, iPhone size. Search results returned only forks and listing pages. Rule for the project: a model's *weights* licence is separate from its code licence and must be read before use.
- **Speech recognition and phoneme scoring (Whisper, whisper.cpp, wav2vec2, Apple Speech):** child-speech accuracy and per-language quality. Unknown; children's speech is known to be harder than adults'; any pronunciation score would need validation with native speakers before it could be shown to a child.
- **Handwriting recognition:** Google ML Kit Digital Ink exists (found by search) but its language list, licence terms and iOS availability could not be read (page blocked to my tools). The app today measures **drawing adherence to approved stroke templates, not recognition**, and says so.
- **Open pronunciation audio:** Lingua Libre (Wikimedia) and Mozilla Common Voice appear in search results; licences, coverage and quality per language not read. Common Voice is sentence speech, not letter sounds.
- **Competitor products** (Lingokids, Duolingo ABC, ABCmouse, HOMER, Montessori Preschool): not read. No claims made.

## What the product decisions rest on instead
- Offline, no ads, no analytics, no remote runtime dependency (existing rules).
- Honest status ladder per language (src/i18n/support.js) and per audio kind (docs/PRONUNCIATION_ARCHITECTURE.md): nothing is called verified without a named reviewer.
- Any future TTS/ASR addition must pass: commercial licence for the weights, covers the target language with a native-speaker review, runs offline on an iPhone, no network call at runtime.

## Next research actions (need a person or a longer session)
1. Read the licence text of each candidate voice/model for te, hi, ar and the next target languages.
2. Ask native speakers to rate a small sample of any candidate audio before it is considered.
3. Review the competitors' public onboarding and parent areas in the App Store listings and their websites.
