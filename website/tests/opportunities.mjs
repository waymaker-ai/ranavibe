import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const website = fileURLToPath(new URL('../', import.meta.url));
function compile() {
  const dir = mkdtempSync(join(tmpdir(), 'cofounder-priority-'));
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
        '--esModuleInterop',
        '--resolveJsonModule',
        '--skipLibCheck',
        '--outDir',
        dir,
        'app/governance/opportunities.ts',
      ],
      { cwd: website, stdio: 'inherit' }
    );
    return require(join(dir, 'governance/opportunities.js'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
const {
  catalog,
  starterPlan,
  newValue,
  sampleValue,
  readValue,
  readPlannerValue,
  economics,
  priority,
  rank,
  matches,
  discover,
  routineFindings,
} = compile();
const start = catalog.find((i) => i.title === 'Open estimates');
function row(i = 0, patch = {}) {
  const plan = starterPlan(start, 'W' + i);
  plan.attested.fill(true);
  plan.retest = '2099-01-01';
  return { id: plan.id, plan, value: { ...sampleValue(i), ...patch } };
}

test('63 original and 15 handoff templates are searchable, private and unconfirmed', () => {
  assert.equal(catalog.length, 78);
  assert.equal(new Set(catalog.map((x) => x.title)).size, catalog.length);
  assert.equal(catalog.filter((x) => x.tool).length, 15);
  assert.equal(discover('', '').length, 78);
  for (const i of catalog) {
    const plan = starterPlan(i, 'W01');
    assert.equal(plan.task, i.task);
    assert.equal(plan.check, i.check);
    if (i.tool) assert.equal(plan.tool, i.tool);
    assert.equal(plan.allowDraft, false);
    assert.ok(!plan.attested.some(Boolean));
    assert.equal(discover(i.title, i.group)[0].title, i.title);
    assert.equal(priority({ plan, value: newValue() }), 'Stop');
  }
  assert.equal(starterPlan('  Own task ', 'W02').title, 'Own task');
});
test('discovery connects business language and checks existing workflows for reuse', () => {
  assert.equal(
    discover('bids', 'Small business').some(
      (i) => i.title === 'Open estimates'
    ),
    true
  );
  assert.equal(
    discover('CRM', 'Any team')[0].title,
    'Detect duplicate intake requests'
  );
  assert.equal(
    discover('prospects', 'Small business')[0].title,
    'New inquiries'
  );
  assert.equal(matches([row()], 'quoted follow-up').length, 0);
  assert.equal(matches([row()], 'quote follow-up').length, 1);
  assert.equal(discover('unknownexample', 'Consulting').length, 0);
});
test('fieldbook examples include review and setup without prematurely rounding minutes', () => {
  const [a, b, c] = [0, 1, 2].map((i) => economics(row(i)));
  assert.deepEqual(
    [a.hours, a.capacity, a.net, a.quarter, a.investment, a.payback],
    [7, 280, 260, 660, 120, 120 / 260]
  );
  assert.deepEqual([b.hours, b.net, b.quarter], [2, 65, 115]);
  assert.deepEqual([c.hours, c.net, c.quarter], [9.92, 376.67, 1010]);
});
test('adds incremental gross profit and independent cash savings exactly once', () => {
  const sum = economics(
    row(0, { revenue: 1000, margin: 35, cash: 25, upfront: 50 })
  );
  assert.deepEqual(
    [sum.revenue, sum.grossProfit, sum.net, sum.investment, sum.quarter],
    [1000, 350, 635, 170, 1735]
  );
  assert.equal(economics(row(0, { revenue: 1000, margin: null })).net, null);
  assert.equal(economics(row(0, { revenue: 1000, margin: 0 })).net, 260);
  assert.equal(economics(row(0, { revenue: 0, margin: null })).grossProfit, 0);
});
test('missing estimates never manufacture savings or payback', () => {
  const blank = economics({ ...row(), value: newValue() });
  assert.ok(Object.values(blank).every((v) => v === null));
  for (const k of [
    'before',
    'volume',
    'after',
    'review',
    'cash',
    'rate',
    'monthly',
    'revenue',
  ]) {
    const x = economics(row(0, { [k]: null }));
    assert.equal(x.net, null);
    assert.equal(x.quarter, null);
    assert.equal(x.payback, null);
  }
  const missing = economics(row(0, { upfront: null }));
  assert.equal(missing.net, 260);
  assert.equal(missing.payback, null);
  assert.equal(missing.quarter, null);
  const loss = economics(row(0, { review: 12 }));
  assert.deepEqual([loss.hours, loss.net, loss.payback], [-3, -140, null]);
  assert.equal(economics(row(0, { monthly: 280 })).payback, null);
  assert.equal(economics(row(0, { setup: 0 })).payback, 0);
});
test('native imports validate numeric ranges, action classes and evidence references', () => {
  const v = sampleValue(0);
  assert.deepEqual(readValue(newValue()), newValue());
  assert.deepEqual(readValue(v), v);
  for (const bad of [
    null,
    [],
    {},
    ...[
      { action: 'send' },
      { volume: 2.1 },
      { review: -2 },
      { before: 0 },
      { rate: Infinity },
      { margin: NaN },
      { upfront: '42' },
      { monthly: 0.001 },
      { margin: 101 },
      { cash: 1e10 },
      { basis: 'confirmed' },
      { goal: 'Disclosed' },
      { proof: 'x'.repeat(121) },
      { proof: 'bad\nfield' },
      { decision: 'Yes' },
    ].map((change) => ({ ...v, ...change })),
  ])
    assert.throws(() => readValue(bad));
});
test('Planner and Fallback Studio apply different setup and review conventions', () => {
  const old = readPlannerValue({
    volume: '60',
    before: '10',
    after: '1',
    review: '2',
    monthly: '20',
    setup: '3',
    cash: 0,
    upfront: '0',
    rate: 40,
    basis: 'Observed baseline',
    proof: 'Sample',
  });
  assert.deepEqual(
    [old.review, old.setup, old.upfront, old.revenue],
    [2, 3, 0, null]
  );
  const studio = readPlannerValue({
    job: 'P1',
    minutes: 10,
    remaining: 3,
    setup: 120,
    rate: 40,
    volume: 60,
    monthly: 20,
  });
  assert.deepEqual(
    [
      studio.review,
      studio.after,
      studio.setup,
      studio.upfront,
      studio.revenue,
      studio.cash,
    ],
    [0, 3, 0, 120, null, null]
  );
  for (const v of [old, studio]) {
    const res = economics({ ...row(), value: { ...v, cash: 0, revenue: 0 } });
    assert.deepEqual([res.hours, res.investment, res.quarter], [7, 120, 660]);
  }
  assert.equal(readPlannerValue({ volume: '', before: '' }).volume, null);
  assert.throws(() => readPlannerValue({ setup: 'ten' }));
});
test('evidence, reuse, risk, authority and required controls take precedence over money', () => {
  const first = row(),
    second = row(1),
    payment = row(2),
    prohibited = row(0, { action: 'Prohibited or uncertain', cash: 100000 });
  const input = [prohibited, payment, second, first];
  assert.deepEqual(rank(input), [first, second, payment, prohibited]);
  assert.equal(input[0], prohibited);
  assert.equal(priority(first), 'Private rehearsal');
  assert.equal(priority(payment), 'Specialist review');
  assert.equal(priority(prohibited), 'Stop');
  assert.equal(
    priority(row(0, { goal: 'Required control', monthly: 10000 })),
    'Required control'
  );
  assert.equal(priority(row(0, { basis: 'Estimate' })), 'Measure first');
  assert.equal(priority(row(0, { proof: ' ' })), 'Measure first');
  assert.equal(
    priority(row(0, { decision: 'New with reason' })),
    'Check for reuse'
  );
  assert.equal(
    priority(row(0, { decision: 'Search pending' })),
    'Check for reuse'
  );
  assert.equal(
    priority(row(0, { decision: 'Simplify or remove' })),
    'Simplify first'
  );
  assert.equal(priority(row(0, { setup: 1000 })), 'Review costs');
  first.plan.attested[0] = false;
  assert.equal(priority(first), 'Complete safeguards');
  first.plan.paused = true;
  assert.equal(priority(first), 'Paused');
  first.plan.paused = false;
  first.plan.risks[0] = { likelihood: 3, impact: 4 };
  assert.equal(priority(first), 'Specialist review');
  first.plan.risks[0] = { likelihood: 4, impact: 5 };
  assert.equal(priority(first), 'Stop');
});
test('risk bands sort before higher financial value and known forecasts precede unknown', () => {
  const a = row(0, { cash: 200 }),
    b = row(1);
  b.plan.risks = b.plan.risks.map(() => ({ likelihood: 1, impact: 2 }));
  assert.equal(rank([a, b])[0], b);
  const c = row(0, { cash: null }),
    d = row(0, { proof: '' });
  assert.equal(rank([c, d])[0], d);
});

test('routine matching groups duplicates, flags possible reuse and never changes a plan', () => {
  const items = [row()];
  const prev = structuredClone(items);
  const found = routineFindings(
    '1. Follow up on quotes.\r\n- follow UP on QUOTES\n •   Review invoices\n\nxyzunknown',
    items
  );
  assert.equal(found.length, 3);
  assert.equal(found[0].task, 'Follow up on quotes.');
  assert.equal(found[0].copies, 2);
  assert.deepEqual(found[0].existing, ['Open estimates']);
  assert.ok(found[1].suggestion);
  assert.equal(found[2].suggestion, undefined);
  assert.deepEqual(items, prev);
  assert.throws(() => routineFindings('  \n ', []));
  assert.throws(() => routineFindings('x'.repeat(241), []));
  assert.throws(() => routineFindings('List orders\n'.repeat(21), []));
  assert.equal(routineFindings('List orders\n'.repeat(20), [])[0].copies, 20);
});
