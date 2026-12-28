import Link from 'next/link';
import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Run the CoFounder MCP server locally',
  description:
    'Build Core and the MCP server from the same checkout. Verify a local client connection and pilot a single scan with fictional data.',
};
export default function LocalMcp() {
  return (
    <article className="container-narrow cf-section space-y-7 leading-relaxed">
      <Link href="/docs" className="cf-kicker">
        ← Documentation
      </Link>
      <h1 className="cf-title">Run the local MCP server</h1>
      <p className="cf-lead">
        Use Model Context Protocol (MCP) to let a compatible client request a
        check. The client starts a local Node process and communicates over
        standard input and output.
      </p>
      <h2 className="text-2xl font-semibold">1. Build a matching pair</h2>
      <p>
        Use Node 22 and the repository’s pinned pnpm version. Build Core and the
        server together from a reviewed revision. The older npm release has an
        unresolved workspace dependency.
      </p>
      <pre className="code-block text-sm">
        <code>{`git clone https://github.com/waymaker-ai/ranavibe.git
cd ranavibe
pnpm install --frozen-lockfile
pnpm --filter @waymakerai/aicofounder-core run build
pnpm --filter @waymakerai/aicofounder-mcp-server run build
node packages/mcp-server/tests/consumer.mjs`}</code>
      </pre>
      <p>
        The last command packs both packages, installs them in a temporary
        project and checks the handshake, catalog and sample scans. It requires
        npm registry access.
      </p>
      <h2 className="text-2xl font-semibold">2. Connect one local client</h2>
      <p>
        Set the client’s command to <code>node</code>. Add the absolute path
        below as a single argument, replacing the example directory. Start in a
        fresh working directory with no credentials or customer files.
      </p>
      <pre className="code-block text-sm">
        /absolute/path/to/ranavibe/packages/mcp-server/dist/index.js
      </pre>
      <p>
        Choose the stdio transport. The process waits for messages. It has no
        public URL. See the{' '}
        <a
          className="underline"
          href="https://github.com/waymaker-ai/ranavibe/tree/main/packages/mcp-server"
        >
          installation notes
        </a>{' '}
        for a persistent local setup.
      </p>
      <h2 className="text-2xl font-semibold">3. Pilot a single scan</h2>
      <p>
        Limit the client to <code>cofounder_scan_pii</code> and ask it to check{' '}
        <code>Contact alex@example.org</code>. Inspect the result for an email
        finding and confirm that it omits the raw address. Leave project
        initialization disabled because it writes files. If the client cannot
        restrict tools, use the isolated test above.
      </p>
      <p>
        The server offers checks on request. The calling app must enforce
        approvals and data access. Treat cost and compliance guidance as
        estimates and review prompts. The server does not automatically connect
        to Cameron or monitor Waymaker.
      </p>
      <div className="cf-buttons">
        <Link className="btn-primary" href="/docs/quick-start#channels">
          Enforce tool rules in your app
        </Link>
        <Link className="btn-secondary" href="/checklist">
          Plan a pilot
        </Link>
      </div>
    </article>
  );
}
