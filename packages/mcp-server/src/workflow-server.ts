// Dedicated entry point for clients that should only see the local simulator.
import { createRequire } from 'node:module';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { checkWorkflow, workflowTool } from './workflow-tool.js';

const { version } = createRequire(import.meta.url)('../package.json');
const server = new Server(
  { name: 'cofounder-workflow-preview', version },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [workflowTool],
}));
server.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
  if (params.name !== workflowTool.name) {
    return {
      isError: true,
      content: [
        { type: 'text', text: 'Only workflow simulation is available.' },
      ],
    };
  }
  return checkWorkflow(params.arguments);
});

server.connect(new StdioServerTransport()).catch(() => {
  console.error('Unable to start CoFounder workflow preview.');
  process.exitCode = 1;
});
