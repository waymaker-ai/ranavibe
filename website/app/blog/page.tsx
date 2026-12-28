import { JournalCards } from '@/components/journal-cards';
import type { Metadata } from 'next';
import Link from 'next/link';
import posts from '@/content/engineering-journal.json';
import './blog.css';
export const metadata: Metadata = {
  title: 'Engineering Journal',
  description:
    'Practical field guides to AI ethics, tool permissions, guardrails, security and engineering with AI.',
  alternates: {
    canonical: 'https://cofounder.cx/blog',
    types: { 'application/rss+xml': 'https://cofounder.cx/blog/feed.xml' },
  },
  openGraph: {
    title: 'Engineering Journal | CoFounder',
    description: 'People, AI, and dependable software delivery.',
    url: 'https://cofounder.cx/blog',
  },
};
export default function JournalPage() {
  return (
    <section className="engineering-journal">
      <p className="cf-kicker">Engineering journal</p>
      <h1>AI in practice</h1>
      <p className="ej-deck">
        Which decisions should an agent make? Learn how to test a workflow,
        protect customer details and keep a person in charge of the decisions
        that matter.
      </p>
      <div className="cf-buttons">
        <Link href="/checklist" className="btn-primary">
          Build your test plan
        </Link>
        <a href="/blog/feed.xml" className="btn-secondary">
          Follow by RSS
        </a>
      </div>
      <JournalCards items={posts} />
    </section>
  );
}
