'use client';
import Link from 'next/link';
import { ArrowRight, Check, Pause, Ban, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { toolExamples } from '@/app/playground/tool-examples.mjs';

const outcomes = {
  allow: { name: 'Allowed', Icon: Check },
  review: { name: 'Review required', Icon: Pause },
  block: { name: 'Blocked', Icon: Ban },
};
export function Hero() {
  const [index, pick] = useState(1);
  const sample = toolExamples[index];
  const { name, Icon } =
    outcomes[sample.result.decision as keyof typeof outcomes];
  return (
    <section className="cf-hero">
      <div className="cf-wrap cf-split">
        <div>
          <div className="cf-kicker">
            <ShieldCheck size={17} /> Open-source AI guardrails
          </div>
          <h1>
            What should your AI agent be <em>allowed to do?</em>
          </h1>
          <p className="cf-lead">
            Let it look up a quote. Ask before it sends one. Block actions you
            never approved. CoFounder helps you test those rules before a
            customer gets involved.
          </p>
          <div className="cf-buttons">
            <Link href="/playground" className="btn-primary">
              Try the playground <ArrowRight size={18} />
            </Link>
            <Link href="/checklist" className="btn-secondary">
              Build a launch checklist
            </Link>
          </div>
          <p className="cf-note">Free to try · No account or API key needed</p>
        </div>
        <div className="cf-demo">
          <div className="cf-cap">
            <span>
              <i /> Policy preview
            </span>
            <span>Quote Q-108</span>
          </div>
          <h2>Try an agent action</h2>
          <div
            role="group"
            aria-label="Choose a sample action"
            className="cf-choices"
          >
            {toolExamples.map((ex, i) => (
              <button
                key={ex.label}
                type="button"
                aria-pressed={i === index}
                onClick={() => pick(i)}
              >
                {ex.label}
              </button>
            ))}
          </div>
          <div
            className="cf-verdict"
            aria-live="polite"
            aria-atomic="true"
            data-status={sample.result.decision}
          >
            <code>
              {sample.call.name}({JSON.stringify(sample.call.arguments)})
            </code>
            <strong>
              <Icon aria-hidden="true" size={19} />
              {name}
            </strong>
            <p>{sample.detail}</p>
          </div>
          <div className="cf-cap cf-caption">
            Example policy · No tool runs or messages sent
          </div>
        </div>
      </div>
    </section>
  );
}
