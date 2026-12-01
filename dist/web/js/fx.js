// Celebration and sound. Sounds are synthesised on the device (no audio files, nothing downloaded).
import { app } from './core.js';
let ac;
const NOTES = { tap: [[520, 0, .06]], pop: [[420, 0, .05], [840, .03, .08]], good: [[523, 0, .12], [659, .09, .12], [784, .18, .22]], gentle: [[392, 0, .14], [330, .12, .2]],
  cheer: [[523, 0, .12], [659, .1, .12], [784, .2, .12], [1047, .3, .35]] };
export function sound(name) {
  if (!app.S?.prefs.sound) return;
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    for (const [f, at, len] of NOTES[name] ?? []) {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.14, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + 0.02);
    }
  } catch { /* sound is a nicety; never block learning */ }
}
export const calm = () => !!app.S?.prefs.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
export function confetti() {
  if (calm()) return;
  document.querySelector('.confetti')?.remove();
  const box = document.createElement('div'); box.className = 'confetti'; box.setAttribute('aria-hidden', 'true');
  box.innerHTML = Array.from({ length: 36 }, (_, i) => `<i style="--x:${(Math.random() * 100).toFixed(1)}%;--d:${(Math.random() * .35).toFixed(2)}s;--r:${Math.round(Math.random() * 360)}deg;--s:${(0.7 + Math.random() * .8).toFixed(2)};--c:var(--crayon-${1 + (i % 5)})"></i>`).join('');
  document.body.append(box); setTimeout(() => box.remove(), 2200);
}
export const celebrate = (big = false) => { sound(big ? 'cheer' : 'good'); confetti(); };
