import { detectProvider } from './providers/index.js';
import { parseAnthropicResponse, extractAnthropicModel } from './providers/anthropic.js';
import { parseOpenAIResponse, extractOpenAIModel } from './providers/openai.js';
import { parseGoogleResponse, extractGoogleModel } from './providers/google.js';
import { redactPII } from './detectors/pii.js';
import type { CheckResult } from './types.js';
import type { BudgetEnforcer } from './enforcers/budget.js';
import type { ModelGate } from './enforcers/model-gate.js';

interface ProxyContext {
  check: (text: string, opts?: { model?: string; direction?: 'input' | 'output' }) => CheckResult;
  budget: BudgetEnforcer | null;
  modelGate: ModelGate | null;
  state: { totalCost: number };
}

type MapText = (text: string) => string;

function mapContent(message: any, map: MapText): any {
  if (typeof message?.content === 'string') {
    return { ...message, content: map(message.content) };
  }
  if (!Array.isArray(message?.content)) return message;
  return {
    ...message,
    content: message.content.map((block: any) =>
      block?.type === 'text' && typeof block.text === 'string'
        ? { ...block, text: map(block.text) }
        : block
    ),
  };
}

function mapInput(args: any[], map: MapText): any[] {
  return args.map((arg) => {
    if (typeof arg === 'string') return map(arg);
    if (!arg || typeof arg !== 'object') return arg;
    let next = arg;
    if (Array.isArray(arg.messages)) {
      next = { ...next, messages: arg.messages.map((message: any) => mapContent(message, map)) };
    }
    if (typeof arg.prompt === 'string') next = { ...next, prompt: map(arg.prompt) };
    if (typeof arg.input === 'string') next = { ...next, input: map(arg.input) };
    return next;
  });
}

function mapOutput(response: any, map: MapText): any {
  if (typeof response === 'string') return map(response);
  let next = mapContent(response, map);
  if (typeof response?.text === 'string') next = { ...next, text: map(response.text) };
  if (Array.isArray(response?.choices)) {
    const choices = response.choices.map((choice: any) => {
      let item = choice;
      if (choice?.message) item = { ...item, message: mapContent(choice.message, map) };
      if (typeof choice?.text === 'string') item = { ...item, text: map(choice.text) };
      return item;
    });
    next = { ...next, choices };
  }
  return next;
}

function guardText<T>(
  payload: T,
  visit: (data: T, map: MapText) => T,
  ctx: ProxyContext,
  direction: 'input' | 'output',
  model?: string,
): T {
  // Keep one policy check per direction, regardless of message count.
  const parts: string[] = [];
  visit(payload, (text) => { parts.push(text); return text; });
  const text = parts.join('\n');
  if (!text) return payload;
  const result = ctx.check(text, { model, direction });
  const label = direction === 'input' ? 'Request' : 'Response';
  if (result.blocked) throw new Error(`[CoFounder Guard] ${label} blocked: ${result.reason}`);
  if (result.redacted === undefined) return payload;

  // Never flatten a conversation into one field. A match spanning fields
  // cannot be safely assigned to either one, so withhold it instead.
  const masked = parts.length === 1 ? [result.redacted] : parts.map((part) => redactPII(part).redacted);
  if (masked.join('\n') !== result.redacted) {
    throw new Error(`[CoFounder Guard] ${label} blocked: PII spans text fields`);
  }
  let index = 0;
  return visit(payload, () => masked[index++]);
}

function extractModel(provider: string, args: any[]): string | undefined {
  switch (provider) {
    case 'anthropic': return extractAnthropicModel(args);
    case 'openai': return extractOpenAIModel(args);
    case 'google': return extractGoogleModel(args);
    default: {
      for (const arg of args) {
        if (arg && typeof arg === 'object' && 'model' in arg) return arg.model;
      }
      return undefined;
    }
  }
}

function parseResponse(provider: string, response: any) {
  switch (provider) {
    case 'anthropic': return parseAnthropicResponse(response);
    case 'openai': return parseOpenAIResponse(response);
    case 'google': return parseGoogleResponse(response);
    default: return null;
  }
}

function isCreateMethod(prop: string | symbol): boolean {
  return prop === 'create' || prop === 'generate' || prop === 'generateContent';
}

export function wrapClient<T extends object>(client: T, ctx: ProxyContext): T {
  const provider = detectProvider(client);

  function createMethodProxy(target: any, parentPath: string): any {
    return new Proxy(target, {
      get(obj, prop) {
        const value = obj[prop];

        if (typeof value === 'function' && isCreateMethod(prop)) {
          return async function guardedCall(...args: any[]) {
            const model = extractModel(provider, args);
            const checkedArgs = guardText(args, mapInput, ctx, 'input', model);
            const response = await value.apply(obj, checkedArgs);

            // Track cost from response
            const usage = parseResponse(provider, response);
            if (usage && ctx.budget) {
              ctx.budget.recordCost(usage.model, usage.inputTokens, usage.outputTokens);
              const estimate = ctx.budget.estimateCost(usage.model, usage.inputTokens, usage.outputTokens);
              ctx.state.totalCost += estimate.totalCost;
            }

            const outputModel = usage && usage.model !== 'unknown' ? usage.model : model;
            return guardText(response, mapOutput, ctx, 'output', outputModel);
          };
        }

        if (value && typeof value === 'object' && !Array.isArray(value)) {
          return createMethodProxy(value, `${parentPath}.${String(prop)}`);
        }

        return value;
      },
    });
  }

  return createMethodProxy(client, 'client');
}
