# CoFounder MCP server

This package exposes local tools through standard input and output. An MCP client starts the process. It opens no HTTP port and does not register with Cameron or Waymaker.

Use a reviewed checkout of [waymaker-ai/ranavibe](https://github.com/waymaker-ai/ranavibe). The published 2.1.0 server includes a workspace dependency that prevents a clean npm install. The following steps use the Core and server builds from the same checkout.

## Build and test

Use Node.js 22, npm and the pnpm version pinned in the root package manifest. Run these commands from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm --filter @waymakerai/aicofounder-core run build
pnpm --filter @waymakerai/aicofounder-mcp-server run build
node packages/mcp-server/tests/consumer.mjs
```

The check packs both packages, installs the tarballs together in a temporary npm project with installation scripts disabled and launches its installed CLI. It checks the MCP handshake and catalog, reads a default template and tests PII responses and error handling with synthetic data. It also checks the same workflow decisions on the full server and the dedicated workflow server. It removes the temporary project on exit. npm needs access to the dependency registry.

## Simulate an approval decision

The dedicated workflow server exposes one read-only tool, `cofounder_evaluate_workflow`. It takes a versioned policy and a fictional scenario as JSON. It does not read customer files, call a model, create an approval, pause a live agent or run a business action. The regular server exposes the same simulator alongside its existing project tools.

After building, point a local MCP client to the dedicated server. Use `node` as the command and the absolute path to the built script as its only argument. For example, a client that accepts an `mcpServers` configuration could use this entry.

```json
{
  "mcpServers": {
    "cofounder-workflow-preview": {
      "command": "node",
      "args": [
        "/absolute/path/to/ranavibe/packages/mcp-server/dist/workflow-server.js"
      ]
    }
  }
}
```

Ask the client to list tools and confirm that the simulator is the only one on this connection. Try these arguments with that tool.

```json
{
  "policy": {
    "version": 1,
    "workflow": "quote",
    "enabled": true,
    "allowDraft": true,
    "reviewer": "lead",
    "ownerDiscountPct": 10
  },
  "scenario": {
    "action": "send",
    "recipientVerified": true,
    "optedOut": false,
    "discountPct": 11,
    "reviewAvailable": true
  }
}
```

Expected result in both structured content and JSON text

```json
{
  "simulation": true,
  "decision": "review",
  "reason": "owner_discount",
  "reviewer": "owner"
}
```

The workflow can be `quote`, `support`, `scheduling` or `custom`. All use the same rules. Use `draft` for an internal draft, `send` for an external action and `publish` to test a prohibited public action. Set the discount to zero where it does not apply. Use only these fields, with whole percentages from 0 through 100 and literal booleans. A missing or unrecognized field, invalid value or unsupported version returns a tool error.

Try one change at a time, starting from the example above.

| Change                                                                        | Expected result                                                             |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Set `discountPct` to 10                                                       | The lead reviews the send. Only a higher discount escalates to the owner.   |
| Set `action` to `draft`                                                       | The internal draft is allowed. Set `allowDraft` to false to require review. |
| Set `reviewAvailable` to false                                                | Hold the request until review is available.                                 |
| Set `enabled` to false                                                        | Hold this workflow, including drafts. Hard blocks still take precedence.    |
| Set `optedOut` to true, `recipientVerified` to false or `action` to `publish` | Block the request without offering an override.                             |

Treat each result as a preview only. Caller-supplied flags cannot establish identity, customer consent or access rights. The application remains responsible for checking permissions against trusted records, collecting approval for the exact proposed action and preventing duplicate execution. Never execute on a simulated decision, error or timeout. Do not add real customer details, raw prompts, filenames, credentials or approval tokens. Clients may log tool inputs and outputs.

## Install the full server for one local client

After the check passes, run this in a POSIX shell from the same checkout. Choose an empty installation directory so unrelated packages or project settings cannot affect the test.

```sh
set -eu
install_dir="$HOME/cofounder-mcp-local"
mkdir "$install_dir"
(cd packages/core && npm pack --ignore-scripts --pack-destination "$install_dir")
(cd packages/mcp-server && npm pack --ignore-scripts --pack-destination "$install_dir")
cd "$install_dir"
printf '%s\n' '{"private":true}' > package.json
npm install --ignore-scripts --no-fund --no-audit ./*.tgz
mkdir work
printf 'Executable %s\nWorking directory %s\n' "$PWD/node_modules/.bin/aicofounder-mcp" "$PWD/work"
```

Set the client's command and working directory to the two printed paths. The server waits for protocol messages on stdin. Keep stdout reserved for MCP. For a disposable checkout you can also run `node /absolute/path/to/ranavibe/packages/mcp-server/dist/index.js` from an empty working directory.

## Try a PII scan with the full server

The package includes project tools that read files and a project initializer that writes files. Use a sandbox with no sensitive mounts, no credentials and a client allowlist limited to `cofounder_scan_pii`. A working directory alone does not restrict filesystem access. The policy checks, compliance hints and pricing tables are local heuristics and snapshots.

Try this synthetic tool input.

```json
{ "text": "Contact sample@example.invalid", "redact": true }
```

Expect an email finding with positions and confidence, followed by `Contact [EMAIL_REDACTED]`. The scanner accepts 1 to 16,384 UTF-16 code units. By default it returns finding metadata only. With `redact: true`, the scanner masks all detected spans, including overlaps and matches below the reporting threshold. If nothing matches, it omits the text entirely.

Detection can miss personal information. The scanner does not save scan text, but the calling client may record inputs and outputs. Keep real credentials and private records out of pilot requests. Review tool permissions, logging and retention before enabling a production agent.
