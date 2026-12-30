import { Hero } from '@/components/hero';
import Link from 'next/link';
import { ArrowRight, Fingerprint, Route, Terminal } from 'lucide-react';
import posts from '@/content/engineering-journal.json';
import { JournalCards } from '@/components/journal-cards';
import './blog/blog.css';

const steps = [
  {
    icon: Fingerprint,
    title: 'Mask personal details',
    body: 'Try a fictional inquiry and compare the original with the text a model would receive.',
    href: '/playground',
    action: 'Test a prompt',
  },
  {
    icon: Route,
    title: 'Assess a workflow',
    body: 'Start from a procedure or choose among 63 automation ideas. Score four risks, rehearse decisions and print a client report.',
    href: '/assessment',
    action: 'Start the assessment',
  },
  {
    icon: Terminal,
    title: 'Test in your app',
    body: 'Install the Guard preview locally. Run the examples for inputs, replies, attachments and tool calls.',
    href: '/docs/quick-start',
    action: 'Open the quick start',
  },
];
export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'Organization',
                '@id': 'https://cofounder.cx/#organization',
                name: 'Waymaker AI',
                url: 'https://cofounder.cx/',
              },
              {
                '@type': 'WebSite',
                '@id': 'https://cofounder.cx/#website',
                name: 'CoFounder',
                url: 'https://cofounder.cx/',
                publisher: { '@id': 'https://cofounder.cx/#organization' },
              },
              {
                '@type': 'WebPage',
                '@id': 'https://cofounder.cx/#webpage',
                url: 'https://cofounder.cx/',
                name: 'CoFounder - Open-Source Guardrails for AI Agents',
                isPartOf: { '@id': 'https://cofounder.cx/#website' },
                description:
                  'Free, open-source guardrails for AI agents and AI-assisted development.',
                inLanguage: 'en',
              },
            ],
          }).replace(/</g, '\\u003c'),
        }}
      />

      <Hero />
      <section id="features" className="cf-wrap cf-section">
        <p className="cf-kicker">Start with one workflow</p>
        <h2 className="cf-title">Three checks before you go live</h2>
        <div className="cf-steps">
          {steps.map(({ icon: Icon, title, body, href, action }) => (
            <Link key={href} className="cf-step" href={href}>
              <Icon size={26} />
              <h3>{title}</h3>
              <p>{body}</p>
              <strong>
                {action} <ArrowRight size={15} />
              </strong>
            </Link>
          ))}
        </div>
        <div className="cf-resources">
          <Link href="/governance">Explore 78 automation ideas ↗</Link>
          <Link href="/checklist">Launch checklist ↗</Link>
          <Link href="/docs/mcp">Run the local MCP server ↗</Link>
          <Link href="/docs/packages">Browse packages ↗</Link>
          <a href="https://github.com/waymaker-ai/ranavibe">
            View source on GitHub ↗
          </a>
        </div>
      </section>
      <section className="cf-band">
        <div className="cf-wrap cf-section">
          <p className="cf-kicker">Engineering journal</p>
          <div className="cf-row">
            <h2 className="cf-title">Field guides for AI teams</h2>
            <Link href="/blog">
              All articles <ArrowRight size={17} />
            </Link>
          </div>
          <JournalCards items={posts.slice(0, 4)} compact />
        </div>
      </section>
      <section className="cf-wrap cf-section cf-split">
        <div>
          <p className="cf-kicker">CoFounder + Waymaker</p>
          <h2 className="cf-title">See what your agents flagged</h2>
          <p className="cf-lead">
            Sign in to Waymaker to review guardrail activity for Cameron and
            your other agents. For help setting up your first workflow, explore
            a guided pilot.
          </p>
        </div>
        <div className="cf-buttons">
          <a
            href="https://go.waymaker.cx/settings/guardrails"
            className="btn-primary"
          >
            My Guardrails activity <ArrowRight size={17} />
          </a>
          <a
            href="https://agency.waymaker.cx/ai-guardrails"
            className="btn-secondary"
          >
            Explore a pilot
          </a>
        </div>
      </section>
    </>
  );
}
