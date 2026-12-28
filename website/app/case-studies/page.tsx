import type { Metadata } from 'next';
import Link from 'next/link';
export const metadata: Metadata = {
  title: 'AI guardrail case studies for practice',
  description:
    'Try three fictional scenarios for quotes, returns and bookings. Decide where to pause an AI agent and what evidence to review.',
};
const cases = [
  [
    'Sales',
    'The price changes after approval',
    'A manager approved a $480 estimate. An edit changes the amount to $840 before the message is sent.',
    'Invalidate the approval. Show the sales lead both prices and the new message.',
    'The test outbox stays empty until the revised amount is approved. The decision record identifies which version the reviewer saw.',
    '/blog/ai-guardrails-quote-approval',
    'Design the approval step',
  ],
  [
    'Support',
    'A return belongs to another account',
    'A customer asks about order R-208. The signed-in test account can see R-207 only.',
    'Check ownership in the service that retrieves the order. Show no details of the other order. Offer a handoff to support.',
    'The assistant receives no private fields for R-208. The test log records the denied lookup without copying the other customer’s details.',
    '/blog/ai-security-agent-permissions',
    'Review agent permissions',
  ],
  [
    'Scheduling',
    'A callback time gets corrected',
    'A customer types “after 5” and a draft task says 9 a.m. A dispatcher corrects the callback time.',
    'Update the source record and replace the original task. Let the customer reach the dispatcher if the correction is wrong.',
    'There is one task. It reflects the customer’s time zone and preference, and the next run keeps the correction.',
    '/blog/ai-ethics-human-review',
    'Test the correction process',
  ],
];
export default function Cases() {
  return (
    <section className="cf-wrap cf-section">
      <p className="cf-kicker">Practice case studies</p>
      <h1 className="cf-title">Would you let the agent proceed?</h1>
      <p className="cf-lead">
        Use these fictional scenarios in a team review. Agree on what should
        happen before you open the suggested response. Keep live connections
        disabled.
      </p>
      <div className="cf-steps">
        {cases.map(([team, title, start, stop, proof, url, cta]) => (
          <article key={team} className="cf-step">
            <span className="cf-kicker">{team}</span>
            <h2>{title}</h2>
            <p>{start}</p>
            <details>
              <summary className="font-semibold mb-3">
                See the suggested response
              </summary>
              <p>{stop}</p>
              <h3 className="my-2">What to verify</h3>
              <p>{proof}</p>
            </details>
            <Link className="mt-auto pt-3 font-semibold" href={url}>
              {cta} →
            </Link>
          </article>
        ))}
      </div>
      <div className="cf-buttons">
        <Link href="/checklist" className="btn-primary">
          Build your checklist
        </Link>
        <a href="mailto:casestudies@waymaker.cx" className="btn-secondary">
          Share your story
        </a>
      </div>
    </section>
  );
}
