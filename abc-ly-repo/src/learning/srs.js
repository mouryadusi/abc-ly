// Spaced revision (Leitner boxes). Pure functions; one implementation for every screen.
// Gaps are in days: box 0 = due today, then 1, 3, 7, 14, 30. A miss returns the letter to box 0.
// Records from older saves have no box/due fields: any letter with an attempt counts as due.
export const GAP = [0, 1, 3, 7, 14, 30];
export const dayNumber = (ms = Date.now()) => Math.floor(ms / 864e5);
// The day as the family experiences it. Without this, "today" would roll over at 05:30 in India or 04:00 in Dubai.
export const localDay = (d = new Date()) => dayNumber(d.getTime() - d.getTimezoneOffset() * 60_000);
export function grade(rec, ok, today = dayNumber()) {
  // A pass moves the letter up a box only when it was due. Tapping Check again straight after a pass must not push the next review 30 days away.
  if (ok && rec.due !== undefined && rec.due > today) return rec;
  rec.b = ok ? Math.min((rec.b || 0) + 1, GAP.length - 1) : 0;
  rec.due = today + GAP[rec.b];
  return rec;
}
export const isDue = (rec, today = dayNumber()) =>
  !!rec && !!(rec.tried || rec.i || rec.due !== undefined) && (rec.due || 0) <= today;
export const dueList = (orderedChars, progress = {}, today = dayNumber()) =>
  orderedChars.filter(c => isDue(progress[c], today));
