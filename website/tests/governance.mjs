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
        'app/governance/exchange.ts',
        'app/governance/packet.ts',
      ],
      { cwd: website, stdio: 'inherit' }
    );
    const read = (name) => require(join(dir, 'governance', name + '.js'));
    return { ...read('exchange'), ...read('packet'), ...read('portfolio') };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
const {
  demo,
  updateNote,
  blankNote,
  parseFile,
  packet,
  backup,
  setItems,
  calendar,
  recordReview,
  nextReview,
  decide,
} = compile();

test('the full backup preserves only proposals and forces fresh checks on reopen', () => {
  const c = demo();
  c.items[0].plan.attested.fill(true);
  const data = JSON.parse(backup([c]));
  const loaded = parseFile(data, 'read').clients[0];
  assert.deepEqual(loaded.items[0].plan.attested, [false, false, false, false]);
  assert.equal(loaded.notes[0].access.read, true);
  assert.ok(
    decide(
      loaded.items[0],
      loaded.notes[0].access,
      'Read source',
      true
    ).startsWith('Hold')
  );
  assert.throws(() => parseFile({ ...data, clients: [c, c] }, 'read'));
  assert.throws(() =>
    parseFile({ ...data, clients: [{ ...c, notes: [] }] }, 'read')
  );
  assert.throws(() =>
    parseFile({ ...data, clients: [{ ...c, color: 'red;url(...)' }] }, 'read')
  );
});

test('account rules and customer sends cannot be granted by a planner file', () => {
  const c = demo();
  const row = c.items[0],
    a = c.notes[0].access;
  row.plan.attested.fill(true);
  row.plan.retest = '2099-01-01';
  assert.match(decide(row, a, 'Read source', true), /Permitted/);
  assert.match(decide(row, a, 'Read source', false), /Blocked/);
  assert.match(
    decide(row, { ...a, request: true }, 'Request a change', true),
    /review/
  );
  for (const action of ['Send to customer', 'Publish', 'Make a payment'])
    assert.match(decide(row, a, action, true), /Blocked/);
  const change = structuredClone(c.items);
  change[0].plan.tool = 'Another client register';
  const result = setItems(c, change);
  assert.deepEqual(result.notes[0].access, blankNote(row.id).access);
  assert.equal(result.items[0].plan.attested.some(Boolean), false);
  assert.deepEqual(result.notes[1].access, c.notes[1].access);
  const removed = setItems(result, result.items.slice(1));
  assert.equal(removed.notes.length, 2);
  assert.ok(removed.recovery.links.every((l) => !l.from.includes(row.id)));
});

test('the branded workbook contains only the selected client, with text escaped', () => {
  const c = demo();
  const other = { ...demo(), name: 'Other private client', id: 'b' };
  c.name = 'Studio <script>alert(1)</script>';
  c.brand = 'Garden & Co';
  c.notes[0].source = 'Secret reference';
  c.notes[0].entries = [
    {
      date: '2026-12-20',
      note: 'Private observation',
      subject: 'Try',
      outcome: 'Hold',
      version: 1,
    },
  ];
  const restored = parseFile(JSON.parse(backup([c, other])), 'x');
  const html = packet(restored.clients[0], '2026-12-29');
  assert.match(html, /Garden &amp; Co/);
  assert.match(html, /Fictional example/);
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(
    html,
    /Other private client|Secret reference|Private observation|<script|<iframe|CoFounder|Juniper Services/
  );
  assert.match(html, /default-src 'none'/);
});
test('review cadence survives month ends, leap days and delayed reviews', () => {
  const c = demo();
  c.next = '2028-01-31';
  const r1 = recordReview(
    c,
    '2028-01-31',
    'Operator',
    'Rehearse again',
    'Practice 1'
  );
  const r2 = recordReview(
    r1,
    '2028-02-29',
    'Operator',
    'Keep manual',
    'Practice 2'
  );
  assert.equal(r1.next, '2028-02-29');
  assert.equal(r2.next, '2028-03-31');
  assert.equal(
    parseFile(JSON.parse(backup([r2])), 'x').clients[0].history.length,
    2
  );
  assert.equal(
    nextReview('2028-02-29', 'Quarterly', '2029-02-28'),
    '2029-05-29'
  );
  assert.equal(nextReview('2026-12-21', 'Weekly', '2026-12-29'), '2027-01-04');
  assert.throws(() =>
    recordReview(r1, '2028-01-31', 'Operator', 'Pause', 'Repeat')
  );
  assert.throws(() =>
    recordReview(r1, '2028-02-31', 'Operator', 'Pause', 'Invalid')
  );
});
test('calendar download has stable UID and no invitations, notes or hidden calendar fields', () => {
  const c = demo();
  c.name = 'Ops, South\nATTENDEE:unwanted';
  c.next = '2027-01-31';
  const cal = calendar(c, new Date('2026-12-29T13:00:00Z'));
  assert.match(
    cal,
    /RRULE:FREQ=MONTHLY;INTERVAL=1;BYMONTHDAY=28,29,30,31;BYSETPOS=-1/
  );
  assert.match(cal, /DTSTART;VALUE=DATE:20270131/);
  assert.doesNotMatch(cal, /\nATTENDEE:|\nORGANIZER:|Quote follow-up/);
  assert.ok(cal.split('\r\n').every((line) => Buffer.byteLength(line) <= 75));
});
test('older risk scales stay distinct and no prior results become approvals', () => {
  const input = {
    format: 'fallback-project-1',
    client: 'Studio',
    brand: { name: 'Office', accent: '#005544' },
    map: {
      format: 'handoff-map-1',
      example: false,
      jobs: [
        {
          id: 'P1',
          name: 'Follow up',
          owner: 'Lead',
          backup: 'Desk',
          tools: 'CRM',
          alt: 'Reconcile',
          from: [],
          limit: 25,
        },
      ],
    },
    records: {
      sops: [],
      risks: [
        { job: 'P1', title: 'Delivery', likelihood: 3, impact: 3, scale: 3 },
      ],
    },
  };
  const c = parseFile(input, 'fresh').clients[0];
  assert.equal(c.items[0].plan.paused, true);
  assert.match(c.notes[0].source, /3 by 3/);
  assert.ok(!c.items[0].plan.attested.some(Boolean));
  assert.equal(c.recovery.drills.length, 0);
  assert.throws(() =>
    parseFile(
      {
        ...input,
        map: { ...input.map, jobs: [{ ...input.map.jobs[0], from: ['P1'] }] },
      },
      'fresh'
    )
  );
});
test('weekly outcomes travel with their own workflow and share totals only', () => {
  const c = demo();
  c.weeks = [
    {
      id: 'W01',
      week: '2025-02-02',
      version: '1',
      expected: 20,
      handled: 20,
      correct: 19,
      exceptions: 1,
      events: 47,
      baseline: 5,
      minutes: 35,
      cost: 25,
      proof: 'Internal proof',
      lesson: 'Internal activity',
    },
  ];
  const opened = parseFile(JSON.parse(backup([c])), 'other').clients[0];
  assert.deepEqual(opened.weeks, c.weeks);
  const html = packet(opened, '2026-12-20');
  assert.match(html, /19 correct of 20 expected/);
  assert.doesNotMatch(html, /Internal proof|Internal activity/);
  assert.equal(setItems(c, c.items.slice(1)).weeks.length, 0);
  c.items[0].plan.attested.fill(true);
  const changed = updateNote(c, {
    ...c.notes[0],
    access: { ...c.notes[0].access, scope: 'Just titles' },
  });
  assert.equal(changed.items[0].plan.attested.some(Boolean), false);
});
