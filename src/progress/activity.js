// A small per-child, per-day activity log kept on the device. It powers today's plan, the parent's weekly
// view and the optional daily time limit. It records practice, not behaviour: no clicks, no timestamps.
export const KEEP_DAYS = 90;
export const newDay = () => ({ sec: 0, tries: 0, passes: 0, reviews: 0, games: 0, extra: 0, letters: [] });

export function dayEntry(s, pid, day) {
  const A = ((s.activity ??= {})[pid] ??= {});
  if (!A[day]) {
    A[day] = newDay();
    for (const k of Object.keys(A)) if (+k <= day - KEEP_DAYS) delete A[k];
  }
  return A[day];
}
export const readDay = (s, pid, day) => s.activity?.[pid]?.[day] ?? newDay();
export function logPractice(s, pid, day, { letter, passed, review } = {}) {
  const e = dayEntry(s, pid, day);
  e.tries++;
  if (passed) { e.passes++; if (letter && !e.letters.includes(letter)) e.letters.push(letter); }
  if (review) e.reviews++;
  return e;
}
export const logGame = (s, pid, day) => { dayEntry(s, pid, day).games++; };
export const addSeconds = (s, pid, day, sec) => { dayEntry(s, pid, day).sec += sec; };

// The last seven days, oldest first, ending today.
export const week = (s, pid, today) => Array.from({ length: 7 }, (_, i) => ({ day: today - 6 + i, ...readDay(s, pid, today - 6 + i) }));
export function weekTotals(days) {
  return {
    minutes: Math.round(days.reduce((n, d) => n + d.sec, 0) / 60),
    activeDays: days.filter(d => d.tries || d.games).length,
    letters: new Set(days.flatMap(d => d.letters)).size,
    tries: days.reduce((n, d) => n + d.tries, 0),
    passes: days.reduce((n, d) => n + d.passes, 0),
    games: days.reduce((n, d) => n + d.games, 0),
  };
}
