// Pronunciation service (see src/audio/plan.js for the rules). Family recordings live only on this device, in IndexedDB.
import { app, T, langName } from './core.js';
import { planAudio, pickVoice } from '../../src/audio/plan.js';
const DB = 'abcly-voice', STORE = 'clips';
export const MAX_CLIP_MS = 4000;
const key = (lang, ch, kind = 'name') => (kind === 'name' ? `${lang}:${ch}` : `${lang}:${kind}:${ch}`);
function db() {
  return new Promise((ok, no) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
}
async function tx(mode, run) {
  const d = await db();
  try {
    return await new Promise((ok, no) => { const t = d.transaction(STORE, mode), q = run(t.objectStore(STORE)); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error); });
  } finally { d.close(); }
}
// `app.clips` mirrors the stored keys so screens can render without waiting.
export async function loadClipIndex() { try { app.clips = new Set(await tx('readonly', s => s.getAllKeys())); } catch { app.clips = new Set(); } }
export const hasClip = (lang, ch, kind = 'name') => app.clips.has(key(lang, ch, kind));
export async function saveClip(lang, ch, blob, kind = 'name') { await tx('readwrite', s => s.put(blob, key(lang, ch, kind))); app.clips.add(key(lang, ch, kind)); }
export async function deleteClip(lang, ch, kind = 'name') { await tx('readwrite', s => s.delete(key(lang, ch, kind))); app.clips.delete(key(lang, ch, kind)); }
export async function clearClips() { try { await tx('readwrite', s => s.clear()); } catch { /* nothing stored */ } app.clips = new Set(); }

// One service for every sound in the app. Recording keys: a letter NAME keeps the original `lang:letter` key (so existing family
// recordings still work); a letter SOUND is `lang:sound:letter`; an example WORD is `lang:word:letter`.
let playing, token = 0;
export function stopAll() { token++; playing?.pause?.(); playing = null; try { speechSynthesis.cancel(); } catch { /* no speech on this device */ } }
app.audioStop = stopAll;
// Voices load late on some devices: wait briefly for them once instead of wrongly reporting "no voice".
let voiceWait;
export function voicesReady() {
  if (!('speechSynthesis' in window)) return Promise.resolve([]);
  const now = speechSynthesis.getVoices(); if (now.length) return Promise.resolve(now);
  return voiceWait ??= new Promise(ok => { const done = () => ok(speechSynthesis.getVoices()); speechSynthesis.addEventListener?.('voiceschanged', done, { once: true }); setTimeout(done, 1500); }).finally(() => { voiceWait = null; });
}
export async function playClip(lang, ch, kind = 'name') {
  const blob = await tx('readonly', s => s.get(key(lang, ch, kind)));
  if (!blob) return false;
  playing?.pause();
  const url = URL.createObjectURL(blob), a = new Audio(url); playing = a;
  a.playbackRate = app.S.prefs.slow ? 0.75 : 1;
  a.onended = a.onerror = () => URL.revokeObjectURL(url);
  await a.play(); return true;
}
export const voiceFor = code => ('speechSynthesis' in window) && pickVoice(speechSynthesis.getVoices(), app.LANGS[code].speechLang);
// The single entry point. kind: 'name' | 'sound' | 'word'; item: the letter; text: what to read for a device voice.
// `say` receives a plain-language status line. Returns the plan that was followed, so callers and tests can see exactly what played.
export async function play(kind, code, item, { text, say = () => {} } = {}) {
  stopAll(); const mine = token;
  const l = app.LANGS[code];
  const recorded = hasClip(code, item, kind), speechAvailable = 'speechSynthesis' in window;
  // Only wait for the device's voices when a voice could actually be used; a recording or a sound button answers at once.
  const needVoice = !recorded && kind !== 'sound' && l.capabilities?.audio !== 'none' && speechAvailable;
  const voices = !needVoice ? [] : speechSynthesis.getVoices().length ? speechSynthesis.getVoices() : await voicesReady();
  const plan = planAudio({ kind, item, text, speechLang: l.speechLang, capability: l.capabilities?.audio, recorded, voices, speechAvailable });
  if (mine !== token) return { ...plan, cancelled: true };   // the child moved on while we were looking
  if (plan.source === 'recording') {
    say(T('audio.recording'));
    try { await playClip(code, item, kind); } catch { say(T('audio.clipFailed')); }
  } else if (plan.source === 'device') {
    say(T('audio.deviceVoice'));
    const u = new SpeechSynthesisUtterance(plan.text); u.lang = plan.voiceLang; u.voice = pickVoice(speechSynthesis.getVoices(), l.speechLang);
    u.rate = app.S.prefs.slow ? 0.55 : 0.85;
    u.onerror = e => { if (e.error !== 'canceled' && e.error !== 'interrupted') say(T('audio.clipFailed')); };
    speechSynthesis.speak(u);
  } else {
    say(plan.reason === 'sound-needs-recording' ? T('audio.soundMissing', { lang: langName(code) }) : plan.reason === 'no-voice' ? T('audio.noVoice', { lang: langName(code) }) : plan.reason === 'no-audio-for-language' ? T('audio.noVoice', { lang: langName(code) }) : T('audio.none'));
  }
  return plan;
}
export const canRecord = () => !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder && window.indexedDB);
// Returns { stop, done }. The microphone is released as soon as recording ends.
export async function record(maxMs = MAX_CLIP_MS) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  let rec; try { rec = new MediaRecorder(stream); } catch (e) { stream.getTracks().forEach(t => t.stop()); throw e; }   // never leave the microphone open
  const parts = [];
  const done = new Promise(ok => {
    rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
    rec.onstop = () => { stream.getTracks().forEach(t => t.stop()); ok(new Blob(parts, { type: rec.mimeType || 'audio/webm' })); };
  });
  rec.start();
  const timer = setTimeout(() => rec.state !== 'inactive' && rec.stop(), maxMs);
  return { done, stop: () => { clearTimeout(timer); if (rec.state !== 'inactive') rec.stop(); } };
}
