'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Check, Copy } from 'lucide-react';

import { example, channels } from './example.mjs';

const preview =
  'https://cofounder.cx/downloads/waymakerai-aicofounder-guard-1.0.1-rc.2.tgz';

function Snippet({ label, code }: { label: string; code: string }) {
  const [status, setStatus] = useState('');

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setStatus('Copied');
    } catch {
      setStatus('Select the code below and copy it manually.');
    }
  }

  return (
    <div className="rounded-lg border border-border bg-background-secondary">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2">
        <span className="font-mono text-sm">{label}</span>
        <button
          type="button"
          className="btn-secondary gap-2 px-3 py-2"
          aria-label={`Copy ${label}`}
          onClick={copy}
        >
          {status === 'Copied' ? (
            <Check className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Copy className="h-4 w-4" aria-hidden="true" />
          )}
          Copy
        </button>
      </div>
      <p
        role="status"
        className={status ? 'px-4 pt-3 text-sm font-medium' : 'sr-only'}
      >
        {status}
      </p>
      <pre
        role="region"
        aria-label={label}
        tabIndex={0}
        className="focus-ring overflow-x-auto rounded-lg p-4 text-sm leading-6"
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}

export default function QuickStartPage() {
  return (
    <article className="container-narrow py-12 md:py-16">
      <Link
        href="/docs"
        className="focus-ring inline-flex items-center gap-2 text-sm font-medium hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Documentation
      </Link>

      <header className="mb-10 mt-8 max-w-2xl">
        <p className="mb-3 text-sm font-semibold">
          CoFounder Guard · Quick start
        </p>
        <h1 className="text-balance text-4xl font-bold tracking-tight md:text-5xl">
          Redact an email before and after an AI reply
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-foreground-secondary">
          Test a customer message and a simulated reply on your computer. The
          script uses a fictional address and runs without an AI model or API
          key.
        </p>
        <Link
          href="/playground"
          className="focus-ring mt-4 inline-flex items-center gap-2 font-medium hover:underline"
        >
          Try the browser demo without installing anything
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </Link>
      </header>

      <section className="mb-10 space-y-4">
        <h2 className="text-2xl font-semibold">1. Install Guard</h2>
        <p>
          Use a current Node.js LTS release with npm. Open a terminal in a new,
          empty folder and run both commands.
        </p>
        <p>
          This preview adds opt-in checks for streamed text, text files and tool
          calls. Test it in a separate project before upgrading.
        </p>
        <Snippet
          label="Install commands"
          code={'npm init -y\nnpm install --ignore-scripts ' + preview}
        />
        <div className="flex flex-wrap gap-4 text-sm font-medium">
          <a className="underline underline-offset-4" href={preview} download>
            Download Guard 1.0.1-rc.2
          </a>
          <a
            className="underline underline-offset-4"
            href="/downloads/SHA256SUMS.txt"
          >
            SHA-256 checksum
          </a>
          <a
            className="underline underline-offset-4"
            href="https://github.com/waymaker-ai/ranavibe/tree/main/packages/guard"
          >
            Source code
          </a>
        </div>
        <details className="text-sm leading-relaxed">
          <summary className="cursor-pointer font-medium">
            Prefer the npm registry version?
          </summary>
          <p className="mt-2">
            Run{' '}
            <code className="break-all">
              npm install @waymakerai/aicofounder-guard
            </code>{' '}
            in a separate project. The registry version may differ from this
            preview.
          </p>
        </details>
      </section>

      <section className="mb-10 space-y-4">
        <h2 className="text-2xl font-semibold">2. Check both messages</h2>
        <p>
          Save this code as <code>check.mjs</code> in the same folder. The reply
          deliberately repeats the address so you can check whether the output
          filter catches it too.
        </p>
        <Snippet label="check.mjs" code={example} />
      </section>

      <section className="mb-10 space-y-4">
        <h2 className="text-2xl font-semibold">3. Run the test</h2>
        <Snippet label="Run command" code="node check.mjs" />
        <p className="font-medium">Expected output</p>
        <pre className="code-block whitespace-pre-wrap break-words text-sm">
          <code>PASS · Email redacted in input and output.</code>
        </pre>
        <p>
          To test blocking, change <code>{"pii: 'redact'"}</code> to{' '}
          <code>{"pii: 'block'"}</code> and run it again. You should see{' '}
          <code>Error: Blocked input</code>. The script stops before it creates
          a reply.
        </p>
      </section>

      <section id="channels" className="mb-10 space-y-4 scroll-mt-24">
        <h2 className="text-2xl font-semibold">
          4. Check a stream, a file and a tool call
        </h2>
        <p>
          Save this second example as <code>channels.mjs</code>. The email
          arrives in two fragments. Guard waits for the reply to finish before
          returning checked text.
        </p>
        <Snippet label="channels.mjs" code={channels} />
        <Snippet label="Run channel checks" code="node channels.mjs" />
        <pre className="code-block whitespace-pre-wrap break-words text-sm">
          <code>PASS · Stream and file redacted. Tool decisions checked.</code>
        </pre>
        <ul className="list-disc space-y-3 pl-5">
          <li>
            <strong>Streams.</strong> Supply decoded text chunks. Buffering adds
            latency. The limit is 8,192 chunks and 64 KiB of text.
          </li>
          <li>
            <strong>Attachments.</strong> Supply UTF-8 plain text, CSV or
            Markdown up to 64 KiB per file. Hold unsupported files for review.
            This check does not scan images or extract PDF text.
          </li>
          <li>
            <strong>Tools.</strong> Define trusted read and write operations in
            your app. Stop on review, block or error. Validate permissions,
            arguments and the exact action before execution.
          </li>
        </ul>
        <p>
          Use only the returned text after an allow or redact decision. These
          helpers run when you call them. They do not intercept traffic
          automatically or send activity to Waymaker.
        </p>
      </section>

      <section className="card space-y-4">
        <h2 className="text-xl font-semibold">Before you connect a model</h2>
        <p>
          Pass only the checked input to your model. Check its actual reply
          before showing it to anyone. If either check blocks or fails, stop and
          ask for review. Keep original messages and detection details out of
          logs.
        </p>
        <p>
          A passing test covers this one email format. Try other fictional
          addresses and ordinary messages to check for missed matches and
          unnecessary redactions.
        </p>
      </section>

      <section className="mt-8 space-y-3">
        <h2 className="text-xl font-semibold">
          Using Cameron or Waymaker agents?
        </h2>
        <p>
          Sign in to see the last seven days of recorded checks, privacy flags
          and estimated model costs on supported paths.
        </p>
        <a
          className="inline-block underline underline-offset-4"
          href="https://go.waymaker.cx/settings/guardrails"
        >
          View my Guardrails activity
        </a>
        <p>
          For help configuring a workflow,{' '}
          <a
            className="underline underline-offset-4"
            href="https://agency.waymaker.cx/ai-guardrails"
          >
            request a managed implementation
          </a>
          .
        </p>
      </section>
      <nav
        aria-label="More about Guard"
        className="mt-8 flex flex-wrap items-center justify-between gap-4"
      >
        <Link href="/docs" className="focus-ring font-medium hover:underline">
          Browse the documentation
        </Link>
        <Link href="/playground" className="btn-primary gap-2 px-4 py-3">
          Open the playground
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </nav>
    </article>
  );
}
