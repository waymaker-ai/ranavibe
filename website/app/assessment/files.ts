import { emptyPlan, type Plan, type RecordScore } from './model';

export type Entry = {
  date: string;
  version: number;
  subject: string;
  outcome: string;
  note: string;
};
export const format = 'cofounder-assessment-v1';
function bad(): never {
  throw new Error(
    'Choose a CoFounder project, a Waymaker Planner export or a Quote Handoff JSON file.'
  );
}
function obj(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
function str(x: unknown, max = 240) {
  if (x === undefined) return '';
  if (typeof x !== 'string' || x.length > max || /[\u0000-\u0008]/.test(x))
    bad();
  return x;
}
function integer(x: unknown, min = 1, max = 5) {
  if (typeof x !== 'number' || !Number.isInteger(x) || x < min || x > max)
    bad();
  return x;
}
function restored(p: unknown): Plan {
  if (!obj(p)) bad();
  const plan = emptyPlan();
  for (const [k, v] of Object.entries(plan)) {
    const raw = p[k];
    if (typeof v === 'string') Object.assign(plan, { [k]: str(raw) });
    if (typeof v === 'boolean') {
      if (typeof raw !== 'boolean') bad();
      Object.assign(plan, { [k]: raw });
    }
  }
  if (
    !['quote', 'scheduling', 'support', 'custom'].includes(plan.workflow) ||
    !['owner', 'lead'].includes(plan.reviewer)
  )
    bad();
  plan.threshold = integer(p.threshold, 0, 100);
  if (!Array.isArray(p.risks) || p.risks.length !== plan.risks.length) bad();
  plan.risks = p.risks.map((r): RecordScore => {
    if (!obj(r)) bad();
    return { likelihood: integer(r.likelihood), impact: integer(r.impact) };
  });
  if (
    plan.retest &&
    (!Number.isFinite(Date.parse(plan.retest)) ||
      new Date(plan.retest).toISOString().slice(0, 10) !== plan.retest)
  )
    bad();
  if (plan.retest && !/^\d{4}-\d\d-\d\d$/.test(plan.retest)) bad();
  return plan;
}
function role(x: unknown) {
  const v = str(x);
  return /^(unassigned|unconfirmed)$/i.test(v.trim()) ? '' : v;
}
export function readPlans(value: unknown): Plan[] {
  if (!obj(value)) bad();
  if (value.format === format) return [restored(value.plan)];
  if (value.format === 'waymaker-quote-check-v1') {
    return [
      {
        ...emptyPlan(),
        title: 'Quote follow-up',
        workflow: 'quote',
        owner: role(value.role),
        backup: role(value.backup),
        tool: role(value.system),
        paused: true,
        allowDraft: false,
        task: 'Draft a follow-up for an open estimate.',
        check: 'Confirm the approved scope and latest contact preference.',
      },
    ];
  }
  if (
    value.schema !== 1 ||
    typeof value.demo !== 'boolean' ||
    !Array.isArray(value.flows) ||
    !value.flows.length ||
    value.flows.length > 500 ||
    !Array.isArray(value.weeks)
  )
    bad();
  const ids = new Set<string>();
  return value.flows.map((f) => {
    if (!obj(f)) bad();
    const id = str(f.id),
      title = str(f.name);
    if (!/^W\d{2,6}$/.test(id) || ids.has(id) || !title.trim()) bad();
    ids.add(id);
    return {
      ...emptyPlan(),
      id,
      title,
      owner: str(f.owner),
      backup: str(f.backup),
      tool: str(f.tools),
      task: str(f.output),
      check: str(f.rule),
      limits: str(f.stop),
      trigger: str(f.trigger),
      metric: str(f.metric),
      allowDraft: false,
      paused: true,
    };
  });
}
export function readJournal(value: unknown): Entry[] {
  if (!obj(value) || value.format !== format) return [];
  if (!Array.isArray(value.entries) || value.entries.length > 2000) bad();
  return value.entries.map((e) => {
    if (!obj(e)) bad();
    return {
      date: str(e.date, 40),
      subject: str(e.subject, 320),
      outcome: str(e.outcome, 180),
      version: integer(e.version, 1, 9999999),
      note: str(e.note, 750),
    };
  });
}
export function download(filename: string, payload: unknown) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
