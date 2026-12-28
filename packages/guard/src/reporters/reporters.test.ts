import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createGuard } from '../guard.js';
import { reportCheck, reportSummary } from './console.js';
import { JsonReporter } from './json.js';
import { WebhookReporter } from './webhook.js';

const email = 'guard-test@example.com';
const endpoint = 'https://audit.example.invalid/checks';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Guard reporting', () => {
  it('prints decisions and counts without exposing the original address', () => {
    const output = vi.spyOn(console, 'log').mockImplementation(() => {});
    const guard = createGuard();
    reportCheck(guard.check('Hello'));
    reportCheck(guard.check(email));
    reportCheck(createGuard({ pii: 'block' }).check(email));
    reportSummary(guard.report());
    const log = output.mock.calls.flat().join('\n');
    for (const label of [
      'PASSED',
      'WARNING',
      'BLOCKED',
      'PII Found: 1',
      'Total Checks',
    ]) {
      expect(log).toContain(label);
    }
    expect(log).not.toContain(email);
  });

  it('writes separate JSON records for checks and summaries without raw findings', () => {
    const folder = mkdtempSync(join(tmpdir(), 'guard-reporter-'));
    try {
      const file = join(folder, 'audit.jsonl');
      const guard = createGuard({ pii: 'block' });
      const reporter = new JsonReporter(file);
      reporter.logCheck(guard.check(email));
      reporter.logReport(guard.report());
      const raw = readFileSync(file, 'utf8');
      expect(raw).not.toContain(email);
      const entries = raw
        .trim()
        .split('\n')
        .map((line) => JSON.parse(line));
      expect(entries).toMatchObject([
        { type: 'check', blocked: true, piiCount: 1 },
        { type: 'report', totalChecks: 1, blocked: 1 },
      ]);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });

  it('retries a failed webhook delivery in order and drops original prompt data', async () => {
    const send = vi
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', send);
    const reporter = new WebhookReporter(endpoint, {
      batchSize: 3,
      flushIntervalMs: 60000,
    });
    const guard = createGuard({ pii: 'block' });
    try {
      reporter.logCheck(guard.check(email));
      expect(send).not.toHaveBeenCalled();
      await reporter.flush();
      reporter.logCheck(guard.check('Hello'));
      await reporter.flush();
      await reporter.flush();
      expect(send).toHaveBeenCalledTimes(2);
      const [url, request] = send.mock.calls[1];
      expect(url).toBe(endpoint);
      expect(request.method).toBe('POST');
      expect(request.body).not.toContain(email);
      expect(JSON.parse(request.body).events).toMatchObject([
        { type: 'check', blocked: true, piiCount: 1 },
        { type: 'check', blocked: false, piiCount: 0 },
      ]);
    } finally {
      reporter.destroy();
    }
  });

  it('flushes checks with an aggregate report even below the batch limit', () => {
    const send = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', send);
    const reporter = new WebhookReporter(endpoint);
    const guard = createGuard();
    try {
      reporter.logCheck(guard.check('Hello'));
      reporter.logReport(guard.report());
      expect(send).toHaveBeenCalledTimes(1);
      expect(JSON.parse(send.mock.calls[0][1].body).events).toMatchObject([
        { type: 'check', blocked: false },
        { type: 'report', totalChecks: 1, passed: 1 },
      ]);
    } finally {
      reporter.destroy();
    }
  });
});
