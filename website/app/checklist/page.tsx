import type { Metadata } from 'next';
import Link from 'next/link';
import { Plan } from './plan';
export const metadata: Metadata = {
  title: 'Free AI agent launch checklist',
  description:
    'Build a test plan for quote follow-up, support replies or scheduling. Download sample cases, approval rules and a review worksheet.',
};
export default function Checklist() {
  return (
    <section className="container-narrow cf-section">
      <p className="cf-kicker">Free planning tool</p>
      <h1 className="cf-title">Can this AI agent go live?</h1>
      <p className="cf-lead">
        Choose a workflow. Mark each check only after your team sees the
        expected result in a test environment. Download your plan at any point.
      </p>
      <p className="cf-resources">
        <Link href="/assessment">
          Have your own procedure? Assess the risks and simulate review rules →
        </Link>
      </p>
      <Plan />
    </section>
  );
}
