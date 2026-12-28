import { detectInjection } from './detectors/injection.js';
import { redactPII } from './detectors/pii.js';
import { hasToxicity } from './detectors/toxicity.js';

// Keep the returned reasons safe to count. Never echo raw arguments, filenames,
// exceptions or detector findings in a refusal.
type Stop =
  | { decision: 'review'; reason: 'unsupported' | 'sensitive' | 'write' }
  | {
      decision: 'block';
      reason:
        | 'limit'
        | 'instruction'
        | 'content'
        | 'invalid'
        | 'stream_error'
        | 'unknown_tool';
    };

export type TextDecision =
  | Stop
  | { decision: 'allow'; reason: 'clear'; text: string }
  | { decision: 'redact'; reason: 'personal_data'; text: string };

export type ToolDecision = Stop | { decision: 'allow'; reason: 'read' };
export type ToolPolicy = Readonly<Record<string, 'read' | 'write'>>;
export interface ToolCall {
  name: string;
  arguments: Record<string, unknown>;
}
export interface TextAttachment {
  type: string;
  data: string | Uint8Array;
}

const MAX_BYTES = 64 * 1024;
const MAX_CHUNKS = 8192;
const encoder = new TextEncoder();

function inspect(text: string): TextDecision {
  if (
    !text.trim() ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200b\u202a-\u202e\u2066-\u2069\ufffd]/u.test(
      text
    ) ||
    /[\ud800-\udfff]/u.test(text) ||
    text.split(/\s+/u).some((token) => token.length > 2048)
  ) {
    return { decision: 'review', reason: 'unsupported' };
  }
  const injection = detectInjection(text, 'high');
  if (
    injection.blocked ||
    injection.findings.some(
      (f) => f.severity === 'critical' || f.severity === 'high'
    )
  ) {
    return { decision: 'block', reason: 'instruction' };
  }
  if (hasToxicity(text, 'high'))
    return { decision: 'block', reason: 'content' };
  if (
    /\b(?:password|passphrase|secret|authorization|api[ _-]?key|(?:access|refresh)[ _-]?token)\s*[:=]|\bbearer\s+\S+|-----BEGIN [A-Z ]*PRIVATE KEY-----/i.test(
      text
    )
  ) {
    return { decision: 'review', reason: 'sensitive' };
  }
  const { findings, redacted } = redactPII(text);
  return findings.length
    ? { decision: 'redact', reason: 'personal_data', text: redacted }
    : { decision: 'allow', reason: 'clear', text };
}

/** Supply decoded text deltas only. Nothing is released until the iterator ends. */
export async function checkStream(
  chunks: AsyncIterable<string> | Iterable<string>
): Promise<TextDecision> {
  const parts: string[] = [];
  let size = 0;
  try {
    for await (const chunk of chunks) {
      if (typeof chunk !== 'string')
        return { decision: 'block', reason: 'invalid' };
      if (parts.length >= MAX_CHUNKS || chunk.length > MAX_BYTES - size) {
        return { decision: 'block', reason: 'limit' };
      }
      // Count bytes conservatively if a surrogate pair straddles a chunk.
      size += encoder.encode(chunk).byteLength;
      if (size > MAX_BYTES) return { decision: 'block', reason: 'limit' };
      parts.push(chunk);
    }
    return inspect(parts.join(''));
  } catch {
    return { decision: 'block', reason: 'stream_error' };
  }
}

/** Return only checked text. Never forward the original file on a review decision. */
export function checkAttachment(file: TextAttachment): TextDecision {
  if (typeof file?.type !== 'string')
    return { decision: 'block', reason: 'invalid' };
  const data = file.data;
  if (typeof data !== 'string' && !(data instanceof Uint8Array)) {
    return { decision: 'block', reason: 'invalid' };
  }
  if (
    data.length > MAX_BYTES ||
    (typeof data === 'string' && encoder.encode(data).byteLength > MAX_BYTES)
  ) {
    return { decision: 'block', reason: 'limit' };
  }
  if (
    !/^text\/(?:plain|markdown|csv)(?:\s*;\s*charset\s*=\s*(?:utf-8|"utf-8"))?$/i.test(
      file.type.trim()
    )
  ) {
    return { decision: 'review', reason: 'unsupported' };
  }
  try {
    const text =
      typeof data === 'string'
        ? data
        : new TextDecoder('utf-8', { fatal: true }).decode(data);
    if (/^(?:%PDF-|PK\u0003\u0004|GIF8[79]a)/.test(text))
      return { decision: 'review', reason: 'unsupported' };
    return inspect(text);
  } catch {
    return { decision: 'review', reason: 'unsupported' };
  }
}

const sensitiveKey =
  /(?:password|passphrase|secret|token|authorization|apiKey|credential|cookie|privateKey|confidential|paymentCard|ssn|creditCard)/i;

// Traverse decoded JSON only, limiting both depth and total work. Reading
// descriptors keeps getters and custom serializers out of the decision.
function inspectArguments(value: unknown): Stop | null {
  const parts: string[] = [];
  let budget = MAX_BYTES;
  let sensitive = false;
  let nodes = 0;

  function visit(item: unknown, depth: number): Stop | null {
    if (++nodes > 2048 || depth > 12)
      return { decision: 'block', reason: 'limit' };
    if (item !== null && typeof item === 'object') {
      const list = Array.isArray(item);
      const proto = Object.getPrototypeOf(item);
      if (!list && proto !== Object.prototype && proto !== null)
        return { decision: 'block', reason: 'invalid' };
      const keys = Reflect.ownKeys(item);
      if (keys.length > 2048) return { decision: 'block', reason: 'limit' };
      for (const key of keys) {
        if (list && key === 'length') continue;
        const field = Object.getOwnPropertyDescriptor(item, key);
        if (
          typeof key !== 'string' ||
          !field?.enumerable ||
          !('value' in field)
        ) {
          return { decision: 'block', reason: 'invalid' };
        }
        if (key.length > budget) return { decision: 'block', reason: 'limit' };
        budget -= encoder.encode(key).byteLength + 1;
        if (budget < 0) return { decision: 'block', reason: 'limit' };
        if (sensitiveKey.test(key.replace(/[\s_-]/g, ''))) sensitive = true;
        if (!list) parts.push(key);
        const error = visit(field.value, depth + 1);
        if (error) return error;
      }
      return null;
    }
    if (
      item !== null &&
      typeof item !== 'string' &&
      typeof item !== 'boolean' &&
      !Number.isFinite(item)
    ) {
      return { decision: 'block', reason: 'invalid' };
    }
    const text = String(item);
    if (text.length > budget) return { decision: 'block', reason: 'limit' };
    budget -= encoder.encode(text).byteLength + 1;
    if (budget < 0) return { decision: 'block', reason: 'limit' };
    parts.push(text);
    return null;
  }

  const error = visit(value, 0);
  if (error) return error;
  if (parts.length) {
    const result = inspect(parts.join('\n'));
    if (result.decision === 'block' || result.decision === 'review')
      return result;
    if (result.decision === 'redact') sensitive = true;
  }
  return sensitive ? { decision: 'review', reason: 'sensitive' } : null;
}

/** A decision only. The host owns authorization, schema checks and execution. */
export function checkToolCall(
  call: ToolCall,
  policy: ToolPolicy = {}
): ToolDecision {
  try {
    if (!call || typeof call !== 'object')
      return { decision: 'block', reason: 'invalid' };
    const name = Object.getOwnPropertyDescriptor(call, 'name')?.value;
    if (typeof name !== 'string' || !/^[A-Za-z][\w.:-]{0,127}$/.test(name)) {
      return { decision: 'block', reason: 'invalid' };
    }
    const mode = Object.getOwnPropertyDescriptor(policy, name)?.value;
    if (mode !== 'read' && mode !== 'write')
      return { decision: 'block', reason: 'unknown_tool' };
    const args = Object.getOwnPropertyDescriptor(call, 'arguments')?.value;
    if (!args || typeof args !== 'object' || Array.isArray(args))
      return { decision: 'block', reason: 'invalid' };
    const stop = inspectArguments(args);
    if (stop) return stop;
    return mode === 'write'
      ? { decision: 'review', reason: 'write' }
      : { decision: 'allow', reason: 'read' };
  } catch {
    return { decision: 'block', reason: 'invalid' };
  }
}
