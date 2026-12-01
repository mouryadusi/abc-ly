// Parent controls: daily time limit and an optional PIN for the grown-ups area.
// Honest scope: everything is on the device, so these keep young children out. They are not account security.
import { readDay, dayEntry } from '../progress/activity.js';

export const LIMITS = [0, 10, 20, 30, 45]; // minutes per day; 0 = no limit
export const EXTRA_MINUTES = 10;
export const allowedSeconds = (s, pid, day) => {
  const limit = s.profiles.find(p => p.id === pid)?.limit ?? 0;
  return limit ? limit * 60 + readDay(s, pid, day).extra : Infinity;
};
export const timeUp = (s, pid, day) => readDay(s, pid, day).sec >= allowedSeconds(s, pid, day);
export function grantExtra(s, pid, day, minutes = EXTRA_MINUTES) {
  const e = dayEntry(s, pid, day), p = s.profiles.find(q => q.id === pid);
  // Always leaves exactly `minutes` more than has been used, even if the limit was lowered after play.
  e.extra = Math.max(0, e.sec - (p?.limit ?? 0) * 60) + minutes * 60;
}

export const PIN_RE = /^\d{4,6}$/;
export const MAX_FAILS = 5, LOCK_MS = 30_000, ITERATIONS = 120_000;
export const pinSupported = () => !!globalThis.crypto?.subtle; // needs https or localhost
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function derive(pin, salt, iterations) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations }, key, 256));
}
export const hasPin = s => !!s.lock?.hash;
export async function setPin(s, pin) {
  if (!PIN_RE.test(pin)) return false;
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  s.lock = { salt, iterations: ITERATIONS, hash: await derive(pin, salt, ITERATIONS), fails: 0, until: 0 };
  return true;
}
// Returns 'ok', 'wrong' or 'locked'.
export async function checkPin(s, pin, now = Date.now()) {
  const l = s.lock;
  if (!l?.hash) return 'wrong';
  if (now < l.until) return 'locked';
  if (await derive(pin, l.salt, l.iterations) === l.hash) { l.fails = 0; l.until = 0; return 'ok'; }
  l.fails++;
  if (l.fails >= MAX_FAILS) { l.fails = 0; l.until = now + LOCK_MS; return 'locked'; }
  return 'wrong';
}
export const clearPin = s => { s.lock = null; };
