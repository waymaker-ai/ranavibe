import type { Week } from './results';
import { assessment, template, type Plan } from '../assessment/model';
import type { Entry } from '../assessment/files';
import { catalog, sampleValue, type Opportunity } from './opportunities';
import { emptyRecovery, pruneRecovery, type RecoveryState } from './recovery';

export const cadence = ['Weekly', 'Monthly', 'Quarterly'] as const;
export const outcomes = [
  'Keep manual',
  'Repair',
  'Rehearse again',
  'Pause',
  'Retire',
] as const;
export type Review = {
  day: string;
  reviewer: string;
  decision: (typeof outcomes)[number];
  note: string;
  next: string;
};
export type Access = {
  read: boolean;
  draft: boolean;
  request: boolean;
  scope: string;
};
export type Notes = {
  id: string;
  entries: Entry[];
  access: Access;
  source: string;
};
export type Client = {
  id: string;
  name: string;
  sample: boolean;
  brand: string;
  color: string;
  signoff: string;
  owner: string;
  next: string;
  cycle: (typeof cadence)[number];
  anchor: string;
  weeks: Week[];
  history: Review[];
  items: Opportunity[];
  notes: Notes[];
  recovery: RecoveryState;
};
export const live = 'https://go.waymaker.cx/settings/guardrails';
export function blankNote(id: string): Notes {
  return {
    id,
    entries: [],
    source: '',
    access: { read: false, draft: false, request: false, scope: '' },
  };
}
export function client(id: string, name: string): Client {
  return {
    id,
    name,
    brand: '',
    color: '#145953',
    signoff: '',
    owner: '',
    sample: false,
    next: '',
    cycle: 'Monthly',
    anchor: '',
    weeks: [],
    history: [],
    items: [],
    notes: [],
    recovery: emptyRecovery(),
  };
}
export function demo(): Client {
  const c = client('sample', 'Juniper Services');
  c.sample = true;
  c.brand = 'Harbor Operations';
  c.owner = 'Operations lead';
  c.items = ['Open estimates', 'Meeting recap', 'Receivables'].map(
    (name, i) => {
      const plan = template(catalog.find((x) => x.title === name)!);
      const id = 'W0' + (i + 1);
      Object.assign(plan, {
        id,
        client: c.name,
        brand: c.brand,
        agent: ['Cameron', 'Meeting assistant', 'Billing assistant'][i],
      });
      if (i === 0)
        Object.assign(plan, {
          title: 'Quote follow-up',
          task: 'Find open estimates and draft a follow-up. Keep it private.',
          limits:
            'Never promise availability, change the price or contact someone who has opted out.',
        });
      if (i === 1)
        Object.assign(plan, {
          owner: 'Project lead',
          backup: 'Coordinator',
          tool: 'Approved meeting notes',
          trigger: 'A project meeting ends.',
          due: 'Same business day',
          metric: 'Correct draft tasks per meeting',
          fallback:
            'Use the approved agenda and check commitments with the team.',
          limits: 'Do not distribute notes or assign unconfirmed tasks.',
        });
      if (i === 2) {
        Object.assign(plan, {
          title: 'Payment reminders',
          owner: 'Finance lead',
          backup: 'Bookkeeper',
          tool: 'Accounting register',
          trigger: 'An invoice appears overdue.',
          due: 'Next business day',
          metric: 'Number of disputed notices',
          fallback: 'Reconcile payments by hand and hold unconfirmed notices.',
          limits: 'No automatic collections, notices or charges.',
        });
        plan.risks[1] = { likelihood: 3, impact: 5 };
      }
      return { id, plan, value: sampleValue(i) };
    }
  );
  c.notes = c.items.map((t, i) => ({
    ...blankNote(t.id),
    access: {
      read: i !== 2,
      draft: i !== 2,
      request: false,
      scope: [
        'Approved quote ID, due date and current terms',
        'Decisions from approved project notes',
        '',
      ][i],
    },
  }));
  c.recovery.links = [
    { id: 'W01', from: [], limit: 45 },
    { id: 'W02', from: [], limit: 60 },
    { id: 'W03', from: ['W01'], limit: 90 },
  ];
  return c;
}
export function today(d = new Date()) {
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
export function validDay(day: string) {
  return (
    /^20\d\d-\d\d-\d\d$/.test(day) &&
    Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().slice(0, 10) === day
  );
}
// Keep the original cadence across short months, leap years and late reviews.
export function nextReview(due: string, cycle: Client['cycle'], asOf: string) {
  if (!validDay(due) || !validDay(asOf))
    throw new Error('Set a valid review date.');
  const first = new Date(due);
  const through = new Date(asOf);
  if (first > through) return due;
  if (cycle === 'Weekly') {
    const weeks = Math.floor((+through - +first) / 604800000) + 1;
    return new Date(+first + weeks * 604800000).toISOString().slice(0, 10);
  }
  const interval = cycle === 'Monthly' ? 1 : 3;
  const y = first.getUTCFullYear(),
    m = first.getUTCMonth();
  let jump =
    interval *
    Math.floor(
      ((through.getUTCFullYear() - y) * 12 + through.getUTCMonth() - m) /
        interval
    );
  for (; ; jump += interval) {
    const n = m + jump,
      last = new Date(Date.UTC(y, n + 1, 0)).getUTCDate();
    const date = new Date(Date.UTC(y, n, Math.min(last, first.getUTCDate())));
    if (date > through) return date.toISOString().slice(0, 10);
  }
}
export function recordReview(
  c: Client,
  day: string,
  reviewer: string,
  decision: Review['decision'],
  note: string
): Client {
  if (
    !validDay(day) ||
    !reviewer.trim() ||
    !note.trim() ||
    !outcomes.includes(decision) ||
    !c.next ||
    !c.owner.trim()
  )
    throw new Error(
      'Set a review owner, date, reviewer and next action first.'
    );
  if (c.history.some((r) => r.day === day))
    throw new Error('A review is already recorded for today.');
  const anchor = c.anchor || c.next;
  const next = c.next > day ? c.next : nextReview(anchor, c.cycle, day);
  if (!validDay(next)) throw new Error('Choose an earlier review date.');
  if (c.history.length >= 250)
    throw new Error('Save an archive before starting a new review series.');
  return {
    ...c,
    next,
    anchor,
    history: [
      { day, reviewer: reviewer.trim(), decision, note: note.trim(), next },
      ...c.history,
    ],
  };
}
export function calendar(c: Client, stamp: Date) {
  if (!validDay(c.next) || !c.owner.trim())
    throw new Error('Set a date and review owner.');
  const nth = Number((c.anchor || c.next).slice(-2));
  const rule =
    c.cycle === 'Weekly'
      ? 'FREQ=WEEKLY'
      : 'FREQ=MONTHLY;INTERVAL=' +
        (c.cycle === 'Monthly' ? 1 : 3) +
        (nth > 28
          ? ';BYMONTHDAY=' +
            Array.from({ length: nth - 27 }, (_, i) => i + 28).join(',') +
            ';BYSETPOS=-1'
          : '');
  const escape = (x: string) =>
    x
      .replace(/\\/g, '\\\\')
      .replace(/\r\n|[\r\n]/g, '\\n')
      .replace(/[,;]/g, '\\$&');
  const fold = (line: string) => {
    let len = 0,
      output = '';
    for (const char of line) {
      const width = new TextEncoder().encode(char).length;
      if (len + width > 74) {
        output += '\r\n ';
        len = 1;
      }
      output += char;
      len += width;
    }
    return output;
  };
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Workflow Reviews//EN',
    'BEGIN:VEVENT',
    'UID:' + c.id + '@reviews.cofounder.cx',
    'DTSTAMP:' +
      stamp
        .toISOString()
        .replace(/[-:]/g, '')
        .replace(/\.\d+Z/, 'Z'),
    'DTSTART;VALUE=DATE:' + c.next.replace(/-/g, ''),
    'RRULE:' + rule,
    'SUMMARY:Workflow review - ' + escape(c.name),
    'DESCRIPTION:Review blocked work and continuity drills with ' +
      escape(c.owner) +
      '.',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]
    .map(fold)
    .join('\r\n');
}
export function noteFor(c: Client, id: string) {
  return c.notes.find((n) => n.id === id) ?? blankNote(id);
}
export function updateNote(c: Client, n: Notes): Client {
  const notes = c.notes.map((item) => (item.id === n.id ? n : item));
  const old = noteFor(c, n.id).access;
  if (
    (Object.keys(old) as (keyof Access)[]).every((k) => old[k] === n.access[k])
  )
    return { ...c, notes };
  // Re-check this workflow and any rehearsal that depended on its old access.
  const items = c.items.map((row) =>
    row.id === n.id
      ? {
          ...row,
          plan: { ...row.plan, attested: [false, false, false, false] },
        }
      : row
  );
  const links = c.recovery.links.map((l) =>
    l.id === n.id ? { ...l, scope: undefined } : l
  );
  return {
    ...c,
    notes,
    items,
    recovery: pruneRecovery({ ...c.recovery, links }, items),
  };
}
function sameContext(p: Plan, q: Plan) {
  return (
    [
      'id',
      'title',
      'task',
      'check',
      'owner',
      'tool',
      'agent',
      'workflow',
      'trigger',
      'limits',
      'backup',
      'fallback',
      'reviewer',
      'threshold',
      'allowDraft',
    ] as const
  ).every((k) => p[k] === q[k]);
}
export function setItems(c: Client, incoming: Opportunity[]): Client {
  const notes: Notes[] = [];
  const items = incoming.map((row) => {
    const prev = c.items.find((x) => x.id === row.id);
    const changed =
      prev &&
      (!sameContext(prev.plan, row.plan) ||
        prev.value.action !== row.value.action);
    const note = noteFor(c, row.id);
    notes.push(changed ? { ...note, access: blankNote(row.id).access } : note);
    return {
      ...row,
      plan: {
        ...row.plan,
        brand: c.brand,
        client: c.name,
        ...(changed ? { attested: [false, false, false, false] } : {}),
      },
    };
  });
  return {
    ...c,
    items,
    notes,
    weeks: c.weeks.filter((w) => items.some((item) => item.id === w.id)),
    recovery: pruneRecovery(c.recovery, items),
  };
}
export const actions = [
  'Read source',
  'Prepare draft',
  'Request a change',
  'Send to customer',
  'Publish',
  'Make a payment',
] as const;
export function decide(
  item: Opportunity,
  access: Access,
  action: (typeof actions)[number],
  verified: boolean
) {
  if (
    !verified ||
    !item.plan.agent.trim() ||
    item.plan.agent.trim().toLowerCase() === 'unassigned' ||
    !item.plan.tool.trim() ||
    !access.scope.trim()
  )
    return 'Blocked · verify agent, source and allowed fields';
  if (item.value.action === 'Prohibited or uncertain')
    return 'Blocked · action is outside confirmed scope';
  if (
    action === 'Send to customer' ||
    action === 'Publish' ||
    action === 'Make a payment'
  )
    return 'Blocked · no execution authority';
  if (
    !access.read ||
    (action === 'Prepare draft' && !access.draft) ||
    (action === 'Request a change' && !access.request)
  )
    return 'Blocked · permission is off';
  const a = assessment(item.plan);
  if (a.stops.length || a.gaps.length || item.plan.paused || a.top >= 10)
    return 'Hold · check the SOP and risk assessment';
  if (
    action === 'Request a change' ||
    item.value.action !== 'Private read or draft' ||
    (action === 'Prepare draft' && !item.plan.allowDraft)
  )
    return 'Human review required';
  return 'Permitted in a private rehearsal';
}
