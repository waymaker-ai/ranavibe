import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

const columns = {
  Explore: [
    ['Automation workspace', '/governance'],
    ['Risk assessment', '/assessment'],
    ['Playground', '/playground'],
    ['Launch checklist', '/checklist'],
    ['Compare', '/compare'],
    ['Case studies', '/case-studies'],
    ['Pricing', '/pricing'],
  ],
  Developers: [
    ['Quick start', '/docs/quick-start'],
    ['Local MCP', '/docs/mcp'],
    ['CLI', '/docs/cli'],
    ['API reference', '/docs/api'],
    ['Packages', '/docs/packages'],
  ],
  Resources: [
    ['Engineering journal', '/blog'],
    ['Training', '/training'],
    ['GitHub', 'https://github.com/waymaker-ai/ranavibe'],
    ['npm', 'https://www.npmjs.com/org/waymakerai'],
    ['LinkedIn', 'https://linkedin.com/company/waymaker-ai'],
  ],
  Company: [
    ['About', '/about'],
    ['Waymaker', 'https://waymaker.cx'],
    ['Careers on SouthFLAI', 'https://southflai.com/jobs'],
    ['Contact', '/contact'],
    ['Privacy', '/privacy'],
  ],
};
export function Footer() {
  return (
    <footer className="cf-footer">
      <div className="cf-wrap">
        <div className="cf-footlinks">
          <div>
            <Link href="/" className="cf-brand">
              <span aria-hidden="true" />
              CoFounder
            </Link>
            <p>Open-source AI guardrails by Waymaker.</p>
            <a href="https://x.com/ashleykaysai">
              Follow @ashleykaysai on X <ArrowUpRight size={14} />
            </a>
          </div>
          {Object.entries(columns).map(([column, links]) => (
            <div key={column}>
              <h2>{column}</h2>
              {links.map(([label, href]) => (
                <Link key={href} href={href}>
                  {label}
                  {href.startsWith('https') && (
                    <ArrowUpRight aria-hidden="true" size={13} />
                  )}
                </Link>
              ))}
            </div>
          ))}
        </div>
        <div className="cf-footline">
          <span>© {new Date().getFullYear()} Waymaker AI · MIT License</span>
          <a
            href="https://x.com/ashleykaysai"
            className="cf-icon"
            aria-label="Follow @ashleykaysai on X"
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M18.9 2H22l-7.2 8.2L23.3 22h-6.6l-5.2-7.1L5.3 22H2.2l7.9-9L2 2h6.8l4.7 6.3zM17.8 20h1.8L7.8 3.9H5.9z" />
            </svg>
          </a>
        </div>
      </div>
    </footer>
  );
}
