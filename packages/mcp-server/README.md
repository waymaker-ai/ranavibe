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

The check packs both packages, installs the tarballs together in a temporary npm project with installation scripts disabled and launches its installed CLI. It checks the MCP handshake and catalog, reads a default template and tests PII responses and error handling with synthetic data. It removes the temporary project on exit. npm needs access to the dependency registry.

## Install for one local client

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

## Start with a restricted pilot

The package includes project tools that read files and a project initializer that writes files. Use a sandbox with no sensitive mounts, no credentials and a client allowlist limited to `cofounder_scan_pii`. A working directory alone does not restrict filesystem access. The policy checks, compliance hints and pricing tables are local heuristics and snapshots.

Try this synthetic tool input.

```json
{ "text": "Contact sample@example.invalid", "redact": true }
```

Expect an email finding with positions and confidence, followed by `Contact [EMAIL_REDACTED]`. The scanner accepts 1 to 16,384 UTF-16 code units. By default it returns finding metadata only. With `redact: true`, the scanner masks all detected spans, including overlaps and matches below the reporting threshold. If nothing matches, it omits the text entirely.

Detection can miss personal information. The scanner does not save scan text, but the calling client may record inputs and outputs. Keep real credentials and private records out of pilot requests. Review tool permissions, logging and retention before enabling a production agent.
