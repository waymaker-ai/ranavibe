import type { Metadata } from 'next';
import Link from 'next/link';
import { Workspace } from './workspace';
import './assessment.css';

export const metadata: Metadata = {
  title: 'Free AI risk assessment and SOP builder',
  description:
    'Choose an automation, map the handoff, score four risks and test who should approve an AI action. Print a report for your team or client.',
  alternates: { canonical: '/assessment' },
  openGraph: {
    title: 'Can your team hand this task to AI?',
    description:
      'Test one workflow with fictional data and take away an action plan.',
    url: 'https://cofounder.cx/assessment',
  },
};
export default function Assessment() {
  return (
    <div className="cf-wrap gro">
      <header className="gro-head">
        <p className="cf-kicker">Free AI risk assessment</p>
        <h1 className="cf-title">What can you safely hand to AI?</h1>
        <p className="cf-lead">
          Start with one task. Decide what needs a person, rehearse a failure
          and take away a plan for your team or client.
        </p>
        <Link href="/governance" className="bare">
          Compare workflows in the automation workspace →
        </Link>
      </header>
      <Workspace />
    </div>
  );
}
