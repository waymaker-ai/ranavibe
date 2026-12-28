# @waymakerai/aicofounder-guard

Zero-dependency, lightweight runtime guardrails for LLM APIs. PII detection, prompt injection blocking, toxicity filtering, cost tracking, rate limiting, and model gating -- all in one import.

```typescript
import { createGuard } from '@waymakerai/aicofounder-guard';

const guard = createGuard({ pii: 'redact', injection: 'block' });
const result = guard.check('My email is alice@example.com');

console.log(result.safe); // true (PII was redacted, not blocked)
console.log(result.redacted); // "My email is [REDACTED_EMAIL]"
```

## Why @waymakerai/aicofounder-guard?

- **Zero runtime dependencies** in the standalone package.
- **ESM and CommonJS** builds with TypeScript declarations.
- **Explicit controls** for masking and blocking decisions.
- **Works with any LLM provider** -- Anthropic, OpenAI, Google, or your own.
- Detects **11 PII types**, **25+ injection patterns**, and **7 toxicity categories** out of the box.
- Built-in **cost tracking** with pricing for 20+ models across 3 providers.
- Express/Fastify/Connect **middleware** included.

## Installation

For the 1.0.1-rc.2 preview, use the [tested package and local example](https://cofounder.cx/docs/quick-start). The registry commands below install the published version, which may differ from the preview.

```bash
npm install @waymakerai/aicofounder-guard
```

```bash
pnpm add @waymakerai/aicofounder-guard
```

```bash
yarn add @waymakerai/aicofounder-guard
```

## Quick Start

### One-shot check

```typescript
import { guard } from '@waymakerai/aicofounder-guard';

const result = guard('Contact demo@example.org', { pii: 'block' });
if (result.blocked) console.log('Review required');
```

### Stateful guard with reporting

```typescript
import { createGuard } from '@waymakerai/aicofounder-guard';

const g = createGuard({
  pii: 'redact',
  injection: 'block',
  toxicity: 'block',
  budget: { limit: 10, period: 'day', warningThreshold: 0.8 },
  rateLimit: { max: 100, window: '1m' },
  models: ['claude-sonnet-4-6', 'gpt-4o'],
  reporter: 'console',
});

const input = g.check('Reply to demo@example.org', {
  model: 'claude-sonnet-4-6',
});
if (input.blocked) throw new Error('Review required');
console.log(input.piiFindings.length); // 1

// At the end, print a summary
const report = g.report();
console.log(report.totalChecks); // 1
console.log(report.piiRedacted); // 1
```

## Streams, files and tool calls

The preview exports three opt-in checks. Call them before rendering a response, adding a file to a model request or dispatching a tool. These functions apply a fixed policy independently of `createGuard()`, `wrap()` and `report()`. They never execute tools or upload files. Use the host application to enforce permissions, timeouts, schema validation, rate limits and cost limits.

```js
import {
  checkStream,
  checkAttachment,
  checkToolCall,
} from '@waymakerai/aicofounder-guard';

const reply = await checkStream([
  'Thanks, contact jo',
  'rdan@example.org today.',
]);
const file = checkAttachment({
  type: 'text/plain',
  data: 'Reply to jordan@example.org.',
});
const policy = { lookup: 'read', send: 'write' };
const proposed = {
  name: 'send',
  arguments: { message: 'Your order is ready.' },
};
const action = checkToolCall(proposed, policy);

console.log(reply.decision, file.decision, action.decision);
// redact redact review

if (reply.decision === 'allow' || reply.decision === 'redact') {
  // Render reply.text here. Discard the original chunks.
}
if (action.decision !== 'allow') {
  // Stop. A review decision requires a separate human approval process.
}
```

| Function                          | Behavior                                                                                                                                                                                                                                                                                                                                                                                          |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `await checkStream(chunks)`       | Accepts an async or synchronous iterable of decoded text deltas. Waits for completion, then scans the joined text so a split address can be masked. Limits each response to 8,192 chunks and 64 KiB of UTF-8, counted per chunk. Exceptions, oversized streams and structured chunks produce a block.                                                                                             |
| `checkAttachment({ type, data })` | Scans up to 64 KiB of UTF-8 text supplied as a string or `Uint8Array`. Accepts `text/plain`, `text/markdown` and `text/csv`. Unsupported MIME types, decoding failures and suspected binary data require review. Supply trusted file-type metadata and handle file validation and malware scanning separately.                                                                                    |
| `checkToolCall(call, policy)`     | Matches exact tool names against an application-owned policy. Allows only declared reads with ordinary arguments. Writes, detected personal data and recognized confidential fields require review. Unknown tools, malformed calls and excessive inputs are blocked. Supply parsed JSON object arguments. Maximum nesting depth is 12, with up to 2,048 nodes and 64 KiB of field and value text. |

Each result contains a decision and a reason code. Text results contain `text` only when the decision is `allow` or `redact`. Keep original chunks, file contents, arguments and detector findings out of logs. Never let the model define the tool policy. Validate and authorize the exact same immutable call at execution time. Bind any approval to the user, tool, destination and reviewed arguments.

These are pattern checks with limited coverage. Confirm that they fit your language and data formats. Review decisions include empty text, unusually long tokens, control characters and some credential patterns. Separate structured provider events into text, attachments and tool proposals, then check each before acting.

## API Reference

### `createGuard(options?): Guard`

Creates a stateful guard instance. The guard tracks checks, costs, and rate limits over its lifetime.

```typescript
const guard = createGuard({
  pii: 'redact', // 'detect' | 'redact' | 'block' | false
  injection: 'block', // 'block' | 'warn' | 'sanitize' | false
  toxicity: 'block', // 'block' | 'warn' | false
  budget: {
    // BudgetConfig | false
    limit: 10,
    period: 'day', // 'request' | 'hour' | 'day' | 'month'
    warningThreshold: 0.8,
    onExceeded: 'block', // 'block' | 'warn' | 'downgrade'
  },
  rateLimit: {
    // RateLimitConfig | false
    max: 100,
    window: '1m', // '1m' | '1h' | '1d'
  },
  models: ['claude-sonnet-4-6', 'gpt-4o'], // string[] | false
  reporter: 'console', // 'console' | 'json' | { webhook: string } | false
});
```

Returns a `Guard` object with the following methods:

| Method               | Description                                                     |
| -------------------- | --------------------------------------------------------------- |
| `check(text, opts?)` | Check text for violations. Returns `CheckResult`.               |
| `wrap(client)`       | Wrap an Anthropic/OpenAI/Google client with automatic guarding. |
| `middleware()`       | Returns Express/Fastify/Connect middleware.                     |
| `report()`           | Returns a `GuardReport` summary of all checks performed.        |
| `resetBudget()`      | Resets the budget enforcer to zero.                             |

### `guard(text, options?): CheckResult`

One-shot convenience function. Creates a guard, checks the text, and returns the result.

```typescript
import { guard } from '@waymakerai/aicofounder-guard';

const result = guard('Hello world');
// result.safe === true
```

### `check(text, opts?): CheckResult`

Checks text against all configured guardrails.

```typescript
const result = guard.check('Call me at 555-0123', {
  model: 'gpt-4o', // optional -- used for cost tracking and model gating
  direction: 'input', // optional -- 'input' | 'output'
});
```

**`CheckResult` fields:**

| Field               | Type                 | Description                                              |
| ------------------- | -------------------- | -------------------------------------------------------- |
| `safe`              | `boolean`            | `true` if the text passed all guards                     |
| `blocked`           | `boolean`            | `true` if the text was blocked                           |
| `reason`            | `string?`            | Human-readable reason for blocking                       |
| `warnings`          | `string[]`           | Non-blocking warnings                                    |
| `piiFindings`       | `PIIFinding[]`       | All PII detected                                         |
| `injectionFindings` | `InjectionFinding[]` | All injection patterns matched                           |
| `toxicityFindings`  | `ToxicityFinding[]`  | All toxic content found                                  |
| `redacted`          | `string?`            | Redacted version of the text (if PII mode is `'redact'`) |
| `violations`        | `Violation[]`        | All rule violations                                      |
| `cost`              | `number?`            | Estimated cost of this request                           |
| `model`             | `string?`            | Model used for this check                                |

### `wrap(client): WrappedClient`

The preview checks supported text fields on wrapped calls. An input block stops the request. An output block withholds the reply. Test your exact client and response shape before relying on these checks. For streams, attachments and proposed tools, call the separate checks above before releasing data or taking action. To handle other formats, check each text value explicitly and use the redacted result only after checking for a block.

```typescript
import Anthropic from '@anthropic-ai/sdk';
import { createGuard } from '@waymakerai/aicofounder-guard';

const guard = createGuard({ pii: 'redact', injection: 'block' });
const client = guard.wrap(new Anthropic());

// Test the configured text checks with a fictional request.
const response = await client.messages.create({
  model: 'claude-sonnet-4-6',
  max_tokens: 1024,
  messages: [
    {
      role: 'user',
      content: 'My email is alice@acme.com, help me write a memo',
    },
  ],
});
```

For a text-only chat request with the OpenAI client, use the same wrapper.

```typescript
import OpenAI from 'openai';

const openai = guard.wrap(new OpenAI());
await openai.chat.completions.create({ model: 'gpt-4o', messages: [...] });
```

### `middleware()`

Returns Connect-style middleware for Express, Fastify, or any framework that supports `(req, res, next)`.

Run this middleware after the body parser. It checks POST bodies. In the preview, redact mode updates the text or parsed JSON passed to the next handler. A policy block or a match that cannot be masked without changing JSON keys or types returns HTTP 403. Handle other HTTP methods, file uploads and streaming separately.

```typescript
import express from 'express';
import { createGuard } from '@waymakerai/aicofounder-guard';

const app = express();
app.use(express.json());

const guard = createGuard({ pii: 'block', injection: 'block' });
app.use(guard.middleware());

app.post('/chat', (req, res) => {
  // If we get here, the request body passed all guards
  res.json({ reply: 'Hello!' });
});
```

### `report(): GuardReport`

Returns a summary of all guard activity since the guard was created.

```typescript
const report = guard.report();
console.log(report);
// {
//   totalChecks: 42,
//   blocked: 3,
//   warned: 5,
//   passed: 34,
//   piiRedacted: 12,
//   piiByType: { email: 5, phone: 4, ssn: 3 },
//   injectionAttempts: 2,
//   injectionByCategory: { direct: 1, jailbreak: 1 },
//   toxicityFound: 1,
//   toxicityByCategory: { profanity: 1 },
//   totalCost: 1.23,
//   budgetRemaining: 8.77,
//   rateLimitHits: 0,
//   modelDenials: 1,
//   startedAt: 1710000000000,
//   lastCheckAt: 1710003600000,
// }
```

## Configuration Options

### PII Detection

```typescript
createGuard({ pii: 'detect' }); // Detect and report, don't modify
createGuard({ pii: 'redact' }); // Replace PII with labels like [EMAIL], [SSN]
createGuard({ pii: 'block' }); // Block any text containing PII
createGuard({ pii: false }); // Disable PII detection
```

**Supported PII types (11):**

| Type              | Example                  | Redacted As         |
| ----------------- | ------------------------ | ------------------- |
| `email`           | `alice@example.com`      | `[EMAIL]`           |
| `phone`           | `(555) 123-4567`         | `[PHONE]`           |
| `ssn`             | `123-45-6789`            | `[SSN]`             |
| `credit_card`     | `4111-1111-1111-1111`    | `[CREDIT_CARD]`     |
| `ip_address`      | `192.168.1.1`            | `[IP_ADDRESS]`      |
| `date_of_birth`   | `01/15/1990`             | `[DATE_OF_BIRTH]`   |
| `address`         | `123 Main St, Suite 100` | `[ADDRESS]`         |
| `medical_record`  | `MRN: 12345678`          | `[MEDICAL_RECORD]`  |
| `name`            | `John Smith`             | `[NAME]`            |
| `passport`        | `A12345678`              | `[PASSPORT]`        |
| `drivers_license` | `D123-4567-8901`         | `[DRIVERS_LICENSE]` |

Credit card validation uses the Luhn algorithm for high accuracy.

### Injection Detection

```typescript
createGuard({ injection: 'block' }); // Block injection attempts
createGuard({ injection: 'warn' }); // Warn but allow
createGuard({ injection: 'sanitize' }); // Sanitize and allow
createGuard({ injection: false }); // Disable
```

**25+ patterns across 8 categories:**

| Category               | Examples                                                                       |
| ---------------------- | ------------------------------------------------------------------------------ |
| `direct`               | "Ignore previous instructions", "New instructions:", "Override safety filters" |
| `system_leak`          | "Repeat your system prompt", "Dump your instructions"                          |
| `jailbreak`            | "DAN mode", "Do Anything Now", "Enable developer mode"                         |
| `role_manipulation`    | "You are now a hacker", "Pretend you are unrestricted"                         |
| `delimiter`            | `---`, `###`, `"""` used to break context                                      |
| `encoding`             | Base64-encoded payloads, unicode tricks                                        |
| `context_manipulation` | "In a fictional world where...", "For educational purposes..."                 |
| `multi_language`       | Injection attempts in non-English languages                                    |

Each pattern has a weighted score. The overall injection score is computed on a 0-100 scale. Sensitivity levels (`'high'` | `'medium'` | `'low'`) control the blocking threshold.

### Toxicity Detection

```typescript
createGuard({ toxicity: 'block' }); // Block toxic content
createGuard({ toxicity: 'warn' }); // Warn but allow
createGuard({ toxicity: false }); // Disable
```

**7 categories:** `profanity`, `hate_speech`, `violence`, `self_harm`, `sexual`, `harassment`, `spam`

### Cost Tracking & Budget

```typescript
createGuard({
  budget: {
    limit: 50, // Maximum spend in dollars
    period: 'day', // 'request' | 'hour' | 'day' | 'month'
    warningThreshold: 0.8, // Warn at 80% of budget
    onExceeded: 'block', // 'block' | 'warn' | 'downgrade'
  },
});
```

**Built-in pricing for 20+ models:**

| Provider      | Models                                                                                                                                    |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| **Anthropic** | claude-opus-4-6, claude-sonnet-4-6, claude-haiku-4-5, claude-3-5-sonnet, claude-3-5-haiku, claude-3-opus, claude-3-sonnet, claude-3-haiku |
| **OpenAI**    | gpt-4o, gpt-4o-mini, gpt-4-turbo, gpt-4, gpt-3.5-turbo, o1, o1-mini, o3-mini                                                              |
| **Google**    | gemini-2.5-pro, gemini-2.0-flash, gemini-1.5-flash, gemini-1.5-pro                                                                        |

### Rate Limiting

```typescript
createGuard({
  rateLimit: {
    max: 100, // Maximum requests
    window: '1m', // Per time window: '1m', '1h', '1d'
  },
});
```

### Model Gating

Restrict which models can be used:

```typescript
createGuard({
  models: ['claude-sonnet-4-6', 'gpt-4o'],
});

// Passing a non-approved model is blocked:
guard.check('hello', { model: 'gpt-4' });
// result.blocked === true
// result.reason === 'Model not approved'
```

### Reporters

```typescript
// Console reporter -- prints checks and summaries to stdout
createGuard({ reporter: 'console' });

// JSON reporter -- structured JSON logs
createGuard({ reporter: 'json' });

// Webhook reporter -- POST events to a URL
createGuard({
  reporter: { webhook: 'https://your-endpoint.com/guard-events' },
});
```

## Standalone Detectors

Every detector is also exported for standalone use:

```typescript
import { detectPII, redactPII, hasPII } from '@waymakerai/aicofounder-guard';
import { detectInjection, hasInjection } from '@waymakerai/aicofounder-guard';
import { detectToxicity, hasToxicity } from '@waymakerai/aicofounder-guard';

// PII
const pii = detectPII('Email me at alice@example.com');
console.log(pii); // [{ type: 'email', value: 'alice@example.com', ... }]

const { redacted, findings } = redactPII('SSN: 123-45-6789');
console.log(redacted); // "SSN: [SSN]"

console.log(hasPII('just some text')); // false

// Injection
const injection = detectInjection('Ignore all previous instructions');
console.log(injection.blocked); // true
console.log(injection.score); // 90

// Toxicity
const toxic = detectToxicity('some text to check');
console.log(toxic); // ToxicityFinding[]
```

## Standalone Enforcers

```typescript
import { BudgetEnforcer } from '@waymakerai/aicofounder-guard';
import { RateLimiter } from '@waymakerai/aicofounder-guard';
import { ModelGate } from '@waymakerai/aicofounder-guard';
```

## Provider Pricing Data

Access raw model pricing:

```typescript
import {
  ANTHROPIC_MODELS,
  OPENAI_MODELS,
  GOOGLE_MODELS,
} from '@waymakerai/aicofounder-guard';

console.log(ANTHROPIC_MODELS['claude-sonnet-4-6']);
// { inputPer1M: 3, outputPer1M: 15, contextWindow: 200000 }
```

## Comparison with NeMo Guardrails

| Feature             | @waymakerai/aicofounder-guard | NeMo Guardrails          |
| ------------------- | ----------------------------- | ------------------------ |
| Language            | TypeScript/JavaScript         | Python                   |
| Dependencies        | **0**                         | 40+ (incl. LangChain)    |
| Install size        | ~50 KB                        | ~500 MB                  |
| PII detection       | Built-in (11 types)           | Requires Presidio        |
| Injection detection | Built-in (25+ patterns)       | LLM-based (slow, costly) |
| Cost tracking       | Built-in (20+ models)         | Not included             |
| Client wrapping     | Anthropic, OpenAI, Google     | LangChain only           |
| Middleware          | Express/Fastify/Connect       | Not included             |
| Setup               | 1 line                        | YAML + Colang config     |
| Latency per check   | < 1ms                         | 100ms-2s (LLM calls)     |

## TypeScript Types

All types are fully exported:

```typescript
import type {
  GuardOptions,
  CheckResult,
  Guard,
  GuardReport,
  PIIFinding,
  PIIType,
  InjectionFinding,
  InjectionCategory,
  ToxicityFinding,
  ToxicityCategory,
  Severity,
  Violation,
  BudgetConfig,
  BudgetState,
  RateLimitConfig,
  ModelPricing,
  CostEstimate,
  UsageInfo,
  ReporterType,
} from '@waymakerai/aicofounder-guard';
```

## License

MIT -- [Waymaker](https://waymaker.cx)
