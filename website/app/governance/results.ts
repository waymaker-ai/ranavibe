import type { Opportunity } from './opportunities';

export type Week = {
  id: string;
  week: string;
  version: string;
  expected: number;
  handled: number;
  correct: number;
  exceptions: number;
  events: number;
  baseline: number;
  minutes: number;
  cost: number;
  proof: string;
  lesson: string;
};

export const maxWeeks = 5000;
export const maxFigure = 10_000_000;
export const metrics = {
  expected: 'Expected cases',
  handled: 'Cases with a final decision',
  correct: 'Verified correct decisions',
  exceptions: 'Cases with exceptions',
  events: 'Activity events including retries',
  baseline: 'Manual minutes per case',
  minutes: 'All human minutes including rework',
  cost: 'Extra tools this week ($)',
};
export const counts = Object.keys(metrics) as (keyof typeof metrics)[];
export function discrete(key: keyof typeof metrics) {
  return key !== 'baseline' && key !== 'minutes' && key !== 'cost';
}
function dateKey(day: Date) {
  return new Date(day.getTime() - day.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
export function lastSunday(today = new Date()) {
  const d = new Date(today);
  d.setDate(d.getDate() - d.getDay());
  return dateKey(d);
}
function object(raw: unknown): Record<string, unknown> {
  if (raw == null || typeof raw !== 'object' || Array.isArray(raw))
    throw new Error('Check the weekly record.');
  return raw as Record<string, unknown>;
}
function plain(v: unknown) {
  if (
    typeof v !== 'string' ||
    !v.trim() ||
    v.length > 240 ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v)
  )
    throw new Error(
      'Include a version, evidence reference and follow-up in plain text, up to 240 characters each.'
    );
  return v.trim();
}
function field(r: Record<string, unknown>, key: keyof typeof metrics): number {
  const v = r[key];
  if (
    typeof v !== 'number' ||
    !Number.isFinite(v) ||
    v < 0 ||
    v > maxFigure ||
    (discrete(key) && !Number.isInteger(v)) ||
    (key === 'baseline' && v === 0)
  )
    throw new Error('Check the figure for ' + metrics[key].toLowerCase() + '.');
  return v;
}
export function readWeeks(raw: unknown, items: Opportunity[]): Week[] {
  if (!Array.isArray(raw) || raw.length > maxWeeks)
    throw new Error('Keep up to 5,000 weekly records per client.');
  const ids = new Set(items.map((i) => i.id));
  const today = dateKey(new Date());
  const seen = new Set<string>();
  return raw.map((r) => {
    const v = object(r);
    const { id, week } = v;
    if (typeof id !== 'string' || !ids.has(id))
      throw new Error('Choose a workflow in this client.');
    if (
      typeof week !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(week) ||
      week > today ||
      !Number.isFinite(Date.parse(week)) ||
      new Date(week).toISOString().slice(0, 10) !== week ||
      new Date(week).getUTCDay() !== 0
    )
      throw new Error('Choose a Sunday ending a completed week.');
    const key = id + '|' + week;
    if (seen.has(key))
      throw new Error(
        'This week is already recorded for this workflow. Edit the earlier entry instead.'
      );
    seen.add(key);
    const row = {
      id,
      week,
      version: plain(v.version),
      proof: plain(v.proof),
      lesson: plain(v.lesson),
      expected: field(v, 'expected'),
      handled: field(v, 'handled'),
      correct: field(v, 'correct'),
      exceptions: field(v, 'exceptions'),
      events: field(v, 'events'),
      baseline: field(v, 'baseline'),
      minutes: field(v, 'minutes'),
      cost: field(v, 'cost'),
    };
    if (
      row.handled > row.expected ||
      row.correct > row.handled ||
      row.exceptions > row.expected
    )
      throw new Error(
        'Final decisions and exception cases cannot exceed expected cases. Correct decisions cannot exceed final decisions.'
      );
    return row;
  });
}

export function plannerWeeks(raw: unknown, items: Opportunity[]): Week[] {
  const p = object(raw);
  if (
    p.schema !== 1 ||
    !Array.isArray(p.flows) ||
    !Array.isArray(p.weeks) ||
    p.weeks.length > maxWeeks
  )
    throw new Error('Choose a complete Planner export.');
  const sourceIds = new Set(p.flows.map((f) => object(f).id));
  const linked = new Map(items.map((i) => [i.plan.id, i.id]));
  if (
    linked.size !== items.length ||
    sourceIds.size !== p.flows.length ||
    p.flows.length !== items.length
  )
    throw new Error('Each source workflow must have one distinct match.');
  const migrated = p.weeks.map((row) => {
    const r = object(row);
    if (
      typeof r.flow !== 'string' ||
      !sourceIds.has(r.flow) ||
      !linked.has(r.flow)
    )
      throw new Error('Unknown workflow in weekly results.');
    return { ...r, id: linked.get(r.flow) };
  });
  return readWeeks(migrated, items);
}

const round = (n: number) =>
  (Math.sign(n) * Math.round(Math.abs(n) * 100)) / 100 || 0;
export function results(weeks: Week[]) {
  let expected = 0,
    handled = 0,
    correct = 0,
    exceptions = 0,
    events = 0,
    minutes = 0,
    cost = 0,
    credited = 0;
  for (const w of weeks) {
    expected += w.expected;
    handled += w.handled;
    correct += w.correct;
    exceptions += w.exceptions;
    events += w.events;
    minutes += w.minutes;
    cost += w.cost;
    credited += w.correct * w.baseline;
  }
  return {
    expected,
    handled,
    correct,
    exceptions,
    events,
    minutes: round(minutes),
    cost: round(cost),
    unresolved: expected - handled,
    hours: round((credited - minutes) / 60),
    correctRate: expected ? round((100 * correct) / expected) : null,
  };
}
export function compareWeeks(weeks: Week[], item: Opportunity) {
  const rows = weeks
    .filter((w) => w.id === item.id)
    .sort((a, b) => b.week.localeCompare(a.week));
  const window = rows.slice(0, 4);
  const observed = results(window);
  const { before, after, review } = item.value;
  const planned =
    window.length && before !== null && after !== null && review !== null
      ? round(((before - after - review) * observed.expected) / 60)
      : null;
  return { rows, observed, planned, window };
}
