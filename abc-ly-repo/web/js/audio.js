// Pronunciation. Order of preference: a family member's own recording (kept only on this device, in
// IndexedDB), then the device's speech voice. When neither exists the app says so instead of pretending.
import { app, T, langName } from './core.js';
const DB = 'abcly-voice', STORE = 'clips';
export const MAX_CLIP_MS = 4000;
const key = (lang, ch) => `${lang}:${ch}`;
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
export const hasClip = (lang, ch) => app.clips.has(key(lang, ch));
export async function saveClip(lang, ch, blob) { await tx('readwrite', s => s.put(blob, key(lang, ch))); app.clips.add(key(lang, ch)); }
export async function deleteClip(lang, ch) { await tx('readwrite', s => s.delete(key(lang, ch))); app.clips.delete(key(lang, ch)); }
export async function clearClips() { try { await tx('readwrite', s => s.clear()); } catch { /* nothing stored */ } app.clips = new Set(); }

let playing;
export async function playClip(lang, ch) {
  const blob = await tx('readonly', s => s.get(key(lang, ch)));
  if (!blob) return false;
  playing?.pause();
  const url = URL.createObjectURL(blob); playing = new Audio(url);
  playing.playbackRate = app.S.prefs.slow ? 0.75 : 1;
  playing.onended = () => URL.revokeObjectURL(url);
  await playing.play(); return true;
}
export const voiceFor = code => ('speechSynthesis' in window) && speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith(app.LANGS[code].speechLang));
// `letter` (optional) selects the family recording; `say` receives a plain-language status line.
export function speak(text, code, say = () => {}, letter = null) {
  if (letter && hasClip(code, letter)) {
    say(T('audio.recording'));
    playClip(code, letter).catch(() => say(T('audio.clipFailed')));
    return;
  }
  if (!('speechSynthesis' in window)) return say(T('audio.none'));
  const v = voiceFor(code);
  if (!v) return say(T('audio.noVoice', { lang: langName(code) }));
  say(T('audio.deviceVoice'));
  const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = app.S.prefs.slow ? 0.55 : 0.85; speechSynthesis.cancel(); speechSynthesis.speak(u);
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
