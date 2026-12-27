import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

const steps = [
  { title: 'Mask contact details', body: 'Choose the customer email in the playground. Check that the address and phone number disappear while the request stays readable.', link: '/playground', action: 'Try the sample' },
  { title: 'Flag an unexpected instruction', body: 'Choose Both risks. The email is hidden, but the request to share a customer list remains. Stop here and ask a person to review it.', link: '/playground', action: 'Compare the results' },
  { title: 'Check the reply too', body: 'Run a local example where the reply adds the email back. Test both directions before connecting Guard to a real workflow.', link: '/docs/quick-start', action: 'Run the local test' },
];

export function HowItWorks() {
  return (
    <section className="container-wide py-14 md:py-20">
      <h2 className="text-3xl font-bold tracking-tight md:text-4xl">Three checks to try first</h2>
      <ol className="mt-7 grid gap-5 md:grid-cols-3">
        {steps.map((item, i) => (
          <li key={item.title} className="card flex flex-col">
            <span className="font-mono text-sm font-semibold text-violet-800 dark:text-violet-300" aria-hidden="true">0{i+1}</span>
            <h3 className="mt-3 text-xl font-semibold">{item.title}</h3>
            <p className="mt-2 mb-5 leading-relaxed text-foreground-secondary">{item.body}</p>
            <Link className="mt-auto inline-flex items-center gap-2 py-2 font-medium hover:underline" href={item.link}>
              {item.action} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
