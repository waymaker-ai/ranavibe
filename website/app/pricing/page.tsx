'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { Check, Sparkles, Building, Rocket } from 'lucide-react';

const tiers = [
  {
    name: 'Open Source',
    price: 'Free',
    description: 'Bring your own API keys - No credit card required',
    icon: Sparkles,
    features: [
      'All CoFounder packages (@waymakerai/aicofounder-helpers, @waymakerai/aicofounder-prompts, @waymakerai/aicofounder-rag)',
      '25+ CLI commands',
      '9 LLM provider integrations',
      'Security & design guardrails',
      'Prompt management & versioning',
      'Use your own API keys',
      'TypeScript support',
      'Community support on GitHub',
    ],
    cta: 'Get Started',
    ctaLink: '/docs/quick-start',
    highlighted: false,
  },
  {
    name: 'Waymaker Pro',
    price: '$29',
    period: '/month',
    description: 'We provide the API tokens - You focus on building',
    icon: Rocket,
    features: [
      'Everything in Open Source',
      'API tokens included ($50/month value)',
      'No need to manage API keys',
      'Priority support via email',
      'Advanced analytics dashboard',
      'Private Discord channel',
      'Monthly office hours',
      'Waymaker.cx integration',
    ],
    cta: 'Start Free Trial',
    ctaLink: 'https://waymaker.cx/pricing',
    highlighted: true,
    badge: 'Best Value',
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    description: 'For organizations with custom requirements',
    icon: Building,
    features: [
      'Everything in Pro',
      'Dedicated support engineer',
      'Custom integrations',
      'On-premise deployment option',
      'SLA guarantees',
      'Security audit & compliance',
      'Training & workshops',
      'Custom feature development',
    ],
    cta: 'Contact Sales',
    ctaLink: 'mailto:sales@waymaker.cx',
    highlighted: false,
  },
];

const faqs = [
  {
    q: 'Is CoFounder really free?',
    a: 'Yes! All CoFounder packages are open source under the MIT license. Free tier requires you to bring your own API keys. Waymaker Pro ($29/mo) includes API tokens so you don&apos;t need to manage keys.',
  },
  {
    q: 'What does "bring your own API keys" mean?',
    a: 'In the free tier, you provide your own OpenAI, Anthropic, Google, or other provider API keys. You pay those providers directly. Waymaker Pro includes $50/month in API tokens, so we handle the keys and billing.',
  },
  {
    q: 'Can I use CoFounder with Google Antigravity, Cursor, or Windsurf?',
    a: 'Yes! CoFounder is a complementary framework that works WITH all your favorite tools. Use it in any IDE or AI coding assistant to add security guardrails, design enforcement, and prompt management.',
  },
  {
    q: 'What&apos;s included in the Waymaker.cx integration?',
    a: 'Waymaker Pro ($29/mo) includes CoFounder framework access, API tokens ($50 value), priority support, analytics dashboard, and integration with the full Waymaker platform for project management and collaboration.',
  },
];

export default function PricingPage() {
  return (
    <div className="py-16 md:py-24">
      <div className="container-wide">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-3xl mx-auto text-center mb-16"
        >
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Simple, Transparent Pricing
          </h1>
          <p className="text-lg text-foreground-secondary">
            Start free, scale as you grow. No hidden fees.
          </p>
        </motion.div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto mb-20">
          {tiers.map((tier, index) => (
            <motion.div
              key={tier.name}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`card relative flex flex-col ${
                tier.highlighted
                  ? 'border-gradient-from ring-2 ring-gradient-from/20'
                  : ''
              }`}
            >
              {tier.badge && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="px-3 py-1 text-xs font-medium rounded-full bg-gradient-to-r from-gradient-from to-gradient-to text-white">
                    {tier.badge}
                  </span>
                </div>
              )}

              <div className="mb-6">
                <div className="p-3 rounded-lg bg-gradient-subtle w-fit mb-4">
                  <tier.icon className="h-6 w-6" />
                </div>
                <h2 className="text-2xl font-bold mb-2">{tier.name}</h2>
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-4xl font-bold">{tier.price}</span>
                  {tier.period && (
                    <span className="text-foreground-secondary">
                      {tier.period}
                    </span>
                  )}
                </div>
                <p className="text-foreground-secondary text-sm">
                  {tier.description}
                </p>
              </div>

              <ul className="space-y-3 mb-8 flex-grow">
                {tier.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm">
                    <Check className="h-5 w-5 text-green-500 flex-shrink-0" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <Link
                href={tier.ctaLink}
                className={`w-full py-3 text-center rounded-lg font-medium transition-colors ${
                  tier.highlighted ? 'btn-primary' : 'btn-secondary'
                }`}
              >
                {tier.cta}
              </Link>
            </motion.div>
          ))}
        </div>

        {/* Cost Savings Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="max-w-4xl mx-auto mb-20"
        >
          <div className="card bg-gradient-subtle">
            <h2 className="text-2xl font-bold mb-4 text-center">
              Save Up to 70% on LLM Costs
            </h2>
            <p className="text-foreground-secondary text-center mb-8">
              CoFounder&apos;s built-in optimizations automatically reduce your
              AI infrastructure costs
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {[
                {
                  label: 'Intelligent Caching',
                  value: '40%',
                  desc: 'reduction',
                },
                { label: 'Model Routing', value: '20%', desc: 'savings' },
                {
                  label: 'Prompt Optimization',
                  value: '15%',
                  desc: 'efficiency',
                },
                { label: 'Batch Processing', value: '10%', desc: 'cost cut' },
              ].map((stat) => (
                <div key={stat.label} className="text-center">
                  <div className="text-3xl font-bold gradient-text">
                    {stat.value}
                  </div>
                  <div className="text-sm text-foreground-secondary">
                    {stat.desc}
                  </div>
                  <div className="text-xs text-foreground-secondary mt-1">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        <section className="card mx-auto my-14 max-w-3xl space-y-4">
          <h2 className="text-2xl font-semibold">
            Need guardrails for a customer workflow?
          </h2>
          <p>
            Waymaker Agency can set up and test one workflow with your team.
            Pilots start at $1,500. Ongoing review is quoted separately.
          </p>
          <a
            href="https://agency.waymaker.cx/ai-guardrails"
            className="btn-secondary px-5 py-3"
          >
            Explore managed guardrails
          </a>
        </section>
        {/* FAQs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="max-w-3xl mx-auto"
        >
          <h2 className="text-2xl font-bold mb-8 text-center">
            Frequently Asked Questions
          </h2>
          <div className="space-y-4">
            {faqs.map((faq) => (
              <div key={faq.q} className="card">
                <h3 className="font-semibold mb-2">{faq.q}</h3>
                <p className="text-foreground-secondary text-sm">{faq.a}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mt-16 text-center"
        >
          <h2 className="text-2xl font-bold mb-4">Ready to Get Started?</h2>
          <p className="text-foreground-secondary mb-6">
            Join thousands of developers building AI applications with CoFounder
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/docs/quick-start" className="btn-primary px-6 py-3">
              Start Building Free
            </Link>
            <Link
              href="mailto:sales@waymaker.cx"
              className="btn-secondary px-6 py-3"
            >
              Contact Sales
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
