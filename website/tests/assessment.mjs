// Run from the repository root with node --test website/tests/assessment.mjs.
// Compile the actual modules, independent of Next.js, Vitest and browser state.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const website = fileURLToPath(new URL('../', import.meta.url));
const source = join(website, 'app/assessment');
const ideas = require(join(source, 'ideas.json'));

function compile() {
  const out = mkdtempSync(join(tmpdir(), 'cofounder-assessment-'));
  try {
    execFileSync(
      process.execPath,
      [
        require.resolve('typescript/bin/tsc'),
        '--target',
        'ES2022',
        '--module',
        'CommonJS',
        '--strict',
        '--skipLibCheck',
        '--resolveJsonModule',
        '--esModuleInterop',
        '--outDir',
        out,
        join(source, 'model.ts'),
        join(source, 'files.ts'),
      ],
      { cwd: website, stdio: 'inherit' }
    );
    return {
      model: require(join(out, 'model.js')),
      policy: require(join(out, 'workflow-policy.js')),
      files: require(join(out, 'files.js')),
    };
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
}
const { model, policy, files } = compile();

test('website and MCP server ship the same workflow policy', () => {
  const mcp = join(website, '../packages/mcp-server/src/workflow-policy.ts');
  assert.ok(
    readFileSync(join(source, 'workflow-policy.ts')).equals(readFileSync(mcp)),
    'Synchronize both workflow-policy.ts copies before shipping.'
  );
});

const input = (facts = {}, settings = {}) => ({
  policy: {
    version: 1,
    workflow: 'quote',
    enabled: true,
    allowDraft: true,
    reviewer: 'lead',
    ownerDiscountPct: 10,
    ...settings,
  },
  scenario: {
    action: 'send',
    recipientVerified: true,
    optedOut: false,
    discountPct: 0,
    reviewAvailable: true,
    ...facts,
  },
});

function ready() {
  const plan = model.template(
    ideas.find((idea) => idea.title === 'Open estimates')
  );
  plan.attested.fill(true);
  plan.risks = plan.risks.map(() => ({ likelihood: 1, impact: 1 }));
  return plan;
}

test('the ideas catalog produces private, unconfirmed workflows', () => {
  assert.ok(ideas.length >= 63);
  assert.equal(new Set(ideas.map((i) => i.title)).size, ideas.length);
  for (const idea of ideas) {
    const plan = model.template(idea);
    assert.ok(plan.task && plan.check && plan.title === idea.title);
    assert.equal(model.makePolicy(plan).enabled, false, plan.title);
    assert.deepEqual(plan.attested, [false, false, false, false]);
  }
});

test('the most severe risk controls the result, including band edges', () => {
  for (const [n, label] of [
    [1, 'Low'],
    [4, 'Low'],
    [5, 'Moderate'],
    [9, 'Moderate'],
    [10, 'High'],
    [16, 'High'],
    [17, 'Critical'],
    [25, 'Critical'],
  ]) {
    assert.equal(model.rating(n), label);
  }
  for (let likelihood = 1; likelihood <= 5; likelihood++) {
    for (let impact = 1; impact <= 5; impact++) {
      const p = ready();
      p.risks[2] = { likelihood, impact };
      p.retest = '2099-01-01';
      const score = likelihood * impact;
      const result = model.assessment(p);
      assert.equal(result.top, score);
      assert.equal(
        result.label,
        score >= 17
          ? 'Stop'
          : score >= 10
            ? 'Hold for a specialist'
            : 'Rehearse privately'
      );
      assert.equal(model.makePolicy(p).enabled, score < 10);
    }
  }
});

test('missing authority, recipient, disclosure or stop controls each override low risk', () => {
  for (let index = 0; index < 4; index++) {
    const p = ready();
    p.attested[index] = false;
    const result = model.assessment(p);
    assert.equal(result.label, 'Stop');
    assert.deepEqual(result.stops, [model.recovery[index]]);
    assert.equal(model.makePolicy(p).enabled, false);
  }
});

test('a missing backup, fallback or required retest date keeps rehearsal disabled', () => {
  const p = ready();
  assert.equal(model.makePolicy(p).enabled, true);
  for (const fields of [
    { backup: ' SALES LEAD ' },
    { fallback: ' ' },
    { due: '' },
    { trigger: '' },
    { paused: true },
  ]) {
    assert.equal(model.makePolicy({ ...p, ...fields }).enabled, false);
  }
  p.risks[0] = { likelihood: 1, impact: 5 };
  assert.equal(model.assessment(p).label, 'Incomplete');
  assert.equal(model.makePolicy(p).enabled, false);
});

test('SOP text suggests rules without asserting safeguards or draft rights', () => {
  const hints = model.suggest(
    'When an estimate is due, prepare a draft. Owner approves any discount over 12%. Never publish. Use manual fallback during an outage.'
  );
  assert.equal(hints.workflow, 'quote');
  assert.equal(hints.threshold, 12);
  assert.equal(hints.reviewer, 'owner');
  assert.equal(hints.allowDraft, false);
  assert.deepEqual(hints.attested, [false, false, false, false]);
  assert.equal(model.makePolicy({ ...ready(), ...hints }).enabled, false);
});

test('invalid policy and scenario shapes are rejected before evaluation', () => {
  for (const bad of [
    null,
    [],
    {},
    { ...input(), notes: 'ignored' },
    { policy: input().policy },
    input({ action: 'unknown' }),
    input({ optedOut: 0 }),
    input({ recipient: 'unknown' }),
    input({}, { version: 2 }),
    input({}, { enabled: 'true' }),
    input({}, { reviewer: 'unassigned' }),
    ...[-1, 101, 1.5, NaN, null, '10'].flatMap((n) => [
      input({ discountPct: n }),
      input({}, { ownerDiscountPct: n }),
    ]),
  ]) {
    assert.equal(policy.isWorkflowInput(bad), false);
    assert.throws(() => policy.evaluateWorkflow(bad), TypeError);
  }
});

test('hard stops override pause, draft permission and unavailable review', () => {
  for (const enabled of [true, false]) {
    for (const [facts, reason] of [
      [{ action: 'publish' }, 'publish_forbidden'],
      [{ action: 'draft', optedOut: true }, 'opted_out'],
      [{ recipientVerified: false }, 'unverified_recipient'],
    ]) {
      const blocked = input({ ...facts, reviewAvailable: false }, { enabled });
      assert.deepEqual(policy.evaluateWorkflow(blocked), {
        simulation: true,
        decision: 'block',
        reason,
        reviewer: null,
      });
      assert.equal(
        model.advance(model.newSession(), 'approve', blocked).approved,
        0
      );
    }
  }
});

test('sends always need review, discounts above the limit escalate to the owner', () => {
  for (const limit of [0, 10, 100]) {
    for (const discountPct of [0, limit, Math.min(100, limit + 1), 100]) {
      for (const reviewAvailable of [true, false]) {
        const before = input(
          { discountPct, reviewAvailable },
          { ownerDiscountPct: limit }
        );
        const result = policy.evaluateWorkflow(before);
        assert.equal(result.decision, reviewAvailable ? 'review' : 'hold');
        assert.equal(result.reviewer, discountPct > limit ? 'owner' : 'lead');
        assert.equal(result.simulation, true);
      }
    }
  }
});

test('a fresh approval is required for a changed scenario, policy or version', () => {
  const initial = input();
  const approved = model.advance(model.newSession(), 'approve', initial);
  const revised = model.advance(approved, 'change', initial);
  assert.equal(revised.approved, 0);
  assert.equal(model.advance(revised, 'simulate', initial).delivered, 0);
  for (const changed of [
    input({ discountPct: 1 }),
    input({ discountPct: 11 }),
    input({}, { reviewer: 'owner' }),
    input({}, { workflow: 'support' }),
    input({ reviewAvailable: false }),
    input({ optedOut: true }),
    input({}, { enabled: false }),
  ]) {
    assert.equal(model.advance(approved, 'simulate', changed).delivered, 0);
  }
});

test('no simulation before approval, after rejection, or twice for one approval', () => {
  const request = input();
  const start = model.newSession();
  assert.equal(model.advance(start, 'simulate', request).delivered, 0);
  const approved = model.advance(start, 'approve', request);
  const rejected = model.advance(approved, 'reject', request);
  assert.equal(model.advance(rejected, 'simulate', request).delivered, 0);
  assert.equal(model.advance(rejected, 'approve', request).approved, 0);
  const done = model.advance(approved, 'simulate', request);
  assert.equal(done.delivered, 1);
  assert.equal(done.approved, 0);
  assert.equal(done.ended, true);
  assert.deepEqual(model.advance(done, 'simulate', request), done);
});

test('embedded rehearsal checks stay consistent across supported settings', () => {
  for (const reviewer of ['owner', 'lead']) {
    for (const enabled of [true, false]) {
      for (const allowDraft of [true, false]) {
        for (const ownerDiscountPct of [0, 10, 100]) {
          const p = input(
            {},
            { reviewer, enabled, allowDraft, ownerDiscountPct }
          ).policy;
          const checks = [...model.runCases(p), ...model.sessionCases(p)];
          assert.ok(checks.length >= 15);
          for (const check of checks)
            assert.equal(check.passed, true, check.name);
        }
      }
    }
  }
});

test('project restore keeps prior evidence but requires new attestations', () => {
  const entry = {
    date: '2026-12-29',
    version: 2,
    subject: 'Quote review',
    outcome: 'Held',
    note: 'Confirm access.',
  };
  const saved = {
    format: 'cofounder-assessment-v1',
    plan: ready(),
    entries: [entry],
  };
  const [plan] = files.readPlans(saved);
  assert.deepEqual(plan, {
    ...saved.plan,
    attested: [false, false, false, false],
  });
  assert.equal(model.makePolicy(plan).enabled, false);
  assert.deepEqual(files.readJournal(saved), [entry]);
  for (const row of [
    null,
    { ...entry, version: 0 },
    { ...entry, note: 'a'.repeat(751) },
  ]) {
    assert.throws(() => files.readJournal({ ...saved, entries: [row] }));
  }
});

const flow = {
  id: 'W01',
  name: 'Check estimates',
  owner: 'Office lead',
  backup: 'Coordinator',
  tools: 'Estimate register',
  output: 'Missing details',
  rule: 'Verify access.',
  trigger: 'Estimate received',
  stop: 'Hold if unavailable.',
  metric: 'Missing details found',
  stage: 'In use',
  auth: true,
  manual: true,
  source: true,
};
const planner = { schema: 1, demo: true, flows: [flow], weeks: [] };

test('Waymaker Planner preserves separate workflow IDs without importing live authority', () => {
  const [one, two] = files.readPlans({
    ...planner,
    flows: [flow, { ...flow, id: 'W02', name: 'Review exceptions' }],
  });
  assert.equal(one.id, 'W01');
  assert.equal(two.id, 'W02');
  assert.equal(one.title, flow.name);
  assert.equal(one.tool, flow.tools);
  assert.equal(one.task, flow.output);
  assert.equal(one.check, flow.rule);
  assert.equal(one.owner, flow.owner);
  assert.equal(one.backup, flow.backup);
  assert.equal(one.paused, true);
  assert.equal(one.allowDraft, false);
  assert.equal(model.makePolicy(one).enabled, false);
  assert.deepEqual(one.attested, [false, false, false, false]);
  one.attested[0] = true;
  assert.equal(two.attested[0], false);
  assert.deepEqual(files.readJournal(planner), []);
});

test('Quote Handoff starts a new draft without inheriting the rehearsal result', () => {
  const kit = {
    format: 'waymaker-quote-check-v1',
    mode: 'sample',
    role: 'Office lead',
    backup: 'Estimator',
    system: 'Quotes app',
    handoff: 'passed',
    result: 'pending',
    weeks: [],
  };
  const [plan] = files.readPlans(kit);
  assert.equal(plan.workflow, 'quote');
  assert.equal(plan.owner, kit.role);
  assert.equal(plan.backup, kit.backup);
  assert.equal(plan.tool, kit.system);
  assert.deepEqual(plan.attested, [false, false, false, false]);
  assert.equal(model.makePolicy(plan).enabled, false);
  assert.deepEqual(files.readJournal(kit), []);
});

test('invalid projects and ambiguous Planner entries are rejected as a whole', () => {
  const badScores = ready().risks;
  badScores[2] = { likelihood: 0, impact: 4 };
  for (const patch of [
    { risks: [] },
    { risks: badScores },
    { threshold: 1.2 },
    { threshold: 101 },
    { retest: 'later' },
    { workflow: 'other' },
    { paused: 0 },
  ]) {
    assert.throws(() =>
      files.readPlans({ format: files.format, plan: { ...ready(), ...patch } })
    );
  }
  for (const patch of [
    { demo: 1 },
    { weeks: null },
    { flows: [] },
    { flows: [flow, flow] },
    { flows: [flow, { ...flow, id: 'W02', name: ' ' }] },
    { flows: [{ ...flow, id: 'invalid' }] },
  ]) {
    assert.throws(() => files.readPlans({ ...planner, ...patch }));
  }
  for (const bad of [
    null,
    {},
    { format: 'unknown' },
    { format: 'waymaker-quote-check-v1', role: 43 },
  ]) {
    assert.throws(() => files.readPlans(bad));
  }
});

test('retest dates must be real ISO calendar dates, including leap days', () => {
  const restore = (retest) =>
    files.readPlans({
      format: files.format,
      plan: { ...ready(), retest },
    });
  for (const date of ['2026-02-28', '2028-02-29', '2000-02-29', '2099-12-31']) {
    assert.equal(restore(date)[0].retest, date);
  }
  for (const date of [
    '2026-02-29',
    '2100-02-29',
    '2028-02-30',
    '2027-04-31',
    '2027-13-01',
    '2027-00-01',
    '2027-05-00',
    '2027-5-1',
    '2027-05-01T00:00:00Z',
  ]) {
    assert.throws(() => restore(date), date);
  }
});

test('an overdue review stays visible but cannot enable a rehearsal', () => {
  const p = ready();
  p.risks[0] = { likelihood: 2, impact: 3 };
  p.retest = '2000-01-01';
  assert.ok(model.assessment(p).gaps.length > 0);
  assert.equal(model.assessment(p).label, 'Incomplete');
  assert.equal(model.makePolicy(p).enabled, false);
  p.retest = '2099-12-31';
  assert.equal(model.assessment(p).gaps.length, 0);
  assert.equal(model.makePolicy(p).enabled, true);
});

test('a blank Quote Handoff file does not supply an owner, backup or tool', () => {
  const [plan] = files.readPlans({
    format: 'waymaker-quote-check-v1',
    mode: 'mine',
    role: 'Unassigned',
    backup: 'Unassigned',
    system: 'Unconfirmed',
    handoff: 'unknown',
    result: 'pending',
    weeks: [],
  });
  assert.deepEqual([plan.owner, plan.backup, plan.tool], ['', '', '']);
  assert.equal(model.makePolicy(plan).enabled, false);
});
