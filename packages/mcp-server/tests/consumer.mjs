// Run after building Core and the MCP server. Only the packed files are tested.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = mkdtempSync(join(tmpdir(), 'cofounder-mcp-'));
const packages = fileURLToPath(new URL('../../', import.meta.url));

function npm(cwd, args) {
  return execFileSync('npm', args, {
    cwd,
    encoding: 'utf8',
    timeout: 180_000,
    maxBuffer: 8 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'inherit'],
  });
}

function pack(name) {
  const [pkg] = JSON.parse(
    npm(join(packages, name), [
      'pack',
      '--ignore-scripts',
      // npm 10 can mix Core prepare output into the JSON response.
      '--foreground-scripts=false',
      '--json',
      '--pack-destination',
      dir,
    ])
  );
  assert.ok(
    pkg.files.some(({ path }) => path === 'dist/index.js'),
    'Missing build'
  );
  assert.ok(
    !pkg.files.some(({ path }) =>
      /(^|\/)(?:\.env(?:\.|$)|\.npmrc$)|\.(?:pem|key)$/.test(path)
    ),
    'Unexpected private file'
  );
  return pkg;
}

const workflowName = 'cofounder_evaluate_workflow';
const example = {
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

async function verifyWorkflow(client, tools) {
  const tool = tools.find(({ name }) => name === workflowName);
  assert.equal(tool?.annotations?.readOnlyHint, true);
  assert.equal(tool.annotations.openWorldHint, false);
  assert.equal(tool.inputSchema.additionalProperties, false);
  assert.equal(tool.inputSchema.properties.policy.additionalProperties, false);
  assert.equal(
    tool.inputSchema.properties.scenario.additionalProperties,
    false
  );
  const call = (args) =>
    client.callTool({ name: workflowName, arguments: args });
  const check = async (policy, scenario, decision, reason, reviewer = null) => {
    const response = await call({
      policy: { ...example.policy, ...policy },
      scenario: { ...example.scenario, ...scenario },
    });
    const expected = { simulation: true, decision, reason, reviewer };
    assert.ok(!response.isError);
    assert.deepEqual(response.structuredContent, expected);
    assert.deepEqual(JSON.parse(response.content[0].text), expected);
  };
  await check({}, {}, 'review', 'send_review', 'lead');
  await check({}, { discountPct: 11 }, 'review', 'owner_discount', 'owner');
  await check(
    { reviewer: 'owner', workflow: 'support' },
    { discountPct: 0 },
    'review',
    'send_review',
    'owner'
  );
  await check(
    { workflow: 'scheduling' },
    { action: 'draft' },
    'allow',
    'draft_permitted'
  );
  await check(
    { workflow: 'custom', allowDraft: false },
    { action: 'draft' },
    'review',
    'draft_review',
    'lead'
  );
  await check({ enabled: false }, { action: 'draft' }, 'hold', 'paused');
  await check(
    {},
    { reviewAvailable: false, discountPct: 100 },
    'hold',
    'review_unavailable',
    'owner'
  );
  await check({ enabled: false }, { optedOut: true }, 'block', 'opted_out');
  await check(
    {},
    { recipientVerified: false },
    'block',
    'unverified_recipient'
  );
  await check({}, { action: 'publish' }, 'block', 'publish_forbidden');

  for (const bad of [
    {},
    { ...example, comment: 'sample@example.invalid' },
    { ...example, policy: null },
    { ...example, scenario: [] },
    { ...example, policy: { ...example.policy, version: 2 } },
    { ...example, policy: { ...example.policy, ownerDiscountPct: -1 } },
    { ...example, policy: { ...example.policy, enabled: 'false' } },
    { ...example, policy: { ...example.policy, reviewer: 'other' } },
    { ...example, scenario: { ...example.scenario, action: 'unknown' } },
    { ...example, scenario: { ...example.scenario, discountPct: 0.5 } },
    { ...example, scenario: { ...example.scenario, discountPct: 101 } },
    { ...example, scenario: { ...example.scenario, approved: true } },
    { ...example, scenario: { ...example.scenario, optedOut: undefined } },
  ]) {
    const invalid = await call(bad);
    assert.equal(invalid.isError, true);
    assert.equal(invalid.structuredContent, undefined);
    assert.doesNotMatch(JSON.stringify(invalid), /sample@example/);
  }
}

async function verify(core, server) {
  // Resolve the SDK and Core from the installed package, never the checkout.
  const manifest = join(dir, 'node_modules', server.name, 'package.json');
  const installed = JSON.parse(readFileSync(manifest, 'utf8'));
  const fromServer = createRequire(manifest);
  assert.equal(installed.version, server.version);
  assert.ok(
    !Object.values(installed.dependencies).some((v) =>
      v.startsWith('workspace:')
    )
  );
  assert.equal(
    fromServer.resolve(core.name),
    join(dir, 'node_modules', core.name, 'dist/index.js')
  );
  const { Client } = fromServer('@modelcontextprotocol/sdk/client/index.js');
  const { StdioClientTransport } = fromServer(
    '@modelcontextprotocol/sdk/client/stdio.js'
  );
  const client = new Client({ name: 'cofounder-smoke', version: '1.0.0' });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [join(dir, 'node_modules/.bin/aicofounder-mcp')],
    cwd: dir,
    env: { HOME: dir },
    stderr: 'pipe',
  });
  let stderr = '';
  transport.stderr.on('data', (chunk) => {
    stderr += chunk;
  });
  const scan = (args) =>
    client.callTool({ name: 'cofounder_scan_pii', arguments: args });
  const email = 'sample@example.invalid';
  const postcode = '12345';
  const token = 'synthetic_example_credential';
  const card = '4111 1111 1111 1111';
  const sample =
    'Contact ' +
    email +
    ' in ' +
    postcode +
    ' api_key=' +
    token +
    ' card ' +
    card;
  const checkPrivate = (output) => {
    for (const value of [email, postcode, token, '4111', '1111']) {
      assert.ok(!output.includes(value), 'A synthetic match was repeated');
    }
  };

  try {
    await client.connect(transport);
    assert.equal(client.getServerVersion()?.version, server.version);
    const { tools } = await client.listTools();
    assert.ok(tools.some(({ name }) => name === 'cofounder_scan_pii'));
    await verifyWorkflow(client, tools);
    const { resources } = await client.listResources();
    const { prompts } = await client.listPrompts();
    const template = await client.readResource({
      uri: 'aicofounder://templates/default',
    });
    assert.match(template.contents[0].text, /quality_gates:/);

    const report = await scan({ text: sample });
    assert.ok(!report.isError);
    assert.match(report.content[0].text, /EMAIL/);
    assert.ok(!report.content[0].text.includes('Contact '));
    checkPrivate(JSON.stringify(report));

    const normal = await scan({ text: sample, redact: true });
    assert.ok(!normal.isError);
    assert.match(normal.content[0].text, /EMAIL/);
    assert.match(normal.content[0].text, /Redacted Text/);
    checkPrivate(JSON.stringify(normal));

    // The threshold filters findings but cannot let lower-confidence text through.
    const masked = await scan({
      text: sample,
      redact: true,
      min_confidence: 1,
    });
    assert.ok(!masked.isError);
    assert.match(
      masked.content[0].text,
      /Contact \[EMAIL_REDACTED\] in \[ZIP_REDACTED\]/
    );
    assert.match(masked.content[0].text, /\[API_KEY_REDACTED\]/);
    assert.match(masked.content[0].text, /\[CARD_REDACTED\]/);
    checkPrivate(JSON.stringify(masked));

    // A shorter overlapping match must not leave any part of the longer one.
    const overlap = await scan({ text: 'routing:123456789', redact: true });
    assert.ok(!overlap.isError);
    assert.match(overlap.content[0].text, /Redacted Text/);
    assert.ok(!JSON.stringify(overlap).includes('routing:'));
    assert.ok(!JSON.stringify(overlap).includes('123456789'));

    for (const args of [
      { text: sample, min_confidence: 2 },
      { text: sample, redact: 'yes' },
      { text: 'a'.repeat(16_385) },
    ]) {
      const invalid = await scan(args);
      assert.equal(invalid.isError, true);
      checkPrivate(JSON.stringify(invalid));
    }
    console.log(
      'Verified local stdio, template and PII checks with ' +
        tools.length +
        ' tools, ' +
        resources.length +
        ' resources and ' +
        prompts.length +
        ' prompts.'
    );
  } finally {
    await client.close();
    checkPrivate(stderr);
  }

  const preview = new Client({ name: 'workflow-smoke', version: '1.0.0' });
  const previewTransport = new StdioClientTransport({
    command: process.execPath,
    args: [join(dir, 'node_modules', server.name, 'dist/workflow-server.js')],
    cwd: dir,
    env: { HOME: dir },
    stderr: 'pipe',
  });
  let previewStderr = '';
  previewTransport.stderr.on('data', (chunk) => {
    previewStderr += chunk;
  });
  try {
    await preview.connect(previewTransport);
    const { tools } = await preview.listTools();
    assert.deepEqual(
      tools.map(({ name }) => name),
      [workflowName]
    );
    await verifyWorkflow(preview, tools);
    const unavailable = await preview.callTool({
      name: 'cofounder_scan_pii',
      arguments: { text: email },
    });
    assert.equal(unavailable.isError, true);
    checkPrivate(JSON.stringify(unavailable));
    console.log('Verified workflow decisions and restricted workflow server.');
  } finally {
    await preview.close();
    checkPrivate(previewStderr);
  }
}

try {
  const core = pack('core');
  const server = pack('mcp-server');
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ private: true }));
  npm(dir, [
    'install',
    '--ignore-scripts',
    '--no-fund',
    '--no-audit',
    join(dir, core.filename),
    join(dir, server.filename),
  ]);
  await verify(core, server);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
