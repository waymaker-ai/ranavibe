import ideas from '../assessment/ideas.json';
import {
  assessment,
  emptyPlan,
  template,
  type Idea,
  type Plan,
} from '../assessment/model';

// The original discovery deck and the handoff exercises use the same record.
// The tool names describe proposed sources only. Adding a job connects nothing.
const handoffs: [string, string, string, string][] = [
  [
    'Solo',
    'Turn meeting notes into draft tasks',
    'Notes, Task list',
    'Compare each action to the original notes. Ask before assigning unclear ownership.',
  ],
  [
    'Solo',
    'Find leads waiting for a reply',
    'CRM, Shared inbox',
    'Read the last conversation and confirm no one replied. Leave external messages as drafts.',
  ],
  [
    'Solo',
    'Group receipts by project',
    'Expense folder, Project list',
    'Compare totals to source documents. Leave unrecognized charges unassigned.',
  ],
  [
    'Any team',
    'Detect duplicate intake requests',
    'Intake form, CRM',
    'Check the latest source. Hold both records if the identifiers disagree.',
  ],
  [
    'Any team',
    'Flag tasks with no backup',
    'Task list, Coverage schedule',
    'Check planned absences manually. Escalate uncovered deadlines without assigning access.',
  ],
  [
    'Any team',
    'Compare tool renewals with use',
    'Vendor list, Subscription register',
    'Check active workflows with their owners. Hold any cancellation until authorized.',
  ],
  [
    'Growing team',
    'Reconcile approved hours before billing',
    'Time tracker, Project board',
    'Match approved scope and rates to recorded hours. Hold mismatches for the billing lead.',
  ],
  [
    'Growing team',
    'Prepare an access review',
    'Role directory, App inventory',
    'Use a dated access list from IT. Route discrepancies for review. Never change access on this checklist.',
  ],
  [
    'Growing team',
    'Catch a change in an AI assistant’s output',
    'Test cases, AI assistant',
    'Repeat the reference cases and compare decisions. Stop release if a prohibited action is suggested.',
  ],
  [
    'Field services',
    'Find estimates waiting on a site visit',
    'Quote tracker, Team calendar',
    'Check the current estimate and booking. Confirm ownership before drafting a follow-up.',
  ],
  [
    'Professional services',
    'Find project changes missing approval',
    'Project board, Scope register',
    'Read the latest scope. Hold extra work until the authorized reviewer confirms the change.',
  ],
  [
    'Booking studio',
    'Find a match for a canceled slot',
    'Team calendar, Waitlist',
    'Check consent and the latest availability. Keep every offer pending until the slot is confirmed.',
  ],
  [
    'Retail',
    'Reconcile returns with inventory',
    'Order log, Stock ledger',
    'Compare returned quantities with received items. Hold stock changes and refunds for approval.',
  ],
  [
    'Multi-site',
    'Compare exceptions across locations',
    'Local checklist, Policy register',
    'Check local variations with each site manager. Keep approved exceptions in place.',
  ],
  [
    'Agency',
    'Find conflicting versions before release',
    'Asset library, Approval log',
    'Compare the approved version with the release candidate. Hold release if either reference is missing.',
  ],
];

type Starter = Idea & { tool?: string };
export const catalog: Starter[] = [
  ...ideas,
  ...handoffs.map(([group, title, tool, check]) => ({
    title,
    task: title + '.',
    tool,
    check,
    group:
      group === 'Solo'
        ? 'Individuals'
        : group === 'Growing team'
          ? 'Growing teams'
          : group,
  })),
];

export const actions = [
  'Private read or draft',
  'Internal change',
  'External or consequential',
  'Prohibited or uncertain',
] as const;
export const goals = [
  'Capacity',
  'Required control',
  'Quality or growth',
] as const;
export const bases = ['Estimate', 'Observed baseline'] as const;
export const decisions = [
  'Search pending',
  'Reuse',
  'Extend',
  'New with reason',
  'Simplify or remove',
] as const;
const limits = {
  volume: 1_000_000,
  before: 525_600,
  after: 525_600,
  review: 525_600,
  rate: 100_000,
  monthly: 1_000_000_000,
  cash: 1_000_000_000,
  setup: 100_000,
  upfront: 1_000_000_000,
  revenue: 1_000_000_000,
  margin: 100,
};
export type Figure = keyof typeof limits;
export const figures = Object.keys(limits) as Figure[];
export type ValueInputs = Record<Figure, number | null> & {
  basis: (typeof bases)[number];
  action: (typeof actions)[number];
  goal: (typeof goals)[number];
  decision: (typeof decisions)[number];
  proof: string;
};
export type Opportunity = { id: string; plan: Plan; value: ValueInputs };

export function newValue(): ValueInputs {
  return {
    volume: null,
    before: null,
    after: null,
    review: null,
    rate: null,
    setup: null,
    upfront: null,
    cash: null,
    monthly: null,
    revenue: null,
    margin: null,
    basis: 'Estimate',
    goal: 'Capacity',
    decision: 'Search pending',
    proof: '',
    action: 'Prohibited or uncertain',
  };
}

export function sampleValue(index: number): ValueInputs {
  const common: ValueInputs = {
    ...newValue(),
    volume: 60,
    before: 10,
    after: 1,
    review: 2,
    rate: 40,
    setup: 3,
    upfront: 0,
    cash: 0,
    monthly: 20,
    revenue: 0,
    basis: 'Observed baseline',
    proof: 'Fictional baseline ' + (index + 1),
    decision: 'Reuse',
    action: 'Private read or draft',
  };
  if (index === 1)
    return {
      ...common,
      volume: 12,
      before: 15,
      review: 4,
      monthly: 15,
      setup: 2,
    };
  if (index === 2)
    return {
      ...common,
      volume: 85,
      before: 9,
      review: 1,
      action: 'External or consequential',
    };
  return common;
}

export function figureError(key: Figure, v: number): string {
  const min = key === 'volume' ? 1 : key === 'before' ? 0.01 : 0;
  if (!Number.isFinite(v) || v < min || v > limits[key])
    return 'Enter ' + min + ' to ' + limits[key].toLocaleString('en-US') + '.';
  if (key === 'volume' && !Number.isInteger(v))
    return 'Use a whole number of cases.';
  if (Math.round(v * 100) / 100 !== v) return 'Use up to two decimal places.';
  return '';
}
function record(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== 'object' || Array.isArray(v))
    throw new Error('Check the workflow estimates.');
  return v as Record<string, unknown>;
}
function choice<T extends string>(v: unknown, list: readonly T[]): T {
  const item = list.find((k) => k === v);
  if (!item) throw new Error('Check the workflow classification.');
  return item;
}
export function readValue(v: unknown): ValueInputs {
  const r = record(v),
    out = newValue();
  for (const k of figures) {
    const x = r[k];
    if (x !== null && (typeof x !== 'number' || figureError(k, x)))
      throw new Error('Check the value for ' + k + '.');
    out[k] = x;
  }
  out.basis = choice(r.basis, bases);
  out.action = choice(r.action, actions);
  out.goal = choice(r.goal, goals);
  out.decision = choice(r.decision, decisions);
  if (
    typeof r.proof !== 'string' ||
    r.proof.length > 120 ||
    /[\u0000-\u001f\u007f]/.test(r.proof)
  )
    throw new Error('Use a short reference for baseline evidence.');
  out.proof = r.proof;
  return out;
}
export function readPlannerValue(flow: unknown): ValueInputs {
  const f = record(flow),
    v = newValue();
  const fromMap =
    typeof f.job === 'string' && ('remaining' in f || 'minutes' in f);
  const row: Record<string, unknown> = fromMap
    ? {
        volume: f.volume,
        before: f.minutes,
        after: f.remaining,
        // Studio already counts review inside remaining minutes. Setup is a dollar amount.
        review: f.remaining == null ? null : 0,
        rate: f.rate,
        monthly: f.monthly,
        upfront: f.setup,
        setup: f.setup == null ? null : 0,
      }
    : f;
  for (const k of figures) {
    const x = row[k];
    if (x == null || (typeof x === 'string' && x.trim() === '')) continue;
    if (
      typeof x !== 'number' &&
      !(typeof x === 'string' && /^\d+(?:\.\d+)?$/.test(x.trim()))
    )
      throw new Error('Check the imported value for ' + k + '.');
    v[k] = Number(x);
  }
  for (const k of ['basis', 'decision', 'action', 'goal'] as const) {
    if (!fromMap && f[k] != null && f[k] !== '')
      Object.assign(v, { [k]: f[k] });
  }
  if (typeof f.proof === 'string')
    v.proof = f.proof.replace(/\s+/g, ' ').trim().slice(0, 120);
  // An old forecast never supplies an approval, a new sales estimate or a current risk sign-off.
  return readValue(v);
}

function cents(n: number | null): number | null {
  return n === null
    ? null
    : (Math.sign(n) * Math.round((Math.abs(n) + Number.EPSILON) * 100)) / 100 ||
        0;
}

export function economics({ value: v }: Opportunity) {
  const hours =
    v.volume === null ||
    v.before === null ||
    v.after === null ||
    v.review === null
      ? null
      : (v.volume *
          (Math.round(v.before * 100) -
            Math.round(v.after * 100) -
            Math.round(v.review * 100))) /
        6000;
  const capacity = hours === null || v.rate === null ? null : hours * v.rate;
  const grossProfit =
    v.revenue === 0
      ? 0
      : v.revenue === null || v.margin === null
        ? null
        : (v.revenue * v.margin) / 100;
  const investment =
    v.upfront === null || v.setup === null || v.rate === null
      ? null
      : v.upfront + v.setup * v.rate;
  const net =
    capacity === null ||
    grossProfit === null ||
    v.cash === null ||
    v.monthly === null
      ? null
      : capacity + grossProfit + v.cash - v.monthly;
  // Rounded monthly values must not be reused for the three-month comparison.
  const quarter =
    net === null || investment === null ? null : net * 3 - investment;
  const payback =
    investment !== null && net !== null && net > 0 && cents(net) !== 0
      ? investment / net
      : null;
  return {
    hours: cents(hours),
    capacity: cents(capacity),
    revenue: v.revenue,
    grossProfit: cents(grossProfit),
    net: cents(net),
    investment: cents(investment),
    quarter: cents(quarter),
    payback,
  };
}

export function priority(item: Opportunity) {
  const { plan, value: v } = item;
  const a = assessment(plan);
  if (v.action === 'Prohibited or uncertain' || a.top >= 17) return 'Stop';
  if (plan.paused) return 'Paused';
  if (v.action !== 'Private read or draft' || a.top >= 10)
    return 'Specialist review';
  if (a.stops.length || a.gaps.length || !plan.metric.trim())
    return 'Complete safeguards';
  if (v.goal === 'Required control') return 'Required control';
  if (v.decision === 'Simplify or remove') return 'Simplify first';
  if (
    v.decision === 'Search pending' ||
    (v.decision === 'New with reason' && !plan.record.trim())
  )
    return 'Check for reuse';
  const { quarter } = economics(item);
  if (quarter === null || v.basis !== 'Observed baseline' || !v.proof.trim())
    return 'Measure first';
  return quarter > 0 ? 'Private rehearsal' : 'Review costs';
}

// A required control has its own review lane and cannot be dropped on ROI.
// Risk and control status are visible even for an enticing financial projection.
function lane(item: Opportunity) {
  const p = priority(item);
  if (p === 'Stop') return 6;
  if (p === 'Paused') return 5;
  if (p === 'Specialist review') return 4;
  if (p === 'Private rehearsal') return 0;
  if (item.value.goal === 'Required control') return 1;
  if (p === 'Simplify first' || p === 'Review costs') return 3;
  return 2;
}
export function rank(items: Opportunity[]) {
  return items
    .map((item) => {
      const risk = assessment(item.plan).top;
      return {
        item,
        lane: lane(item),
        risk,
        band: risk >= 17 ? 3 : risk >= 10 ? 2 : risk >= 5 ? 1 : 0,
        quarter: economics(item).quarter,
      };
    })
    .sort(
      (a, b) =>
        a.lane - b.lane ||
        a.band - b.band ||
        Number(a.quarter === null) - Number(b.quarter === null) ||
        (b.quarter ?? 0) - (a.quarter ?? 0) ||
        a.risk - b.risk
    )
    .map((x) => x.item);
}

export function starterPlan(idea: Starter | string, id: string): Plan {
  const plan =
    typeof idea === 'string'
      ? { ...emptyPlan(), title: idea.trim() }
      : { ...template(idea), ...(idea.tool ? { tool: idea.tool } : {}) };
  return { ...plan, id, allowDraft: false };
}

function words(s: string) {
  const mapped = s
    .toLowerCase()
    .replace(/\b(?:quotes?|estimates?|bids?|proposals?)\b/g, 'quote')
    .replace(
      /\b(?:leads?|enquir(?:y|ies)|inquir(?:y|ies)|prospects?)\b/g,
      'lead'
    )
    .replace(/\b(?:e-?mails?|inbox|messages?|repl(?:y|ies))\b/g, 'inbox')
    .replace(/\b(?:bookings?|schedules?|appointments?|calendar)\b/g, 'booking')
    .replace(
      /\b(?:invoices?|bills?|unpaid|receivables?|billing|payments?)\b/g,
      'invoice'
    )
    .replace(/\bfollow[ -]?ups?\b/g, 'followup');
  return [
    ...new Set(
      mapped
        .split(/[^a-z0-9]+/)
        .map((w) => (w.length > 4 ? w.replace(/s$/, '') : w))
        .filter(
          (w) =>
            w.length > 1 &&
            ![
              'the',
              'to',
              'we',
              'us',
              'our',
              'and',
              'for',
              'new',
              'can',
              'my',
              'how',
              'have',
              'of',
              'are',
              'every',
              'each',
              'day',
              'do',
              'me',
              'make',
              'daily',
              'need',
              'when',
              'by',
              'that',
              'this',
              'is',
              'on',
              'an',
              'from',
              'with',
              'in',
            ].includes(w)
        )
    ),
  ];
}
export function discover(query: string, group: string) {
  const text = query.trim().toLowerCase(),
    tokens = words(query);
  return catalog
    .filter((i) => !group || i.group === group)
    .map((idea) => {
      const target = [idea.title, idea.task, idea.check, idea.tool, idea.group]
        .join(' ')
        .toLowerCase();
      const tokensIn = words(target);
      const score =
        (text && idea.title.toLowerCase().includes(text) ? 10 : 0) +
        (text && target.includes(text) ? 3 : 0) +
        tokens.reduce(
          (sum, w) => sum + Number(tokensIn.some((t) => t.startsWith(w))),
          0
        );
      return { idea, score };
    })
    .filter((row) => !text || row.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((row) => row.idea);
}
export function matches(items: Opportunity[], name: string) {
  const original = words(name);
  return items.filter((item) => {
    const title = words(item.plan.title);
    return (
      original.some((w) => title.includes(w)) ||
      item.plan.title.toLowerCase() === name.toLowerCase()
    );
  });
}

/** Inspect only the lines the user supplies. No jobs or permissions change. */
export function routineFindings(source: string, items: Opportunity[]) {
  const tasks = source
    .split(/\r\n?|\n/)
    .map((s) =>
      s
        .replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '')
        .replace(/\s+/g, ' ')
        .trim()
    )
    .filter(Boolean);
  if (!tasks.length) throw new Error('Enter at least one task.');
  if (tasks.length > 20) throw new Error('Use up to 20 tasks at a time.');
  const groups = new Map<string, { task: string; copies: number }>();
  for (const task of tasks) {
    if (task.length > 240 || /[\u0000-\u001f\u007f]/.test(task))
      throw new Error(
        'Use a short plain-text task of up to 240 characters on each line.'
      );
    const key = task.toLowerCase().replace(/[.?!]+$/, '');
    const prior = groups.get(key);
    if (prior) prior.copies++;
    else groups.set(key, { task, copies: 1 });
  }
  return [...groups.values()].map((r) => ({
    ...r,
    existing: matches(items, r.task)
      .map((name) => name.plan.title)
      .slice(0, 2),
    suggestion: discover(r.task, '')[0]?.title,
  }));
}
