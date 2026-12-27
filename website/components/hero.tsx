import Link from 'next/link';
import { ArrowRight, ScanText, ShieldCheck } from 'lucide-react';
import { detectPII, redactText } from '@/app/playground/detection';

export function Hero() {
  const request = 'Please send a new quote to jordan@example.com by Friday.';
  const masked = redactText(request, detectPII(request));
  return (
    <section className="relative isolate overflow-hidden border-b border-border py-12 sm:py-20 lg:py-24">
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-br from-violet-50 via-background to-sky-50 dark:from-violet-950/40 dark:to-slate-950" />
      <div className="container-wide grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-violet-800 dark:text-violet-300">
            <ShieldCheck size={18} aria-hidden="true" /> Open-source AI guardrails
          </p>
          <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl text-balance">
            Check what your AI agent <span className="text-violet-700 dark:text-violet-300">sees and sends.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-foreground-secondary">
            CoFounder Guard helps you mask personal details before a prompt reaches a model, flag suspicious instructions and review the reply before it goes out.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/playground" className="btn-primary gap-2 px-5 py-3 text-base">
              Try the guardrails <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link href="/docs/quick-start" className="btn-secondary px-5 py-3 text-base">Install Guard</Link>
          </div>
          <p className="mt-4 text-sm text-foreground-secondary">Try a sample in your browser without signing in or adding an API key.</p>
        </div>
        <figure className="min-w-0 rounded-3xl border border-slate-700 bg-slate-950 p-5 text-slate-50 shadow-xl sm:p-8">
          <figcaption className="flex items-center gap-2 border-b border-slate-700 pb-5 text-sm font-medium">
            <ScanText size={19} className="text-violet-300" aria-hidden="true" /> Example · A customer asks for a quote
          </figcaption>
          <div className="mt-6 text-sm text-slate-300">Original request</div>
          <p className="mt-2 text-lg leading-relaxed [overflow-wrap:anywhere]">{request}</p>
          <div className="mt-6 text-sm font-medium text-emerald-300">After email masking</div>
          <p className="mt-2 rounded-xl border border-emerald-300/30 bg-emerald-300/10 p-4 text-lg leading-relaxed [overflow-wrap:anywhere]">
            {masked.split('[EMAIL REDACTED]').map((part, i) => <span key={i}>{i > 0 && <strong className="font-mono text-base text-emerald-300">[EMAIL REDACTED]</strong>}{part}</span>)}
          </p>
          <p className="mt-5 text-sm leading-relaxed text-slate-300">The model can help draft the quote. Your team keeps the address and decides when to send it.</p>
        </figure>
      </div>
    </section>
  );
}
