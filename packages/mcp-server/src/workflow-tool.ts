import type { CallToolResult, Tool } from '@modelcontextprotocol/sdk/types.js';
import { evaluateWorkflow, workflowInputSchema } from './workflow-policy.js';

export const workflowTool = {
  name: 'cofounder_evaluate_workflow',
  description:
    'Simulate a version 1 workflow policy with fictional flags and whole percentages. No customer data or free text. Only an internal draft can return allow. A result is never authorization to execute.',
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    openWorldHint: false,
    idempotentHint: true,
  },
  inputSchema: workflowInputSchema,
} satisfies Tool;

export function checkWorkflow(input: unknown): CallToolResult {
  try {
    const result = evaluateWorkflow(input);
    return {
      content: [{ type: 'text', text: JSON.stringify(result) }],
      structuredContent: result,
    };
  } catch {
    // Do not include user-supplied values or field names in diagnostics.
    return {
      isError: true,
      content: [
        {
          type: 'text',
          text: 'Invalid workflow input. Use all fields in the version 1 schema, whole percentages from 0 to 100 and no extra fields. Stop until corrected.',
        },
      ],
    };
  }
}
