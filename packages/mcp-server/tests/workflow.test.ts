import { describe, expect, it, vi } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import {
  evaluateWorkflow,
  isWorkflowInput,
  type WorkflowInput,
} from '../src/workflow-policy.js';
import { checkWorkflow, workflowTool } from '../src/workflow-tool.js';

const input: WorkflowInput = {
  policy: {
    version: 1,
    workflow: 'quote',
    enabled: true,
    allowDraft: true,
    reviewer: 'lead',
    ownerDiscountPct: 10,
  },
  scenario: {
    action: 'send',
    recipientVerified: true,
    optedOut: false,
    discountPct: 10,
    reviewAvailable: true,
  },
};

function preview(
  scenario: Partial<WorkflowInput['scenario']>,
  policy: Partial<WorkflowInput['policy']> = {}
) {
  return evaluateWorkflow({
    policy: { ...input.policy, ...policy },
    scenario: { ...input.scenario, ...scenario },
  });
}

describe('Workflow decisions', () => {
  it('keeps hard stops in force even when paused or review is unavailable', () => {
    for (const [change, reason] of [
      [{ action: 'publish' }, 'publish_forbidden'],
      [{ optedOut: true }, 'opted_out'],
      [{ recipientVerified: false }, 'unverified_recipient'],
    ] as const) {
      expect(
        preview({ ...change, reviewAvailable: false }, { enabled: false })
      ).toEqual({
        simulation: true,
        decision: 'block',
        reason,
        reviewer: null,
      });
    }
  });

  it('holds paused drafts and only allows explicitly permitted drafts', () => {
    const draft = { action: 'draft' } as const;
    expect(preview(draft, { enabled: false })).toMatchObject({
      decision: 'hold',
      reason: 'paused',
      reviewer: null,
    });
    expect(preview(draft)).toMatchObject({
      decision: 'allow',
      reason: 'draft_permitted',
      reviewer: null,
    });
    expect(
      preview(draft, { allowDraft: false, reviewer: 'owner' })
    ).toMatchObject({
      decision: 'review',
      reason: 'draft_review',
      reviewer: 'owner',
    });
  });

  it('routes sends at and above the discount limit without ever approving them', () => {
    for (const workflow of [
      'quote',
      'support',
      'scheduling',
      'custom',
    ] as const) {
      expect(preview({}, { workflow })).toMatchObject({
        decision: 'review',
        reason: 'send_review',
        reviewer: 'lead',
      });
      expect(preview({ discountPct: 11 }, { workflow })).toMatchObject({
        decision: 'review',
        reason: 'owner_discount',
        reviewer: 'owner',
      });
      expect(
        preview({ discountPct: 100, reviewAvailable: false }, { workflow })
      ).toMatchObject({
        decision: 'hold',
        reason: 'review_unavailable',
        reviewer: 'owner',
      });
      expect(
        preview({ discountPct: 0 }, { workflow, reviewer: 'owner' }).reviewer
      ).toBe('owner');
    }
  });

  it('rejects malformed and unknown fields without echoing their contents', () => {
    const policy = (fields: object) => ({
      ...input,
      policy: { ...input.policy, ...fields },
    });
    const scenario = (fields: object) => ({
      ...input,
      scenario: { ...input.scenario, ...fields },
    });
    for (const invalid of [
      null,
      [],
      {},
      { policy: input.policy },
      { ...input, scenario: null },
      { ...input, private: 'sample@example.invalid' },
      policy({ version: 2 }),
      policy({ workflow: 'unknown' }),
      policy({ enabled: 'true' }),
      policy({ reviewer: 'guest' }),
      policy({ allowDraft: 1 }),
      policy({ ownerDiscountPct: -1 }),
      scenario({ action: 'execute' }),
      scenario({ approved: true }),
      scenario({ optedOut: null }),
      scenario({ recipientVerified: 'yes' }),
      scenario({ reviewAvailable: 1 }),
      ...[NaN, Infinity, 101, 1.5, '1'].map((discountPct) =>
        scenario({ discountPct })
      ),
    ]) {
      expect(isWorkflowInput(invalid)).toBe(false);
      expect(() => evaluateWorkflow(invalid)).toThrow(TypeError);
      const result = checkWorkflow(invalid);
      expect(result.isError).toBe(true);
      expect(result.structuredContent).toBeUndefined();
      expect(JSON.stringify(result)).not.toContain('sample@example.invalid');
    }
  });
});

describe('Restricted MCP server', () => {
  it('offers only a read-only simulation and returns identical text and structured results', async () => {
    const [local, remote] = InMemoryTransport.createLinkedPair();
    // Use the real MCP protocol but keep the test off process stdin and stdout.
    vi.doMock('@modelcontextprotocol/sdk/server/stdio.js', () => ({
      StdioServerTransport: class {
        constructor() {
          return remote;
        }
      },
    }));
    const client = new Client({ name: 'workflow-test', version: '1' });
    try {
      await import('../src/workflow-server.js');
      await client.connect(local);
      const { tools } = await client.listTools();
      expect(tools.map((tool) => tool.name)).toEqual([workflowTool.name]);
      expect(tools[0].annotations).toMatchObject({
        readOnlyHint: true,
        openWorldHint: false,
        destructiveHint: false,
      });
      const result = await client.callTool({
        name: workflowTool.name,
        arguments: input,
      });
      const expected = evaluateWorkflow(input);
      expect(result.structuredContent).toEqual(expected);
      expect(result.content).toEqual([
        { type: 'text', text: JSON.stringify(expected) },
      ]);
      const unavailable = await client.callTool({
        name: 'cofounder_scan_pii',
        arguments: {},
      });
      expect(unavailable.isError).toBe(true);
    } finally {
      await client.close();
      vi.doUnmock('@modelcontextprotocol/sdk/server/stdio.js');
    }
  });

  it('reports transport failure without logging the underlying input', async () => {
    vi.resetModules();
    vi.doMock('@modelcontextprotocol/sdk/server/stdio.js', () => ({
      StdioServerTransport: class {
        async start() {
          throw new Error('sample@example.invalid');
        }
      },
    }));
    const exit = process.exitCode;
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await import('../src/workflow-server.js');
      await vi.waitFor(() =>
        expect(error).toHaveBeenCalledWith(
          'Unable to start CoFounder workflow preview.'
        )
      );
      expect(process.exitCode).toBe(1);
      expect(JSON.stringify(error.mock.calls)).not.toContain(
        'sample@example.invalid'
      );
    } finally {
      process.exitCode = exit;
      error.mockRestore();
      vi.doUnmock('@modelcontextprotocol/sdk/server/stdio.js');
    }
  });
});
