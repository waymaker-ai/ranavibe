// Run with node --test website/tests/recovery.mjs. No browser or service required.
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
  const out = mkdtempSync(join(tmpdir(), 'cofounder-recovery-'));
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
        '--outDir',
        out,
        'app/governance/recovery.ts',
      ],
      { cwd: website, stdio: 'inherit' }
    );
    return [
      require(join(out, 'governance/recovery.js')),
      require(join(out, 'assessment/model.js')),
    ];
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
}
const [r, m] = compile();

function item(id, owner, tool) {
  return {
    id,
    plan: {
      ...m.emptyPlan(),
      id,
      title: id,
      owner,
      tool,
      backup: 'Duty manager',
      fallback: 'Use the approved log. Check corrections.',
    },
  };
}
function fixture() {
  const rows = [
    item('W1', 'Estimator', '  TEAM   calendar, Intake form  '),
    item('W2', 'Sales lead', 'Estimates'),
    item('W3', 'Operations', 'CRM'),
    item('W4', 'Crew', 'team Calendar'),
    item('W5', ' estimator ', 'Intake form'),
  ];
  const links = [
    { id: 'W1', from: [], limit: 15 },
    { id: 'W2', from: ['W1'], limit: 25 },
    { id: 'W3', from: ['W1'], limit: 45 },
    { id: 'W4', from: ['W2', 'W3'], limit: 90 },
    { id: 'W5', from: [], limit: 35 },
  ];
  return { rows, state: r.readRecovery({ links, drills: [] }, rows) };
}
function input(changes = {}) {
  return {
    id: 'W4',
    scenario: 'job:W1',
    seconds: 60,
    timed: true,
    checks: [true, true, true, true],
    ref: 'Practice 7',
    ...changes,
  };
}
test('an empty client and an unmapped workflow have safe defaults', () => {
  assert.deepEqual(r.recoverySummary(r.emptyRecovery(), []), []);
  const rows = [item('W1', 'Lead', '')];
  assert.equal(
    r.recoverySummary(r.emptyRecovery(), rows)[0].label,
    'Identify the system'
  );
  assert.equal(r.linkFor(r.emptyRecovery(), 'W1').limit, 60);
});
test('outages propagate across shared resources and dependency diamonds only once', () => {
  const { state, rows } = fixture();
  const down = r.impact(state, rows, 'job:W1');
  assert.deepEqual(
    down.map((x) => x.row.id),
    ['W1', 'W2', 'W3', 'W4']
  );
  assert.deepEqual(down[3].upstream, ['W2', 'W3']);
  assert.equal(down[3].direct, false);
  const tool = r.impact(state, rows, 'tool:team calendar');
  assert.equal(tool.length, 4);
  assert.deepEqual(
    tool.filter((x) => x.direct).map((x) => x.row.id),
    ['W1', 'W4']
  );
  assert.deepEqual(
    r.impact(state, rows, 'owner:estimator').map((x) => x.row.id),
    ['W1', 'W2', 'W5', 'W3', 'W4']
  );
  assert.deepEqual(r.impact(state, rows, 'tool:unknown'), []);
});
test('invalid, circular, duplicate and cross-client links fail on import', () => {
  const { rows, state } = fixture();
  const fail = (x) => assert.throws(() => r.readRecovery(x, rows));
  for (const change of [
    { from: ['W1'] },
    { from: ['W4'] },
    { from: ['different-client'] },
    { from: ['W2', 'W2'] },
    { id: 'W3' },
    { limit: 0 },
    { limit: 1.5 },
    { limit: '2' },
    { limit: r.maxMinutes + 1 },
    { hidden: true },
  ]) {
    const raw = structuredClone(state);
    Object.assign(raw.links[0], change);
    fail(raw);
  }
  for (const bad of [
    null,
    [],
    {},
    { ...state, drills: {} },
    { ...state, links: 'x' },
    { ...state, grant: true },
  ])
    fail(bad);
  assert.throws(() =>
    r.editLink(state, rows, { id: 'W1', limit: 5, from: ['W4'] })
  );
  assert.deepEqual(state.links[0].from, []);
});
test('a missing or unavailable backup cannot take credit for a drill', () => {
  const { state, rows } = fixture();
  for (const patch of [
    { backup: ' crew ' },
    { backup: '' },
    { owner: '' },
    { backup: 'Estimator' },
    { fallback: ' ' },
  ]) {
    const changed = structuredClone(rows);
    Object.assign(changed[3].plan, patch);
    assert.throws(() =>
      r.recordDrill(state, changed, input({ scenario: 'owner:estimator' }))
    );
  }
  assert.throws(() => r.recordDrill(state, rows, input({ id: 'W5' })));
});
test('recorded checks, the specific outage, time target and expiry all matter', () => {
  const { state, rows } = fixture();
  const passed = r.recordDrill(state, rows, input({ seconds: 90 * 60 }));
  const d = passed.drills[0];
  assert.equal(r.outcome(d, d.at + r.freshFor - 1), 'Drill passed');
  assert.equal(r.outcome(d, d.at + r.freshFor), 'Retest due');
  assert.equal(r.outcome({ ...d, seconds: d.seconds + 1 }), 'Over target');
  assert.equal(r.impact(passed, rows, 'job:W1')[3].passed, true);
  assert.equal(r.impact(passed, rows, 'tool:team calendar')[3].passed, false);
  assert.equal(r.recoverySummary(passed, rows)[3].label, 'More drills needed');
  for (let j = 0; j < 4; j++) {
    const checks = d.checks.map((_, i) => j !== i);
    const retry = r.recordDrill(passed, rows, input({ checks }));
    assert.equal(r.impact(retry, rows, 'job:W1')[3].label, 'Repair and retest');
    assert.equal(retry.drills.length, 2);
  }
  assert.deepEqual(
    r.readRecovery(JSON.parse(JSON.stringify(passed)), rows),
    passed
  );
});
test('untrusted imported observations cannot add unsupported decisions or unobserved passes', () => {
  const { state, rows } = fixture();
  const passed = r.recordDrill(state, rows, input());
  for (const patch of [
    { at: Date.now() + 86400000 },
    { ref: '' },
    { ref: 'a'.repeat(121) },
    { seconds: 0 },
    { timed: 'yes' },
    { checks: [true] },
    { checks: [true, true, true, 1] },
    { scenario: 'job:W5' },
    { scenario: 'external' },
    { id: 'missing' },
    { stale: 0 },
    { limit: 99 },
    { passed: true },
  ]) {
    const raw = structuredClone(passed);
    Object.assign(raw.drills[0], patch);
    assert.throws(() => r.readRecovery(raw, rows));
  }
  const missing = structuredClone(passed);
  delete missing.links[0].scope;
  assert.equal(r.readRecovery(missing, rows).drills[0].stale, true);
});
test('changing an upstream process or target invalidates only dependent results, including after a revert', () => {
  const { state, rows } = fixture();
  const prior = r.recordDrill(
    r.recordDrill(state, rows, input()),
    rows,
    input({ id: 'W5', scenario: 'job:W5' })
  );
  const changed = structuredClone(rows);
  changed[0].plan.owner = 'New team';
  const invalidated = r.pruneRecovery(prior, changed);
  assert.deepEqual(
    invalidated.drills.map((d) => d.stale),
    [false, true]
  );
  assert.equal(r.pruneRecovery(invalidated, rows).drills[1].stale, true);
  const linked = r.editLink(prior, rows, { id: 'W2', from: ['W1'], limit: 22 });
  assert.deepEqual(
    linked.drills.map((d) => d.stale),
    [false, true]
  );
  const unrelated = structuredClone(rows);
  unrelated[0].plan.brand = 'Updated';
  assert.deepEqual(r.pruneRecovery(prior, unrelated).drills, prior.drills);
  const removed = r.pruneRecovery(prior, rows.slice(1));
  assert.deepEqual(
    removed.drills.map((d) => d.id),
    ['W5']
  );
  assert.deepEqual(removed.links.find((l) => l.id === 'W2').from, []);
});
test('removing a link keeps the prior result as stale history, even after reopening', () => {
  const { state, rows } = fixture();
  const observed = r.recordDrill(state, rows, input({ id: 'W2' }));
  const next = r.editLink(observed, rows, { id: 'W2', from: [], limit: 25 });
  assert.equal(r.readRecovery(next, rows).drills[0].stale, true);
  assert.equal(
    r.impact(next, rows, 'job:W1').some((x) => x.row.id === 'W2'),
    false
  );
});
test('the newest 100 observations remain and oversized histories fail import', () => {
  const { rows, state } = fixture();
  let next = state;
  for (let i = 0; i <= 100; i++)
    next = r.recordDrill(next, rows, input({ ref: 'D-' + i }));
  assert.equal(next.drills.length, 100);
  assert.equal(next.drills[0].ref, 'D-100');
  assert.equal(next.drills.at(-1).ref, 'D-1');
  assert.throws(() =>
    r.readRecovery(
      { ...next, drills: [...next.drills, next.drills.at(-1)] },
      rows
    )
  );
});
