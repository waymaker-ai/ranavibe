'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

export function CTASection() {
  return (
    <section className="py-20 md:py-32 border-t border-border">
      <div className="container-wide">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="relative overflow-hidden rounded-2xl border border-border px-5 py-10 md:p-16 text-center"
        >
          {/* Background gradient */}
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-gradient-from to-gradient-to opacity-5" />

          <h2 className="text-3xl md:text-5xl font-bold mb-6 text-balance">
            Ready to test your own workflow?
          </h2>
          <p className="text-lg text-foreground-secondary mb-8 max-w-2xl mx-auto text-balance">
            Test a reply, a text file and a proposed tool call with the free
            local examples. Waymaker users can also sign in to review activity
            for Cameron and other agents.
          </p>
          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-4 justify-center">
            <Link
              href="/docs/quick-start"
              className="btn-primary px-6 py-3 text-base group"
            >
              Test Guard locally
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="https://go.waymaker.cx/settings/guardrails"
              className="btn-secondary px-6 py-3 text-base"
            >
              My Guardrails activity
            </Link>
            <Link
              href="https://agency.waymaker.cx/ai-guardrails"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary px-6 py-3 text-base"
            >
              Get help with setup
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
