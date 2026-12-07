// What should happen when a child taps a sound button. Pure and testable: no browser objects.
// Three different things are never mixed up:
//   name  - what the letter is called ("ay", "ka")      sound - what the letter says in a word (/æ/, /k/)      word - the whole example word
// Sources, best first: a family recording of exactly that kind, then the device's voice IF it is for the same language and the
// kind can honestly be produced by a voice reading text. A device voice reading one letter is a guess at its NAME at best, and it
// cannot make a letter's SOUND, so a sound is only ever played from a recording. Nothing is ever read in another language's voice.
export const KINDS = ['name', 'sound', 'word'];
export const SOURCES = { recording: 'family-recording', device: 'device-voice-unverified', none: 'unavailable' };
const sameLang = (voiceLang, speech) => typeof voiceLang === 'string' && voiceLang.toLowerCase().replace('_', '-').split('-')[0] === String(speech).toLowerCase().split('-')[0];
export const pickVoice = (voices, speechLang) => (voices ?? []).find(v => sameLang(v.lang, speechLang)) ?? null;

// `capability` is the language's capabilities.audio: 'none' | 'device-tts-unverified' | 'verified-recordings'.
export function planAudio({ kind, item, text, speechLang, capability = 'none', recorded = false, voices = [], speechAvailable = true }) {
  if (!KINDS.includes(kind)) throw new Error('unknown audio kind: ' + kind);
  if (!item) return { source: 'none', reason: 'no-item', kind };
  if (recorded) return { source: 'recording', status: SOURCES.recording, kind, item };
  if (kind === 'sound') return { source: 'none', reason: 'sound-needs-recording', kind, item };
  if (capability === 'none') return { source: 'none', reason: 'no-audio-for-language', kind, item };
  if (!speechAvailable) return { source: 'none', reason: 'no-speech', kind, item };
  const v = pickVoice(voices, speechLang);
  if (!v) return { source: 'none', reason: 'no-voice', kind, item };
  // The text handed to the voice is exactly the content on screen: the letter for a name, the word for a word.
  return { source: 'device', status: SOURCES.device, kind, item, text: text ?? item, voiceLang: v.lang, voiceName: v.name };
}
