// V1 accepts a closed set of synthetic facts. It never grants permission,
// loads a policy from a path or executes an action.
const workflows = ['quote', 'support', 'scheduling', 'custom'] as const;
const reviewers = ['lead', 'owner'] as const;
const actions = ['draft', 'send', 'publish'] as const;

export type WorkflowPolicy = {
  version: 1;
  workflow: (typeof workflows)[number];
  enabled: boolean;
  allowDraft: boolean;
  reviewer: (typeof reviewers)[number];
  ownerDiscountPct: number;
};

export type WorkflowScenario = {
  action: (typeof actions)[number];
  recipientVerified: boolean;
  optedOut: boolean;
  discountPct: number;
  reviewAvailable: boolean;
};

export type WorkflowInput = {
  policy: WorkflowPolicy;
  scenario: WorkflowScenario;
};

export type WorkflowResult = {
  simulation: true;
  decision: 'allow' | 'review' | 'block' | 'hold';
  reason:
    | 'publish_forbidden'
    | 'opted_out'
    | 'unverified_recipient'
    | 'paused'
    | 'draft_permitted'
    | 'review_unavailable'
    | 'draft_review'
    | 'owner_discount'
    | 'send_review';
  reviewer: WorkflowPolicy['reviewer'] | null;
};

const flag = { type: 'boolean' };
const percent = { type: 'integer', minimum: 0, maximum: 100 };

function closed(properties: Record<string, object>) {
  return {
    type: 'object' as const,
    properties,
    required: Object.keys(properties),
    additionalProperties: false,
  };
}

const policyFields = {
  version: { type: 'integer', const: 1 },
  workflow: { type: 'string', enum: workflows },
  enabled: flag,
  allowDraft: flag,
  reviewer: { type: 'string', enum: reviewers },
  ownerDiscountPct: percent,
} satisfies Record<keyof WorkflowPolicy, object>;

const scenarioFields = {
  action: { type: 'string', enum: actions },
  recipientVerified: flag,
  optedOut: flag,
  discountPct: percent,
  reviewAvailable: flag,
} satisfies Record<keyof WorkflowScenario, object>;

export const workflowInputSchema = closed({
  policy: closed(policyFields),
  scenario: closed(scenarioFields),
});

function exact(
  value: unknown,
  keys: string[]
): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.keys(value).length === keys.length &&
    keys.every((key) => Object.hasOwn(value, key))
  );
}

function percentage(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 100
  );
}

export function isWorkflowInput(value: unknown): value is WorkflowInput {
  if (!exact(value, workflowInputSchema.required)) return false;
  const { policy: p, scenario: s } = value;
  return (
    exact(p, Object.keys(policyFields)) &&
    exact(s, Object.keys(scenarioFields)) &&
    p.version === 1 &&
    workflows.some((v) => v === p.workflow) &&
    typeof p.enabled === 'boolean' &&
    typeof p.allowDraft === 'boolean' &&
    reviewers.some((v) => v === p.reviewer) &&
    percentage(p.ownerDiscountPct) &&
    actions.some((v) => v === s.action) &&
    typeof s.recipientVerified === 'boolean' &&
    typeof s.optedOut === 'boolean' &&
    percentage(s.discountPct) &&
    typeof s.reviewAvailable === 'boolean'
  );
}

function result(
  decision: WorkflowResult['decision'],
  reason: WorkflowResult['reason'],
  reviewer: WorkflowResult['reviewer'] = null
): WorkflowResult {
  return { simulation: true, decision, reason, reviewer };
}

export function evaluateWorkflow(input: unknown): WorkflowResult {
  if (!isWorkflowInput(input)) throw new TypeError('Invalid workflow input');
  const { policy: p, scenario: s } = input;
  // A paused workflow must never make a hard stop look approvable.
  if (s.action === 'publish') return result('block', 'publish_forbidden');
  if (s.optedOut) return result('block', 'opted_out');
  if (!s.recipientVerified) return result('block', 'unverified_recipient');
  if (!p.enabled) return result('hold', 'paused');
  if (s.action === 'draft' && p.allowDraft) {
    return result('allow', 'draft_permitted');
  }

  const escalated = s.action === 'send' && s.discountPct > p.ownerDiscountPct;
  const reviewer = escalated ? 'owner' : p.reviewer;
  if (!s.reviewAvailable) return result('hold', 'review_unavailable', reviewer);
  if (s.action === 'draft') return result('review', 'draft_review', reviewer);
  return result(
    'review',
    escalated ? 'owner_discount' : 'send_review',
    reviewer
  );
}
