import { describe, expect, it } from 'vitest';
import {
  extractOpenAIModel,
  isOpenAIClient,
  parseOpenAIResponse,
} from './openai.js';
import {
  extractAnthropicModel,
  isAnthropicClient,
  parseAnthropicResponse,
} from './anthropic.js';
import {
  extractGoogleModel,
  isGoogleClient,
  parseGoogleResponse,
} from './google.js';

const providers = [
  {
    name: 'OpenAI',
    identify: isOpenAIClient,
    extract: extractOpenAIModel,
    parse: parseOpenAIResponse,
    client: { chat: { completions: {} } },
    baseURL: 'https://api.openai.com/v1',
    response: {
      usage: { prompt_tokens: 18, completion_tokens: 7 },
      model: 'gpt-4o',
    },
    empty: { usage: {} },
    model: 'gpt-4o',
  },
  {
    name: 'Anthropic',
    identify: isAnthropicClient,
    extract: extractAnthropicModel,
    parse: parseAnthropicResponse,
    client: { messages: {} },
    baseURL: 'https://api.anthropic.com',
    response: {
      usage: { input_tokens: 18, output_tokens: 7 },
      model: 'claude-sonnet-4-5-20250929',
    },
    empty: { usage: {} },
    model: 'claude-sonnet-4-5-20250929',
  },
  {
    name: 'Google',
    identify: isGoogleClient,
    extract: extractGoogleModel,
    parse: parseGoogleResponse,
    client: { generateContent: () => {} },
    baseURL: 'https://generativelanguage.googleapis.com',
    response: {
      usageMetadata: { promptTokenCount: 18, candidatesTokenCount: 7 },
      modelVersion: 'gemini-2.5-pro',
    },
    empty: { usageMetadata: {} },
    model: 'gemini-2.5-pro',
  },
];

for (const provider of providers) {
  describe(provider.name + ' usage adapter', () => {
    it('recognizes the client and its nested service URL', () => {
      expect(provider.identify(provider.client)).toBe(true);
      expect(
        provider.identify({ _client: { baseURL: provider.baseURL } })
      ).toBe(true);
    });

    it('rejects unrelated clients and ignores responses without usage data', () => {
      for (const value of [
        null,
        'text',
        {},
        { _client: { baseURL: 'https://example.invalid' } },
      ]) {
        expect(provider.identify(value)).toBe(false);
        expect(provider.parse(value)).toBeNull();
      }
    });

    it('preserves the billed model and distinguishes input and output tokens', () => {
      expect(provider.parse(provider.response)).toEqual({
        inputTokens: 18,
        outputTokens: 7,
        model: provider.model,
      });
    });

    it('uses zero tokens and an unknown model for empty usage metadata', () => {
      expect(provider.parse(provider.empty)).toEqual({
        inputTokens: 0,
        outputTokens: 0,
        model: 'unknown',
      });
    });

    it('finds the first explicit model without guessing from prompt text', () => {
      const args = [null, provider.model, { messages: [] }];
      expect(provider.extract(args)).toBeUndefined();
      expect(
        provider.extract([
          ...args,
          { model: provider.model },
          { model: 'other' },
        ])
      ).toBe(provider.model);
    });
  });
}
