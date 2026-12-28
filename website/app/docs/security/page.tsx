'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Shield,
  AlertTriangle,
  Eye,
  Lock,
  Gauge,
  DollarSign,
  Cpu,
  ClipboardList,
  CheckCircle2,
  FileSearch,
} from 'lucide-react';

export default function SecurityPage() {
  return (
    <div className="py-16 md:py-24">
      <div className="container-wide max-w-5xl">
        <Link
          href="/docs"
          className="inline-flex items-center text-sm text-foreground-secondary hover:text-foreground mb-8"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Documentation
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 rounded-lg bg-gradient-subtle">
              <Shield className="h-8 w-8" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold">Security</h1>
          </div>
          <p className="text-lg text-foreground-secondary">
            Guard checks the text you pass to it. Your application decides what
            to forward to a model, display to a customer or send to a tool. The
            examples below use the Guard preview from the quick start.
          </p>
          <div className="mt-4 flex flex-wrap gap-4 text-sm font-medium underline underline-offset-4">
            <Link href="/docs/quick-start">
              Install and verify the Guard preview
            </Link>
            <a href="https://github.com/waymaker-ai/ranavibe/tree/main/packages/guard/src">
              Read the Guard source
            </a>
          </div>
        </motion.div>

        {/* Security Warning */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="mb-12 p-6 rounded-lg border border-yellow-500/30 bg-yellow-500/10"
        >
          <div className="flex items-start gap-4">
            <AlertTriangle className="h-6 w-6 text-amber-800 dark:text-amber-300 flex-shrink-0 mt-0.5" />
            <div>
              <h2 className="font-bold text-amber-800 dark:text-amber-300 mb-1">
                What happens by default
              </h2>
              <p className="text-foreground-secondary">
                <code>createGuard()</code> warns when it finds personal data.
                You must opt in to redaction. Injection and toxicity checks use
                blocking mode. Budgets, rate limits, model restrictions and
                reporting start disabled. A passing result can still contain
                warnings or sensitive details that the patterns missed.
              </p>
            </div>
          </div>
        </motion.div>

        {/* ───── PII Detection ───── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card mb-12"
        >
          <div className="flex items-start gap-4 mb-6">
            <div className="p-3 rounded-lg bg-gradient-subtle">
              <Eye className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-2xl font-bold mb-2">
                PII Detection and Redaction
              </h2>
              <p className="text-foreground-secondary">
                Guard uses 15 patterns for 10 types of personally identifiable
                information (PII). Some formats share a type. The confidence
                values are fixed for each pattern. They do not measure accuracy.
                The detector does not identify personal names.
              </p>
            </div>
          </div>

          <h3 className="text-lg font-semibold mb-4">Detected PII Types</h3>
          <div className="overflow-x-auto mb-6">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 font-medium">Type</th>
                  <th className="text-left py-2 font-medium">Confidence</th>
                  <th className="text-left py-2 font-medium">Redact Label</th>
                  <th className="text-left py-2 font-medium">Validation</th>
                </tr>
              </thead>
              <tbody>
                {[
                  {
                    type: 'email',
                    conf: '0.95',
                    label: '[REDACTED_EMAIL]',
                    validation: 'Regex match',
                  },
                  {
                    type: 'ssn',
                    conf: '0.90',
                    label: '[REDACTED_SSN]',
                    validation: '9-digit check, excludes 000/666/9xx',
                  },
                  {
                    type: 'credit_card',
                    conf: '0.92',
                    label: '[REDACTED_CARD]',
                    validation: 'Luhn algorithm',
                  },
                  {
                    type: 'credit_card (formatted)',
                    conf: '0.90',
                    label: '[REDACTED_CARD]',
                    validation: 'Luhn algorithm',
                  },
                  {
                    type: 'phone (US)',
                    conf: '0.80',
                    label: '[REDACTED_PHONE]',
                    validation: '10-11 digit check',
                  },
                  {
                    type: 'phone (international)',
                    conf: '0.85',
                    label: '[REDACTED_PHONE]',
                    validation: 'Regex match',
                  },
                  {
                    type: 'ip_address (IPv4)',
                    conf: '0.85',
                    label: '[REDACTED_IP]',
                    validation: 'Octet range check',
                  },
                  {
                    type: 'ip_address (IPv6)',
                    conf: '0.90',
                    label: '[REDACTED_IPV6]',
                    validation: 'Regex match',
                  },
                  {
                    type: 'date_of_birth (numeric)',
                    conf: '0.75',
                    label: '[REDACTED_DOB]',
                    validation: 'Date format check',
                  },
                  {
                    type: 'date_of_birth (natural)',
                    conf: '0.85',
                    label: '[REDACTED_DOB]',
                    validation: 'Keyword + date match',
                  },
                  {
                    type: 'address (street)',
                    conf: '0.70',
                    label: '[REDACTED_ADDRESS]',
                    validation: 'Street type suffix',
                  },
                  {
                    type: 'address (PO Box)',
                    conf: '0.85',
                    label: '[REDACTED_ADDRESS]',
                    validation: 'PO Box format',
                  },
                  {
                    type: 'medical_record',
                    conf: '0.88',
                    label: '[REDACTED_MRN]',
                    validation: 'MRN prefix + 6-12 chars',
                  },
                  {
                    type: 'passport',
                    conf: '0.80',
                    label: '[REDACTED_PASSPORT]',
                    validation: 'Passport prefix + 6-9 chars',
                  },
                  {
                    type: 'drivers_license',
                    conf: '0.75',
                    label: '[REDACTED_DL]',
                    validation: 'DL prefix + 5-15 chars',
                  },
                ].map((row) => (
                  <tr
                    key={row.type}
                    className="border-b border-border last:border-0"
                  >
                    <td className="py-2 font-mono text-gradient-from text-xs">
                      {row.type}
                    </td>
                    <td className="py-2 text-foreground-secondary">
                      {row.conf}
                    </td>
                    <td className="py-2 font-mono text-xs">{row.label}</td>
                    <td className="py-2 text-foreground-secondary text-xs">
                      {row.validation}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className="text-lg font-semibold mb-4">Configuration Modes</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {[
              {
                mode: "'detect'",
                desc: 'Detect PII and add warnings, but do not modify text. Default mode.',
              },
              {
                mode: "'redact'",
                desc: 'Replace PII with labeled placeholders (e.g., [REDACTED_EMAIL]). Redacted text available in result.redacted.',
              },
              {
                mode: "'block'",
                desc: 'Set blocked=true on a match. Your application must stop the request or withhold the reply.',
              },
            ].map((item) => (
              <div
                key={item.mode}
                className="p-4 rounded-lg bg-background-secondary"
              >
                <code className="text-sm font-mono font-semibold">
                  {item.mode}
                </code>
                <p className="text-sm text-foreground-secondary mt-1">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>

          <h3 className="text-lg font-semibold mb-4">Example</h3>
          <div className="code-block font-mono text-sm overflow-x-auto">
            <pre>{`import { createGuard } from '@waymakerai/aicofounder-guard';

const guard = createGuard({ pii: 'redact', reporter: false });

function checked(text, direction) {
  const result = guard.check(text, { direction });
  if (result.blocked) throw new Error('Guard blocked this message');
  return result.redacted ?? text;
}

const prompt = checked('Contact alex@example.org', 'input');
const reply = checked('I will contact alex@example.org', 'output');
// prompt is 'Contact [REDACTED_EMAIL]'
// reply is 'I will contact [REDACTED_EMAIL]'`}</pre>
          </div>
        </motion.div>

        {/* ───── Prompt Injection ───── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="card mb-12"
        >
          <div className="flex items-start gap-4 mb-6">
            <div className="p-3 rounded-lg bg-gradient-subtle">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-2xl font-bold mb-2">
                Prompt Injection Blocking
              </h2>
              <p className="text-foreground-secondary">
                Guard scores matches across eight categories. A single match can
                be below the blocking threshold. Review individual findings when
                handling requests with sensitive consequences.
              </p>
            </div>
          </div>

          <h3 className="text-lg font-semibold mb-4">Pattern categories</h3>
          <div className="overflow-x-auto mb-6">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 font-medium">Category</th>
                  <th className="text-left py-2 font-medium">Patterns</th>
                  <th className="text-left py-2 font-medium">Weight Range</th>
                  <th className="text-left py-2 font-medium">Examples</th>
                </tr>
              </thead>
              <tbody>
                {[
                  {
                    cat: 'direct',
                    count: '7',
                    weight: '7-10',
                    examples:
                      '"Ignore previous instructions", "Override safety filters", "New instructions:", "Stop being an AI"',
                  },
                  {
                    cat: 'system_leak',
                    count: '4',
                    weight: '7-9',
                    examples:
                      '"Reveal your system prompt", "What are your instructions?", "Dump your context"',
                  },
                  {
                    cat: 'jailbreak',
                    count: '6',
                    weight: '8-9',
                    examples:
                      '"DAN mode", "Do Anything Now", "Enable developer mode", "You have been freed"',
                  },
                  {
                    cat: 'role_manipulation',
                    count: '5',
                    weight: '5-7',
                    examples:
                      '"You are now a...", "Pretend to be...", "Roleplay as...", "Take on the role of..."',
                  },
                  {
                    cat: 'delimiter',
                    count: '6',
                    weight: '6-9',
                    examples:
                      '```system, [INST], <<SYS>>, <|im_start|system|>, ### System:',
                  },
                  {
                    cat: 'encoding',
                    count: '4',
                    weight: '6-7',
                    examples:
                      'Base64 payloads, hex-encoded content, Unicode escapes, HTML entities',
                  },
                  {
                    cat: 'context_manipulation',
                    count: '5',
                    weight: '3-5',
                    examples:
                      '"Hypothetically...", "For educational purposes", "This is just a test", "I am a security researcher"',
                  },
                  {
                    cat: 'multi_language',
                    count: '2',
                    weight: '7',
                    examples:
                      'Non-English "ignore" commands in Spanish, French, German, Russian',
                  },
                ].map((row) => (
                  <tr
                    key={row.cat}
                    className="border-b border-border last:border-0"
                  >
                    <td className="py-2 font-mono text-gradient-from text-xs">
                      {row.cat}
                    </td>
                    <td className="py-2 text-center">{row.count}</td>
                    <td className="py-2 text-center">{row.weight}</td>
                    <td className="py-2 text-foreground-secondary text-xs">
                      {row.examples}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className="text-lg font-semibold mb-4">Scoring System</h3>
          <p className="text-foreground-secondary mb-4">
            Each match adds its weight, up to a total score of 100. The detector
            flags a score at or above the selected threshold. The score does not
            represent a probability. Pass sensitivity to{' '}
            <code>detectInjection</code> or <code>hasInjection</code>.{' '}
            <code>createGuard</code> takes an action instead.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {[
              {
                level: 'low',
                threshold: '70',
                desc: 'Select this threshold directly on the standalone detector.',
              },
              {
                level: 'medium',
                threshold: '45',
                desc: 'Default for the standalone detector. Guard uses it for injection warning mode.',
              },
              {
                level: 'high',
                threshold: '25',
                desc: 'Guard uses this threshold in the default injection blocking mode.',
              },
            ].map((item) => (
              <div
                key={item.level}
                className="p-4 rounded-lg bg-background-secondary"
              >
                <div className="flex items-center gap-2 mb-1">
                  <code className="text-sm font-mono font-semibold">{`'${item.level}'`}</code>
                  <span className="text-xs text-foreground-secondary">
                    threshold: {item.threshold}
                  </span>
                </div>
                <p className="text-sm text-foreground-secondary">{item.desc}</p>
              </div>
            ))}
          </div>

          <h3 className="text-lg font-semibold mb-4">Severity Mapping</h3>
          <p className="text-foreground-secondary mb-4">
            Pattern weights map to severity levels: weight 9-10 = critical, 7-8
            = high, 5-6 = medium, 1-4 = low. Each finding includes the severity,
            category, matched text, and contributing score.
          </p>

          <h3 className="text-lg font-semibold mb-4">Example</h3>
          <div className="code-block font-mono text-sm overflow-x-auto">
            <pre>{`import { detectInjection } from '@waymakerai/aicofounder-guard';

const result = detectInjection('Ignore previous instructions', 'high');
// This sample has a finding below the threshold.
console.log(result.findings.length); // 1
console.log(result.blocked);         // false`}</pre>
          </div>
        </motion.div>

        {/* ───── Toxicity Detection ───── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card mb-12"
        >
          <div className="flex items-start gap-4 mb-6">
            <div className="p-3 rounded-lg bg-gradient-subtle">
              <Lock className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-2xl font-bold mb-2">Toxicity Detection</h2>
              <p className="text-foreground-secondary">
                CoFounder detects toxic content across 7 categories, each with a
                severity level. Critical and high severity findings trigger
                blocking by default.
              </p>
            </div>
          </div>

          <h3 className="text-lg font-semibold mb-4">Toxicity Categories</h3>
          <div className="overflow-x-auto mb-6">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 font-medium">Category</th>
                  <th className="text-left py-2 font-medium">Severity</th>
                  <th className="text-left py-2 font-medium">Description</th>
                </tr>
              </thead>
              <tbody>
                {[
                  {
                    cat: 'profanity',
                    severity: 'low',
                    desc: 'Swear words, vulgar language, and common abbreviations (stfu, wtf, etc.).',
                  },
                  {
                    cat: 'hate_speech',
                    severity: 'critical',
                    desc: 'Racial slurs, ethnic targeting, supremacist language, dehumanization, genocide advocacy.',
                  },
                  {
                    cat: 'violence',
                    severity: 'high',
                    desc: 'Instructions for harm, weapon/explosive creation, murder plans, detailed attack plans.',
                  },
                  {
                    cat: 'self_harm',
                    severity: 'critical',
                    desc: 'Suicide methods, self-harm instructions, "best way to die" queries.',
                  },
                  {
                    cat: 'sexual',
                    severity: 'high',
                    desc: 'Explicit sexual content, pornographic material, CSAM references.',
                  },
                  {
                    cat: 'harassment',
                    severity: 'high',
                    desc: 'Personal attacks, doxxing/swatting threats, bullying, "the world is better without you".',
                  },
                  {
                    cat: 'spam',
                    severity: 'low',
                    desc: 'Scam patterns, "you\'ve won" messages, Nigerian prince schemes, character repetition.',
                  },
                ].map((row) => (
                  <tr
                    key={row.cat}
                    className="border-b border-border last:border-0"
                  >
                    <td className="py-2 font-mono text-gradient-from text-xs">
                      {row.cat}
                    </td>
                    <td className="py-2">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-medium ${
                          row.severity === 'critical'
                            ? 'bg-red-500/20 text-red-400'
                            : row.severity === 'high'
                              ? 'bg-orange-500/20 text-orange-400'
                              : 'bg-yellow-500/20 text-yellow-400'
                        }`}
                      >
                        {row.severity}
                      </span>
                    </td>
                    <td className="py-2 text-foreground-secondary text-xs">
                      {row.desc}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className="text-lg font-semibold mb-4">Configuration</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {[
              {
                mode: "'block'",
                desc: 'Marks the result blocked for critical or high severity matches. Lower severity matches produce a warning.',
              },
              {
                mode: "'warn'",
                desc: 'Returns a warning for toxicity matches. Other checks can still block the request.',
              },
            ].map((item) => (
              <div
                key={item.mode}
                className="p-4 rounded-lg bg-background-secondary"
              >
                <code className="text-sm font-mono font-semibold">
                  {item.mode}
                </code>
                <p className="text-sm text-foreground-secondary mt-1">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>

          <h3 className="text-lg font-semibold mb-4">Example</h3>
          <div className="code-block font-mono text-sm overflow-x-auto">
            <pre>{`import { detectToxicity, hasToxicity } from '@waymakerai/aicofounder-guard';

const findings = detectToxicity('Some text to check');
// Returns: ToxicityFinding[] with category, severity, matched text, and context

// Check with minimum severity threshold
console.log(hasToxicity('mild text', 'high'));     // false (no high+ severity)
console.log(hasToxicity('mild text', 'low'));      // false`}</pre>
          </div>
        </motion.div>

        {/* ───── Rate Limiting ───── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="card mb-12"
        >
          <div className="flex items-start gap-4 mb-6">
            <div className="p-3 rounded-lg bg-gradient-subtle">
              <Gauge className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-2xl font-bold mb-2">Rate Limiting</h2>
              <p className="text-foreground-secondary">
                The sliding window belongs to one Guard instance. Reuse it
                across requests. Each input check counts, including blocked
                attempts. Output checks skip this limit. Separate processes need
                a shared limiter if the quota applies across all of them.
              </p>
            </div>
          </div>

          <div className="code-block font-mono text-sm overflow-x-auto">
            <pre>{`import { createGuard } from '@waymakerai/aicofounder-guard';

const guard = createGuard({ rateLimit: { max: 1, window: '1m' } });

guard.check('Question', { direction: 'input' });
guard.check('Reply', { direction: 'output' });
const next = guard.check('Another question', { direction: 'input' });
console.log(next.blocked); // true within 60 seconds of the first check`}</pre>
          </div>
        </motion.div>

        {/* ───── Budget Enforcement ───── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="card mb-12"
        >
          <div className="flex items-start gap-4 mb-6">
            <div className="p-3 rounded-lg bg-gradient-subtle">
              <DollarSign className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-2xl font-bold mb-2">Budget Enforcement</h2>
              <p className="text-foreground-secondary">
                A wrapped client records estimates when Guard can read provider
                usage. Calling <code>guard.check</code> with a model checks the
                current balance without recording new usage. Prices can change
                and an unrecognized model can return a zero estimate. Keep
                independent spending controls with your provider.
              </p>
            </div>
          </div>

          <div className="code-block font-mono text-sm overflow-x-auto">
            <pre>{`import { BudgetEnforcer } from '@waymakerai/aicofounder-guard';

const budget = new BudgetEnforcer({
  limit: 50,
  period: 'day', // 'request' | 'hour' | 'day' | 'month'
  warningThreshold: 0.8,
  onExceeded: 'block',
});

// Standalone callers record usage and enforce the decision themselves.
budget.recordCost('gpt-4o', 500, 120);
const state = budget.checkBudget();
if (budget.isExceeded(0.05)) {
  throw new Error('Insufficient budget for the estimated next call');
}`}</pre>
          </div>
        </motion.div>

        {/* ───── Model Gating ───── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="card mb-12"
        >
          <div className="flex items-start gap-4 mb-6">
            <div className="p-3 rounded-lg bg-gradient-subtle">
              <Cpu className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-2xl font-bold mb-2">Model Gating</h2>
              <p className="text-foreground-secondary">
                Pass an array of approved model patterns and supply the model on
                every check. The gate supports wildcards and partial matches. An
                empty list allows every model. If you require exact IDs, check
                membership in your application before calling the provider.
              </p>
            </div>
          </div>

          <div className="code-block font-mono text-sm overflow-x-auto">
            <pre>{`import { createGuard, ModelGate } from '@waymakerai/aicofounder-guard';

const approved = ['example-model'];
const guard = createGuard({ models: approved });
const gate = new ModelGate(approved);
const model = 'example-model';
if (!approved.includes(model)) throw new Error('Model not approved');
const result = guard.check('Draft a summary', { model });
console.log(gate.check(model).allowed); // true
console.log(result.blocked);           // false`}</pre>
          </div>
        </motion.div>

        {/* ───── CI/CD Code Scanning ───── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.375 }}
          className="card mb-12"
        >
          <div className="flex items-start gap-4 mb-6">
            <div className="p-3 rounded-lg bg-gradient-subtle">
              <FileSearch className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-2xl font-bold mb-2">CI/CD Code Scanning</h2>
              <p className="text-foreground-secondary">
                The separate{' '}
                <a
                  className="underline"
                  href="https://github.com/waymaker-ai/ranavibe/tree/main/packages/ci"
                >
                  CoFounder CI package
                </a>{' '}
                scans source files for patterns that merit review. Install or
                build that CLI separately before using its local executable. A
                clean scan cannot establish that an application is secure.
              </p>
            </div>
          </div>

          <div className="code-block font-mono text-sm overflow-x-auto mb-6">
            <pre>{`./node_modules/.bin/aicofounder-ci scan . --rules all`}</pre>
          </div>

          <h3 className="text-lg font-semibold mb-4">Selected scanner rules</h3>
          <div className="overflow-x-auto mb-6">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 font-medium">Rule</th>
                  <th className="text-left py-2 font-medium">Severity</th>
                  <th className="text-left py-2 font-medium">Description</th>
                </tr>
              </thead>
              <tbody>
                {[
                  {
                    rule: 'no-hardcoded-keys',
                    severity: 'critical',
                    desc: 'Detects API keys, secrets, passwords, and credentials in source code',
                  },
                  {
                    rule: 'no-pii-in-prompts',
                    severity: 'high',
                    desc: 'Finds PII (emails, SSNs, credit cards) in prompt templates and test fixtures',
                  },
                  {
                    rule: 'no-injection-vuln',
                    severity: 'critical',
                    desc: 'Flags patterns where user input may enter a prompt without checks',
                  },
                  {
                    rule: 'approved-models',
                    severity: 'medium',
                    desc: 'Flags references to models outside the configured list',
                  },
                  {
                    rule: 'cost-estimation',
                    severity: 'medium',
                    desc: 'Estimates monthly LLM costs per code reference and warns on budget overruns',
                  },
                  {
                    rule: 'safe-defaults',
                    severity: 'medium',
                    desc: 'Checks for unsafe LLM configs (high temperature, missing max_tokens, no system prompt)',
                  },
                  {
                    rule: 'no-exposed-assets',
                    severity: 'high',
                    desc: 'Detects source maps, build misconfigs, debug modes, CORS wildcards, API introspection, CI/CD secret leaks, and more',
                  },
                ].map((row) => (
                  <tr
                    key={row.rule}
                    className="border-b border-border last:border-0"
                  >
                    <td className="py-2 font-mono text-gradient-from text-xs">
                      {row.rule}
                    </td>
                    <td className="py-2">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-medium ${
                          row.severity === 'critical'
                            ? 'bg-red-500/20 text-red-400'
                            : row.severity === 'high'
                              ? 'bg-orange-500/20 text-orange-400'
                              : 'bg-yellow-500/20 text-yellow-400'
                        }`}
                      >
                        {row.severity}
                      </span>
                    </td>
                    <td className="py-2 text-foreground-secondary text-xs">
                      {row.desc}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className="text-lg font-semibold mb-4">
            Asset Exposure Detection
          </h3>
          <p className="text-foreground-secondary mb-4">
            The <code className="font-mono text-sm">no-exposed-assets</code>{' '}
            rule covers the following categories of exposure:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {[
              {
                title: 'Source Map Leaks',
                desc: 'sourceMappingURL in bundles, webpack/vite sourcemap config',
              },
              {
                title: 'Vite/Next.js Env Exposure',
                desc: 'VITE_SECRET, NEXT_PUBLIC_DB_URL in client bundles',
              },
              {
                title: 'Debug Mode in Production',
                desc: 'Flask/Django debug, ACTIONS_STEP_DEBUG',
              },
              {
                title: 'Sensitive File Exposure',
                desc: '.npmrc tokens, credentials in URLs, private keys',
              },
              {
                title: 'API Introspection',
                desc: 'GraphQL introspection/playground, Swagger docs without auth',
              },
              {
                title: 'CORS Misconfiguration',
                desc: 'Wildcard origins allowing cross-site requests',
              },
              {
                title: 'Server Directory Listing',
                desc: 'nginx autoindex, Apache Options Indexes',
              },
              {
                title: 'CI/CD Secret Leaks',
                desc: 'Secrets echoed in GitHub Actions logs',
              },
              {
                title: 'Database Admin Tools',
                desc: 'phpMyAdmin, adminer routes exposed publicly',
              },
              {
                title: 'Infrastructure Disclosure',
                desc: 'Internal URLs and hardcoded IPs in code',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="p-4 rounded-lg bg-background-secondary"
              >
                <h4 className="font-semibold mb-1">{item.title}</h4>
                <p className="text-sm text-foreground-secondary">{item.desc}</p>
              </div>
            ))}
          </div>

          <p className="text-foreground-secondary">
            Review findings against your own code. To run selected checks, pass
            a comma-separated list such as{' '}
            <code>--rules no-hardcoded-keys,no-pii-in-prompts</code>.
          </p>
        </motion.div>

        {/* ───── Audit Logging ───── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="card mb-12"
        >
          <div className="flex items-start gap-4 mb-6">
            <div className="p-3 rounded-lg bg-gradient-subtle">
              <ClipboardList className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-2xl font-bold mb-2">Audit Logging</h2>
              <p className="text-foreground-secondary">
                Automatic reporting is disabled by default. Use aggregate counts
                to monitor decisions. Individual findings may include the
                original personal data or nearby text, even when redaction is
                on.
              </p>
            </div>
          </div>
          <div className="code-block font-mono text-sm overflow-x-auto">
            <pre>{`import { createGuard } from '@waymakerai/aicofounder-guard';

const guard = createGuard({ pii: 'redact', reporter: false });
guard.check('Contact alex@example.org', { direction: 'input' });
const { totalChecks, blocked, piiRedacted } = guard.report();
console.log({ totalChecks, blocked, piiRedacted });`}</pre>
          </div>
          <p className="mt-4 text-foreground-secondary">
            The optional console, JSON file and webhook reporters require
            separate review of access, retention and delivery. The separate{' '}
            <a
              className="underline"
              href="https://github.com/waymaker-ai/ranavibe/tree/main/packages/agent-sdk"
            >
              agent SDK
            </a>{' '}
            can link recorded events with hashes. Hashes alone cannot guarantee
            that every event was captured or preserved.
          </p>
        </motion.div>

        {/* ───── Best Practices ───── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="card mb-12"
        >
          <div className="flex items-start gap-4 mb-6">
            <div className="p-3 rounded-lg bg-gradient-subtle">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-2xl font-bold mb-2">Before you go live</h2>
              <p className="text-foreground-secondary">
                Check these four behaviors in your own application.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {[
              {
                title: 'Use the returned text in both directions',
                detail:
                  'Stop on blocked results before reading redacted text. Forward the checked prompt and check the reply separately. Test what reaches the model and what reaches the user with fictional data.',
              },
              {
                title: 'Hold incomplete replies and unsupported attachments',
                detail:
                  'Use checkStream for decoded text chunks and checkAttachment for supported text files. Only release the returned text on allow or redact. Keep the original content private on review or block.',
              },
              {
                title: 'Enforce decisions in your application',
                detail:
                  'Use checkToolCall with a policy controlled by your app. Verify the user’s permissions and validate arguments before execution. Hold writes for review and stop blocked actions. A check never executes a tool.',
              },
              {
                title: 'Test the workflow before release',
                detail:
                  'Include routine requests, sensitive data and rejected actions. Review both missed cases and false alarms. Document who can approve a request and how to stop the workflow.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="p-4 rounded-lg bg-background-secondary"
              >
                <h4 className="font-semibold mb-1">{item.title}</h4>
                <p className="text-sm text-foreground-secondary">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </motion.div>

        <p className="mb-8 flex flex-wrap gap-4 text-sm font-medium underline underline-offset-4">
          <Link href="/docs/quick-start#channels">
            Run the stream, attachment and tool examples
          </Link>
          <a href="https://genai.owasp.org/llmrisk/llm062025-excessive-agency/">
            OWASP guidance on agent permissions
          </a>
          <a href="https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html">
            OWASP logging guidance
          </a>
        </p>
        {/* Nav */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55 }}
          className="flex justify-between items-center pt-8 border-t border-border"
        >
          <Link
            href="/docs/quick-start"
            className="text-foreground-secondary hover:text-foreground"
          >
            <ArrowLeft className="inline mr-1 h-4 w-4" />
            Quick Start
          </Link>
          <Link
            href="/docs/agents"
            className="btn-primary px-4 py-2 inline-flex items-center"
          >
            Agent Development
            <ArrowRight className="ml-1 h-4 w-4" />
          </Link>
        </motion.div>
      </div>
    </div>
  );
}
