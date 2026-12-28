'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Book,
  Zap,
  Package,
  Terminal,
  ArrowRight,
  GitCompare,
  BookOpen,
  Brain,
  Layers,
  Building2,
  Shield,
  Activity,
  FlaskConical,
  Database,
  RefreshCw,
  Puzzle,
  Link2,
  Bot,
  DollarSign,
  Workflow,
  Settings,
  GraduationCap,
  HelpCircle,
  Sparkles,
} from 'lucide-react';

const sections = [
  {
    icon: Zap,
    title: 'Quick Start',
    description: 'Install Guard and test a fictional request and reply',
    href: '/docs/quick-start',
  },
  {
    icon: Link2,
    title: 'Local MCP server',
    description:
      'Build and test the server from source and connect a local client',
    href: '/docs/mcp',
  },
  {
    icon: Package,
    title: 'Packages',
    description:
      'Learn about @waymakerai/aicofounder-helpers, @waymakerai/aicofounder-prompts, and @waymakerai/aicofounder-rag',
    href: '/docs/packages',
  },
  {
    icon: Sparkles,
    title: 'Skill Library',
    description:
      '16 skills, 3 sub-agents, 4 commands — spec-driven, guard-enforced, compliance-aware, cost-routed',
    href: '/docs/skills',
    isNew: true,
  },
  {
    icon: GitCompare,
    title: 'What breaks without us',
    description:
      'Three real failure modes — invented APIs, committed secrets, destructive migrations — with before/after',
    href: '/docs/before-after',
    isNew: true,
  },
  {
    icon: Bot,
    title: 'Agents',
    description: 'Build autonomous AI agents with tools and memory',
    href: '/docs/agents',
  },
  {
    icon: Workflow,
    title: 'Workflows',
    description: 'Multi-step pipelines with branching and parallelism',
    href: '/docs/workflows',
  },
  {
    icon: Terminal,
    title: 'CLI Reference',
    description: 'Complete guide to all 25+ CLI commands',
    href: '/docs/cli',
  },
  {
    icon: Book,
    title: 'API Reference',
    description: 'Full API documentation for all packages',
    href: '/docs/api',
  },
  {
    icon: Brain,
    title: 'AI-Native Features',
    description:
      'Hallucination detection, confidence scoring, fact verification',
    href: '/docs/ai-native',
  },
  {
    icon: Layers,
    title: 'Multi-Modal',
    description: 'Image, audio, and video understanding and generation',
    href: '/docs/multi-modal',
  },
  {
    icon: Building2,
    title: 'Enterprise',
    description: 'SSO, RBAC, compliance, self-hosted, and SLA support',
    href: '/docs/enterprise',
  },
  {
    icon: Shield,
    title: 'Security',
    description: 'Prompt injection detection, PII redaction, rate limiting',
    href: '/docs/security',
  },
  {
    icon: Activity,
    title: 'Observability',
    description: 'Tracing, metrics, logging, and OpenTelemetry support',
    href: '/docs/observability',
  },
  {
    icon: FlaskConical,
    title: 'Testing',
    description: 'Semantic matching, statistical assertions, cost tracking',
    href: '/docs/testing',
  },
  {
    icon: RefreshCw,
    title: 'Reliability',
    description: 'Retries, circuit breakers, fallbacks, health checks',
    href: '/docs/reliability',
  },
  {
    icon: Database,
    title: 'Memory & Context',
    description: 'Conversation memory, semantic search, compression',
    href: '/docs/memory',
  },
  {
    icon: DollarSign,
    title: 'Cost Management',
    description: 'Track, optimize, and control AI spending',
    href: '/docs/cost-management',
  },
  {
    icon: Puzzle,
    title: 'Plugins',
    description: 'Slack, voice, email, and document processing',
    href: '/docs/plugins',
  },
  {
    icon: Link2,
    title: 'Integrations',
    description: 'Hugging Face, Supabase, W&B, Sentry, MCP support',
    href: '/docs/integrations',
  },
  {
    icon: Settings,
    title: 'Configuration',
    description: 'Providers, storage, security, and performance settings',
    href: '/docs/configuration',
  },
  {
    icon: GraduationCap,
    title: 'Tutorials',
    description: 'Step-by-step guides to build real-world AI apps',
    href: '/docs/tutorials',
  },
  {
    icon: HelpCircle,
    title: 'Troubleshooting',
    description: 'Common issues, FAQ, and getting help',
    href: '/docs/troubleshooting',
  },
];

const resources = [
  {
    icon: GitCompare,
    title: 'Comparisons',
    description:
      'See how CoFounder compares to LangChain, Vercel AI SDK, and more',
    href: '/compare',
  },
  {
    icon: RefreshCw,
    title: 'Migration Guide',
    description: 'Migrate from LangChain, Vercel AI SDK, or OpenAI SDK',
    href: '/docs/migration',
  },
  {
    icon: BookOpen,
    title: 'Case Studies',
    description: 'Real-world examples of teams using CoFounder in production',
    href: '/case-studies',
  },
];

export default function DocsPage() {
  const [query, setQuery] = useState('');
  const matches = sections.filter((s) =>
    (s.title + ' ' + s.description)
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  );
  return (
    <div className="py-16 md:py-24">
      <div className="container-wide">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-3xl mx-auto text-center mb-16"
        >
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Documentation</h1>
          <p className="text-lg text-foreground-secondary">
            Find a setup guide, test a policy or explore an integration.
          </p>
          <label className="block mt-6">
            <span className="sr-only">Search documentation topics</span>
            <input
              type="search"
              className="w-full rounded-xl px-5 py-4 border border-border bg-background-secondary"
              placeholder="Search topics, e.g. MCP, security or workflows"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <p aria-live="polite" className="cf-note">
            {matches.length
              ? matches.length + (matches.length === 1 ? ' topic' : ' topics')
              : 'No topics match. Try a shorter search.'}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 max-w-7xl mx-auto">
          {matches.map((section, index) => (
            <motion.div
              key={section.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(index, 3) * 0.04 }}
            >
              <Link
                href={section.href}
                className="card hover:border-foreground/20 group flex flex-col h-full"
              >
                <div className="mb-4 p-3 rounded-lg bg-background-secondary w-fit group-hover:bg-gradient-subtle transition-colors">
                  <section.icon className="h-6 w-6" />
                </div>
                <h2 className="text-xl font-semibold mb-2 group-hover:text-gradient-from transition-colors flex items-center gap-2">
                  {section.title}
                  {(section as { isNew?: boolean }).isNew && (
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-gradient-to-r from-gradient-from to-gradient-to text-white">
                      NEW
                    </span>
                  )}
                </h2>
                <p className="text-foreground-secondary text-sm mb-4 flex-grow">
                  {section.description}
                </p>
                <div className="flex items-center text-sm font-medium text-gradient-from">
                  Read more
                  <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            </motion.div>
          ))}
        </div>

        {/* Quick Install */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mt-16 max-w-2xl mx-auto"
        >
          <div className="text-center">
            <Link className="btn-primary" href="/docs/quick-start">
              Install Guard and run the examples <ArrowRight size={17} />
            </Link>
          </div>
        </motion.div>

        {/* Additional Resources */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-16 max-w-4xl mx-auto"
        >
          <h2 className="text-2xl font-bold mb-6 text-center">
            Additional Resources
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {resources.map((resource, index) => (
              <Link
                key={resource.title}
                href={resource.href}
                className="card hover:border-foreground/20 group flex items-start gap-4"
              >
                <div className="p-3 rounded-lg bg-background-secondary group-hover:bg-gradient-subtle transition-colors">
                  <resource.icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold mb-1 group-hover:text-gradient-from transition-colors">
                    {resource.title}
                  </h3>
                  <p className="text-sm text-foreground-secondary">
                    {resource.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
