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
  const dir = mkdtempSync(join(tmpdir(), 'cofounder-outcomes-'));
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
        'app/governance/results.ts',
      ],
      { cwd: website, stdio: 'inherit' }
    );
    return require(join(dir, 'governance/results.js'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
const { readWeeks, plannerWeeks, lastSunday, results, compareWeeks } =
  compile();
const first = {
  id: 'current-1',
  plan: { id: 'W04' },
  value: { before: 8, after: 2, review: 3 },
};
const other = {
  id: 'current-2',
  plan: { id: 'W17' },
  value: { before: 3, after: null, review: 1 },
};
const pair = [first, other];
const example = {
  id: first.id,
  version: 'v1',
  week: '2025-01-05',
  expected: 20,
  handled: 20,
  correct: 19,
  exceptions: 3,
  events: 44,
  minutes: 100,
  cost: 6,
  baseline: 8,
  proof: 'Practice reconciliation 01',
  lesson: 'Review one wrong closure.',
};
const raw = {
  schema: 1,
  flows: [{ id: 'W17' }, { id: 'W04' }],
  weeks: [{ ...example, id: 'not-used', flow: 'W04' }],
};

test('old Planner flow IDs map to the new internal ID independently of order', () => {
  const rows = plannerWeeks(raw, pair);
  assert.deepEqual(rows, [example]);
  assert.deepEqual(readWeeks(rows, pair), rows);
  assert.equal(results(rows).correctRate, 95);
  assert.equal(results(rows).hours, 0.87);
  assert.equal(results(rows).unresolved, 0);
  assert.equal(compareWeeks(rows, first).planned, 1);
});
test('source integrity, duplicate prevention and client boundaries', () => {
  assert.throws(() => readWeeks([example], [other]));
  assert.throws(() => readWeeks([example, example], pair));
  assert.throws(() =>
    plannerWeeks({ ...raw, flows: [{ id: 'W44' }, { id: 'W17' }] }, pair)
  );
  assert.throws(() =>
    plannerWeeks({ ...raw, weeks: [{ ...example, flow: 'W07' }] }, pair)
  );
  assert.throws(() => plannerWeeks(raw, [first, first]));
  assert.throws(() => plannerWeeks({ ...raw, schema: 2 }, pair));
  const second = { ...example, id: other.id };
  const rows = readWeeks([example, second], pair);
  assert.equal(compareWeeks(rows, first).rows.length, 1);
  assert.equal(compareWeeks(rows, other).planned, null);
});
test('counts must reconcile to the source and can include correct hold exceptions', () => {
  for (const invalid of [
    { week: '2025-01-06' },
    { week: '2025-02-30' },
    { week: '2999-01-03' },
    { expected: -1 },
    { expected: 19 },
    { correct: 21 },
    { events: 1.5 },
    { cost: NaN },
    { cost: -1 },
    { cost: '6' },
    { minutes: Infinity },
    { baseline: 0 },
    { exceptions: 21 },
    { proof: ' ' },
    { lesson: 'x'.repeat(241) },
    { version: null },
  ])
    assert.throws(() => readWeeks([{ ...example, ...invalid }], pair));
  const [allowed] = readWeeks(
    [{ ...example, correct: 20, exceptions: 4 }],
    pair
  );
  assert.equal(results([allowed]).correctRate, 100);
  assert.equal(results([allowed]).exceptions, 4);
  assert.throws(() => readWeeks(Array(5001).fill(example), pair));
});
test('unresolved and incorrect outcomes receive no time credit, rework counts against total', () => {
  const row = {
    ...example,
    expected: 20,
    handled: 17,
    correct: 10,
    minutes: 140,
    events: 90,
  };
  const report = results(readWeeks([row], pair));
  assert.equal(report.correctRate, 50);
  assert.equal(report.unresolved, 3);
  assert.equal(report.hours, -1);
  assert.equal(results([{ ...row, events: 150 }]).hours, -1);
  assert.equal(results([{ ...row, events: 150 }]).correctRate, 50);
});
test('no cases has no percentage, even with human maintenance effort', () => {
  const row = {
    ...example,
    expected: 0,
    handled: 0,
    correct: 0,
    exceptions: 0,
    minutes: 30,
  };
  const o = results(readWeeks([row], pair));
  assert.equal(o.correctRate, null);
  assert.equal(o.hours, -0.5);
  assert.equal(compareWeeks([], first).planned, null);
});
test('four latest recorded weeks are case-weighted, preserve history and use row-specific baselines', () => {
  const weeks = readWeeks(
    [
      { ...example, week: '2025-01-05', minutes: 10000, cost: 500 },
      { ...example, week: '2025-01-26' },
      { ...example, week: '2025-02-02' },
      { ...example, week: '2025-02-16' },
      {
        ...example,
        week: '2025-02-23',
        expected: 40,
        handled: 40,
        correct: 40,
        baseline: 10,
      },
    ],
    pair
  );
  const summary = compareWeeks(weeks, first);
  assert.equal(summary.rows.length, 5);
  assert.equal(summary.window.length, 4);
  assert.equal(weeks[0].week, '2025-01-05');
  assert.equal(summary.window[0].week, '2025-02-23');
  assert.equal(summary.observed.cost, 24);
  assert.equal(summary.observed.correctRate, 97);
  assert.equal(summary.observed.hours, 7.6);
  assert.equal(summary.planned, 5);
});
test('week ending is local Sunday regardless of a calendar-year boundary', () => {
  assert.equal(lastSunday(new Date(2025, 0, 1, 0, 1)), '2024-12-29');
  assert.equal(lastSunday(new Date(2025, 0, 5, 23, 59)), '2025-01-05');
});
