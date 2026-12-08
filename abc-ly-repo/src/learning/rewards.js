// Stars and stickers. Both are derived from real writing progress every time, so there is no separate
// counter to drift or to inflate. Games, time spent and repeat visits earn nothing: no streak pressure.
import { stars } from './journey.js';

export const STICKERS = [
  ['sun', 1], ['balloon', 3], ['fish', 6], ['kite', 10], ['mango', 15], ['butterfly', 21],
  ['boat', 28], ['lotus', 36], ['moon', 45], ['star', 55], ['rocket', 66], ['rainbow', 80],
].map(([id, need]) => ({ id, need }));

export const totalStars = (childProgress = {}) =>
  Object.values(childProgress).flatMap(L => Object.values(L)).reduce((n, r) => n + stars(r), 0);
export const unlocked = total => STICKERS.filter(s => total >= s.need).map(s => s.id);
export function nextSticker(total) {
  const s = STICKERS.find(x => total < x.need);
  return s ? { id: s.id, need: s.need, left: s.need - total } : null;
}

// Practice wins: first-try correct answers in games. They are for encouragement only and never count towards mastery or stars.
export const practiceWins = (childProgress = {}) => Object.values(childProgress).flatMap(L => Object.values(L)).reduce((n, r) => n + (r?.rg || 0), 0);
