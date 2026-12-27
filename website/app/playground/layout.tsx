import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'AI Guardrails Playground | Test a Sample Prompt',
  description: 'Try fictional prompts, preview masked contact details and review suspicious instructions in your browser. No sign-in or API key required.',
  alternates: { canonical: '/playground' },
  openGraph: {
    title: 'CoFounder Guardrails Playground',
    description: 'Try a sample customer email and check what a model would see.',
    url: 'https://cofounder.cx/playground',
  },
};

export default function PlaygroundLayout({ children }: { children: React.ReactNode }) {
  return children;
}
