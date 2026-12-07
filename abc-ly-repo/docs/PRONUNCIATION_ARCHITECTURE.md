# Pronunciation architecture

Three different things, never mixed:

| Kind | Meaning | Where it can come from |
|---|---|---|
| name | what the letter is called | a family recording, else a device voice of the same language reading the letter |
| sound | what the letter says inside a word | a family recording only. A voice reading text cannot make an isolated sound, so none is ever used |
| word | the whole example word | a family recording, else a device voice of the same language reading the word |

Rules (`src/audio/plan.js`, tested in `test/audio-plan.test.mjs` and `test/audio.e2e.cjs`):
1. A recording of exactly that kind wins. A recording of another kind is never reused.
2. A device voice must be for the same language. There is no fallback to English or any other voice.
3. The text handed to the voice is exactly the on-screen content: the letter, or the word of that letter.
4. If nothing honest is available, nothing is played and the screen says why (no voice, no speech engine, no recorded sound).
5. Every shipped language is `device-tts-unverified`; the label is shown. No native-speaker recording is shipped: none has been supplied, licensed or reviewed, and none was generated.
6. One service (`web/js/audio.js` `play()`) is used by lessons, games and revision. A new request cancels the previous one, leaving a screen stops speech, and voices that load late are awaited once instead of reporting "no voice".

Recording keys in IndexedDB `abcly-voice`: name keeps the original `lang:letter` (existing recordings keep working, no migration); sound is `lang:sound:letter`; word is `lang:word:letter`.

To add verified audio later: ship licensed files plus a manifest with speaker, licence and reviewer, extend `planAudio` with a `bundled` source ahead of the device voice, and raise the language's level only through `src/i18n/support.js` (needs named reviewers and dates).
