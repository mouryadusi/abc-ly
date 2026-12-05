// Translation review workflow. A translation moves up one rung at a time, and each step names a person and a date.
// Machine output and AI-written drafts can never climb past "machine-draft" on their own.
export const STATUSES = ['not-translated', 'machine-draft', 'human-translated', 'native-reviewed', 'educationally-reviewed', 'approved'];
const rank = s => STATUSES.indexOf(s);
// Who may confirm each rung.
const NEEDS = { 'human-translated': 'translator', 'native-reviewed': 'native-reviewer', 'educationally-reviewed': 'educator', approved: 'approver' };

// Check one proposed step. `step` = { to, by, role, on, note }. `record` = { status, author, history[] }.
export function check(record, step) {
  const errs = [], from = record.status ?? 'not-translated';
  if (!STATUSES.includes(step.to)) return ['unknown status'];
  if (rank(step.to) === rank(from)) return [];
  if (step.to === 'machine-draft') { if (rank(from) > 1) errs.push('cannot move back to machine-draft by promotion; add a revision instead'); return errs; }
  if (rank(step.to) > rank(from) + 1) errs.push(`cannot jump from ${from} to ${step.to}`);
  if (!step.by || /\b(ai|a\.i\.|model|machine|claude|gpt[-\s\d.]*|llm|bot|chatbot|assistant|copilot|gemini)\b/i.test(step.by.trim()) || step.role === 'machine') errs.push('a machine or AI cannot confirm a translation');
  if (step.role !== NEEDS[step.to]) errs.push(`${step.to} must be confirmed by a ${NEEDS[step.to]}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(step.on || '')) errs.push('a date (YYYY-MM-DD) is required');
  if (record.author && step.by === record.author && rank(step.to) >= 3) errs.push('a reviewer cannot review their own translation');
  return errs;
}
export function advance(record, step) {
  const errs = check(record, step); if (errs.length) return { ok: false, errors: errs };
  return { ok: true, record: { ...record, status: step.to, history: [...(record.history || []), { status: step.to, by: step.by, role: step.role, on: step.on, note: step.note || '' }] } };
}
// A ledger entry for one string: { status, author, context, maxChars, history[] } keyed by "lang:key".
export function validateLedger(ledger, strings = {}) {
  const errs = [];
  for (const [id, r] of Object.entries(ledger)) {
    const [lang, ...k] = id.split(':'), key = k.join(':');
    if (!STATUSES.includes(r.status)) errs.push(`${id}: unknown status`);
    if (lang !== 'en' && strings[lang] && !(key in strings[lang])) errs.push(`${id}: no such string`);
    let cur = { status: 'not-translated', author: r.author };
    for (const h of r.history || []) {
      const res = advance(cur, { to: h.status, by: h.by, role: h.role, on: h.on });
      if (!res.ok && h.status !== 'machine-draft') errs.push(`${id}: ${res.errors.join('; ')}`);
      cur = res.ok ? res.record : { ...cur, status: h.status };
    }
    if ((r.history?.length ?? 0) && cur.status !== r.status) errs.push(`${id}: status does not match its history`);
    if (r.maxChars != null && lang in strings && strings[lang][key] && [...strings[lang][key]].length > r.maxChars) errs.push(`${id}: longer than ${r.maxChars} characters`);
  }
  return errs;
}
