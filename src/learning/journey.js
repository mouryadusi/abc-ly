// Age-appropriate learning journeys. Pure functions over saved progress: nothing here invents progress.
// The age band changes pacing and which writing stages are suggested. It never changes what "mastered" means.
import { isMastered } from '../progress/store.js';
import { isDue } from './srs.js';

export const AGE_PLAN = {
  '3-4': { newPerDay: 1, stages: [0, 1] },       // look, listen, trace
  '5-6': { newPerDay: 2, stages: [0, 1, 2] },    // adds writing on a faint guide
  '7-8': { newPerDay: 3, stages: [0, 1, 2, 3] }, // adds writing from memory
};
export const planFor = age => AGE_PLAN[age] ?? AGE_PLAN['5-6'];

// 0 nothing yet, 1 traced, 2 traced and written with a guide, 3 mastered.
export function stars(r) {
  if (!r) return 0;
  if (isMastered(r)) return 3;
  if (r.tp && r.gp) return 2;
  return r.tp ? 1 : 0;
}

const stageDone = (r, stage) => [!!r?.seen, !!r?.tp, !!r?.gp, (r?.i ?? 0) >= 2][stage];
// First stage this age group has not finished yet, or null when the letter is complete for this age.
export const nextStage = (r, age) => planFor(age).stages.find(s => !stageDone(r, s)) ?? null;
export const completeForAge = (r, age) => nextStage(r, age) === null;

// A letter that has been started but not finished comes first; otherwise the first untouched one, in
// the language's own order. When everything is complete, the first letter not yet mastered.
export function nextLetter(chars, P = {}, age) {
  return chars.find(c => P[c]?.seen && !completeForAge(P[c], age))
    ?? chars.find(c => !completeForAge(P[c], age))
    ?? chars.find(c => !isMastered(P[c]))
    ?? null;
}

// Up to three steps for today: revisit, practise new letters, play. `log` is today's activity entry.
export function todayPlan({ chars, progress = {}, age, today, log }) {
  const plan = planFor(age), steps = [];
  const due = chars.filter(c => isDue(progress[c], today));
  const reviewed = log?.reviews ?? 0;
  if (due.length || reviewed) steps.push({ id: 'review', done: !due.length, count: due.length });
  const practised = log?.letters?.length ?? 0, target = nextLetter(chars, progress, age);
  steps.push({ id: 'learn', done: practised >= plan.newPerDay || !target, count: Math.min(practised, plan.newPerDay), goal: plan.newPerDay, target });
  steps.push({ id: 'play', done: (log?.games ?? 0) >= 1, count: log?.games ?? 0 });
  return steps;
}
// What the big "continue" button opens: the first unfinished step.
export function nextActivity(args) {
  const step = todayPlan(args).find(s => !s.done);
  if (!step) return { type: 'done', target: nextLetter(args.chars, args.progress, args.age) };
  if (step.id === 'learn') return { type: 'learn', target: step.target, stage: nextStage(args.progress?.[step.target], args.age) ?? 1 };
  return { type: step.id };
}
