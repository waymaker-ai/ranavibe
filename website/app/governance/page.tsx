import type { Metadata } from 'next';
import '../assessment/assessment.css';
import './governance.css';
import { Desk } from './desk';
export const metadata: Metadata = {
  title: 'Automation planner and AI governance workspace',
  description:
    'Find tasks to automate, compare monthly value and risk, set proposed agent permissions and rehearse a backup plan. Prepare a client assessment.',
  alternates: { canonical: '/governance' },
  openGraph: {
    title: 'What should you automate first?',
    description:
      'Pick a workflow. Check the risk. Test what happens when the usual person or system is unavailable.',
    url: 'https://cofounder.cx/governance',
  },
};
export default function GovernancePage() {
  return (
    <div className="cf-wrap gro gov">
      <Desk />
    </div>
  );
}
