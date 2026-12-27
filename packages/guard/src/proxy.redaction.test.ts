import { describe, expect, it } from 'vitest';
import { createGuard } from './guard.js';

describe('non-streaming provider text', () => {
  it('masks each input in place without merging messages or editing caller data', async () => {
    const original = {
      messages: [
        { role: 'system', content: 'Use demo@example.org\nfor support.' },
        { role: 'user', content: [{ type: 'text', text: 'Reply to test@example.org' }, { type: 'image', id: 1 }] },
        { role: 'user', content: 'Thanks' },
      ],
      prompt: 'demo@example.org',
      input: 'test@example.org',
    };
    let received: unknown;
    const client = { messages: { create: async (payload: unknown) => { received = payload; return {}; } } };
    const guarded = createGuard({ pii: 'redact' }).wrap(client);
    await guarded.messages.create(original);
    expect(received).toEqual({
      messages: [
        { role: 'system', content: 'Use [REDACTED_EMAIL]\nfor support.' },
        { role: 'user', content: [{ type: 'text', text: 'Reply to [REDACTED_EMAIL]' }, { type: 'image', id: 1 }] },
        { role: 'user', content: 'Thanks' },
      ],
      prompt: '[REDACTED_EMAIL]',
      input: '[REDACTED_EMAIL]',
    });
    expect(original.messages[0].content).toBe('Use demo@example.org\nfor support.');
    expect(original.messages[2].content).toBe('Thanks');
    expect(original.input).toBe('test@example.org');
  });

  it('masks all choices, text blocks and completion text while retaining metadata', async () => {
    const response = {
      id: 'example',
      choices: [
        { message: { role: 'assistant', content: 'Hi demo@example.org' } },
        { message: { content: [{ type: 'text', text: 'demo@example.org' }, { type: 'image', id: 3 }] } },
        { text: 'test@example.org' },
      ],
    };
    const client = { chat: { completions: { create: async () => response } } };
    const result = await createGuard({ pii: 'redact' }).wrap(client).chat.completions.create();
    expect(result).toEqual({
      id: 'example',
      choices: [
        { message: { role: 'assistant', content: 'Hi [REDACTED_EMAIL]' } },
        { message: { content: [{ type: 'text', text: '[REDACTED_EMAIL]' }, { type: 'image', id: 3 }] } },
        { text: '[REDACTED_EMAIL]' },
      ],
    });
    expect(response.choices[2].text).toBe('test@example.org');
  });

  it('masks a provider content array and leaves non-text blocks intact', async () => {
    const client = { messages: { create: async () => ({
      content: [{ type: 'text', text: 'demo@example.org' }, { type: 'image', id: 4 }],
    }) } };
    const result = await createGuard({ pii: 'redact' }).wrap(client).messages.create();
    expect(result.content).toEqual([{ type: 'text', text: '[REDACTED_EMAIL]' }, { type: 'image', id: 4 }]);
  });

  it('never calls the provider for blocked input', async () => {
    let calls = 0;
    const client = { generate: async (_body: unknown) => { calls++; return 'OK'; } };
    const guarded = createGuard({ pii: 'block' }).wrap(client);
    await expect(guarded.generate({ input: 'demo@example.org' })).rejects.toThrow('Request blocked');
    expect(calls).toBe(0);
  });

  it('withholds text that cannot be masked without joining two fields', async () => {
    let calls = 0;
    const client = { create: async (_request: unknown) => { calls++; return {}; } };
    const guarded = createGuard({ pii: 'redact' }).wrap(client);
    const request = { messages: [{ content: '202' }, { content: '555-0100' }] };
    await expect(guarded.create(request)).rejects.toThrow('PII spans text fields');
    expect(calls).toBe(0);
  });

  it('withholds blocked output including a later alternative', async () => {
    const client = { create: async () => ({
      choices: [{ message: { content: 'OK' } }, { message: { content: 'demo@example.org' } }],
    }) };
    await expect(createGuard({ pii: 'block' }).wrap(client).create()).rejects.toThrow('Response blocked');
  });

  it('checks plain strings without consuming another request for the response', async () => {
    const client = { generate: async (prompt: string) => prompt + ' test@example.org' };
    const guard = createGuard({ pii: 'redact', rateLimit: { max: 1, window: '1m' } });
    const guarded = guard.wrap(client);
    expect(await guarded.generate('demo@example.org')).toBe('[REDACTED_EMAIL] [REDACTED_EMAIL]');
    expect(guard.report().rateLimitHits).toBe(0);
    await expect(guarded.generate('Hello')).rejects.toThrow('Request blocked');
  });

  it('returns the original objects for detect-only mode', async () => {
    const body = { input: 'demo@example.org' };
    const reply = { content: 'demo@example.org' };
    const client = { create: async (request: unknown) => { expect(request).toBe(body); return reply; } };
    expect(await createGuard({ pii: 'detect' }).wrap(client).create(body)).toBe(reply);
  });
});
