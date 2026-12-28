import type { Metadata } from 'next';
import Link from 'next/link';
export const metadata: Metadata = {
  title: 'Pricing for Guard and guided setup',
  description:
    'Test open-source Guard free or bring Waymaker in for a scoped guardrails pilot.',
};
export default function Pricing() {
  return (
    <section className="container-wide cf-section">
      <p className="cf-kicker">Pricing</p>
      <h1 className="cf-title">Build it yourself or bring in Waymaker</h1>
      <p className="cf-lead">
        Try a sample without signing in. Decide whether you need help after you
        see which actions deserve a second look.
      </p>
      <div className="cf-steps cf-plans">
        <div className="cf-step">
          <h2>Open-source Guard</h2>
          <b>Free</b>
          <p>
            Explore the playground, download a test plan and run the
            MIT-licensed TypeScript package locally. You cover any hosting or
            model usage in your own app.
          </p>
          <Link className="btn-primary" href="/docs/quick-start">
            Install Guard
          </Link>
          <Link href="/playground">Try the playground →</Link>
        </div>
        <div className="cf-step">
          <h2>Waymaker pilot</h2>
          <b>From $1,500</b>
          <p>
            Work with Waymaker on a specific workflow, review rules and test
            cases. Confirm the scope and price before starting. Ongoing support
            is quoted separately.
          </p>
          <a
            className="btn-primary"
            href="https://agency.waymaker.cx/ai-guardrails"
          >
            Explore the pilot
          </a>
          <Link href="/contact">Ask a question →</Link>
        </div>
      </div>
      <p className="cf-resources">
        Already using Waymaker?{' '}
        <a href="https://go.waymaker.cx/settings/guardrails">
          Review your guardrails activity ↗
        </a>
      </p>
    </section>
  );
}
