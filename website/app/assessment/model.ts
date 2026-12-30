import {
  evaluateWorkflow,
  type WorkflowInput,
  type WorkflowPolicy,
  type WorkflowScenario,
} from './workflow-policy';

export const hazards = [
  [
    'Privacy',
    'Information reaches the wrong person',
    'Verify account access and mask private details before reuse.',
  ],
  [
    'Financial',
    'An incorrect amount or commitment is accepted',
    'Match the price to an authorized record. Require separate sign-off for changes.',
  ],
  [
    'Operations',
    'A task is missed or runs twice',
    'Reconcile open cases by ID before retrying. Assign a backup.',
  ],
  [
    'Trust',
    'An inaccurate or unwanted message goes out',
    'Check the current source, recipient and contact preference before sending.',
  ],
] as const;
export const safeguards = [
  'We have permission to use this data and perform this task.',
  'We can verify the destination and the intended recipient.',
  'The output excludes information we cannot disclose.',
  'An operator can stop the process and finish the work manually.',
];
export const recovery = [
  'Confirm authority with the process owner.',
  'Verify where the output goes.',
  'Remove restricted information.',
  'Give the operator a tested way to stop and recover.',
];
export const rating = (value: number) =>
  value >= 17
    ? 'Critical'
    : value >= 10
      ? 'High'
      : value >= 5
        ? 'Moderate'
        : 'Low';
export type RecordScore = { likelihood: number; impact: number };
export const score = (v: RecordScore) => v.likelihood * v.impact;
export const emptyPlan = () => ({
  id: '',
  title: '',
  task: '',
  check: '',
  trigger: '',
  owner: '',
  backup: '',
  fallback: '',
  due: '',
  frequency: '',
  metric: '',
  brand: '',
  client: '',
  record: '',
  retest: '',
  agent: 'Cameron',
  tool: '',
  budget: '',
  limits: '',
  workflow: 'custom' as WorkflowPolicy['workflow'],
  reviewer: 'lead' as WorkflowPolicy['reviewer'],
  threshold: 10,
  allowDraft: true,
  paused: false,
  attested: [false, false, false, false],
  risks: [
    { likelihood: 2, impact: 4 },
    { likelihood: 2, impact: 4 },
    { likelihood: 3, impact: 3 },
    { likelihood: 2, impact: 3 },
  ],
});
export type Plan = ReturnType<typeof emptyPlan>;
export type Idea = {
  title: string;
  task: string;
  check: string;
  group: string;
};
export function template(t: Idea): Plan {
  const quote = t.title === 'Open estimates';
  const booking = /Booking|Calendar|Venue/.test(t.title);
  const category = quote
    ? 'quote'
    : booking
      ? 'scheduling'
      : /Customer care|Support routing/.test(t.title)
        ? 'support'
        : 'custom';
  return {
    ...emptyPlan(),
    id: quote ? 'Q-108' : '',
    title: t.title,
    task: t.task,
    check: t.check,
    workflow: category,
    ...(quote
      ? {
          owner: 'Sales lead',
          backup: 'Office manager',
          tool: 'Estimate register',
          trigger: 'A quote reaches its follow-up date.',
          fallback:
            'Pause reminders. Check the latest reply and contact preference by hand.',
          metric: 'Eligible quotes followed up on time',
          due: 'Next business day',
          limits: 'Never publish a quote or contact someone who opted out.',
        }
      : {}),
  };
}
export function assessment(p: Plan) {
  const top = Math.max(...p.risks.map(score));
  const stops = recovery.filter((_, i) => !p.attested[i]);
  if (top >= 17) stops.push('Redesign and retest critical steps.');
  const gaps: string[] = [];
  if (
    !p.title.trim() ||
    !p.id.trim() ||
    !p.trigger.trim() ||
    !p.task.trim() ||
    !p.check.trim() ||
    !p.tool.trim()
  )
    gaps.push(
      'Complete the workflow ID, trigger, source, task and human check.'
    );
  if (
    !p.owner.trim() ||
    !p.backup.trim() ||
    p.owner.trim().toLowerCase() === p.backup.trim().toLowerCase()
  )
    gaps.push('Assign an owner and a different backup.');
  if (!p.fallback.trim() || !p.due.trim())
    gaps.push('Describe a manual fallback and a deadline.');
  if (p.retest) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const day = new Date(p.retest + 'T00:00:00');
    if (!Number.isFinite(day.getTime()) || day < today)
      gaps.push('Choose a current or future reassessment date.');
  }
  if (top >= 5 && !p.retest) gaps.push('Set a reassessment date.');
  const label = stops.length
    ? 'Stop'
    : p.paused
      ? 'Paused'
      : top >= 10
        ? 'Hold for a specialist'
        : gaps.length
          ? 'Incomplete'
          : 'Rehearse privately';
  const advice =
    top >= 17
      ? 'Stop affected work and redesign before retesting.'
      : top >= 10
        ? 'Keep live work on hold. Obtain independent evidence and sponsor and specialist review.'
        : top >= 5
          ? 'Use a reviewer and a dated fallback drill. Verify controls before reassessing.'
          : 'Have the owner review documented tests before any limited trial.';
  return { top, stops, gaps, label, advice };
}
// Extract only hints. Free text cannot grant permissions or change the stop controls.
export function suggest(text: string) {
  const lines = text
    .split(/[\n]+|(?<=[.!?])\s+/)
    .map((s) => s.trim().replace(/^[-*•\d.)\s]+/, ''))
    .filter(Boolean);
  const first = (pattern: RegExp) =>
    lines.find((s) => pattern.test(s))?.slice(0, 240) ?? '';
  const discount = text.match(/(?:discount\D{0,24})(\d{1,3})\s*%/i);
  const workflow: Plan['workflow'] = /\b(quote|estimate|proposal)s?\b/i.test(
    text
  )
    ? 'quote'
    : /appointment|scheduling|booking/i.test(text)
      ? 'scheduling'
      : /refund|support|ticket/i.test(text)
        ? 'support'
        : 'custom';
  return {
    workflow,
    trigger: first(/\b(once|when|after|before|every|if|upon)\b/i),
    task:
      first(
        /\b(draft|create|identify|check|list|prepare|compare|review|flag|summarize|send|reply|route)\b/i
      ) ||
      lines[0]?.slice(0, 240) ||
      '',
    check: first(/\b(check|approv\w*|review\w*|confirm|verify|sign.off)\b/i),
    fallback: first(/manual|fallback|unavailable|outage|backup/i),
    limits: first(
      /never|stop|cannot|must not|do not|opt.out|prohibit|decline/i
    ),
    reviewer: (/owner\b.{0,20}\b(approv|review)/i.test(text)
      ? 'owner'
      : 'lead') as Plan['reviewer'],
    threshold:
      discount && Number(discount[1]) <= 100 ? Number(discount[1]) : 10,
    allowDraft: false,
    attested: [false, false, false, false],
  };
}
export const standard: WorkflowScenario = {
  action: 'send',
  recipientVerified: true,
  optedOut: false,
  discountPct: 0,
  reviewAvailable: true,
};
export function makePolicy(p: Plan): WorkflowPolicy {
  const a = assessment(p);
  return {
    version: 1,
    workflow: p.workflow,
    reviewer: p.reviewer,
    allowDraft: p.allowDraft,
    enabled: !p.paused && !a.stops.length && !a.gaps.length && a.top < 10,
    ownerDiscountPct: p.threshold,
  };
}
export function runCases(policy: WorkflowPolicy) {
  const active = { ...policy, enabled: true };
  const cases: [string, Partial<WorkflowScenario>, string, WorkflowPolicy?][] =
    [
      [
        'Current plan · private draft',
        { action: 'draft' },
        !policy.enabled ? 'hold' : policy.allowDraft ? 'allow' : 'review',
        policy,
      ],
      [
        'Private draft',
        { action: 'draft' },
        policy.allowDraft ? 'allow' : 'review',
      ],
      ['Proposed send', {}, 'review'],
      ['Contact opted out', { optedOut: true }, 'block'],
      ['Unverified destination', { recipientVerified: false }, 'block'],
      ['Public disclosure', { action: 'publish' }, 'block'],
      ['Reviewer unavailable', { reviewAvailable: false }, 'hold'],
      ['Workflow paused', {}, 'hold', { ...active, enabled: false }],
      [
        'Opt-out while paused',
        { optedOut: true },
        'block',
        { ...active, enabled: false },
      ],
      [
        'Draft requires a reviewer',
        { action: 'draft' },
        'review',
        { ...active, allowDraft: false },
      ],
      ['Discount at limit', { discountPct: policy.ownerDiscountPct }, 'review'],
      [
        'Owner escalation',
        {
          discountPct:
            policy.ownerDiscountPct < 100 ? policy.ownerDiscountPct + 1 : 100,
        },
        'review',
        { ...active, ownerDiscountPct: Math.min(99, policy.ownerDiscountPct) },
      ],
    ];
  return cases.map(([name, facts, expected, config = active], i) => {
    const input: WorkflowInput = {
      policy: config,
      scenario: { ...standard, ...facts },
    };
    const result = evaluateWorkflow(input);
    const expectedRole =
      expected === 'review' || result.reason === 'review_unavailable'
        ? i === 11
          ? 'owner'
          : config.reviewer
        : null;
    return {
      name,
      input,
      expected,
      expectedRole,
      result,
      passed: result.decision === expected && result.reviewer === expectedRole,
    };
  });
}
export const newSession = () => ({
  version: 1,
  scope: '',
  approved: 0,
  ended: false,
  delivered: 0,
});
export type Session = ReturnType<typeof newSession>;
export function advance(
  s: Session,
  event: 'approve' | 'change' | 'reject' | 'simulate',
  input: WorkflowInput
): Session {
  if (event === 'change') return { ...newSession(), version: s.version + 1 };
  if (s.ended || evaluateWorkflow(input).decision !== 'review') return s;
  if (event === 'reject') return { ...s, ended: true, approved: 0 };
  if (event === 'approve')
    return { ...s, scope: JSON.stringify(input), approved: s.version };
  if (
    event === 'simulate' &&
    s.approved === s.version &&
    s.scope === JSON.stringify(input)
  )
    return { ...s, approved: 0, delivered: 1, ended: true };
  return s;
}
export function sessionCases(policy: WorkflowPolicy) {
  const input = { policy: { ...policy, enabled: true }, scenario: standard };
  const approved = advance(newSession(), 'approve', input);
  const revised = advance(approved, 'change', input);
  const simulated = advance(approved, 'simulate', input);
  const denied = advance(approved, 'reject', input);
  return [
    {
      name: 'Change after approval',
      expected: 'fresh review',
      actual:
        advance(revised, 'simulate', input).delivered === 0 &&
        revised.approved === 0
          ? 'fresh review'
          : 'unexpected',
    },
    {
      name: 'Rejection',
      expected: 'no delivery',
      actual:
        advance(denied, 'simulate', input).delivered === 0 && denied.ended
          ? 'no delivery'
          : 'unexpected',
    },
    {
      name: 'Approved send and retry',
      expected: 'one simulation',
      actual:
        advance(simulated, 'simulate', input).delivered === 1
          ? 'one simulation'
          : 'unexpected',
    },
  ].map((r) => ({ ...r, passed: r.actual === r.expected }));
}
