'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Moon, Sun, Menu, X, ArrowUpRight } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useRef, useState } from 'react';

const links = [
  ['/governance', 'Workspace'],
  ['/playground', 'Playground'],
  ['/assessment', 'Risk assessment'],
  ['/docs', 'Docs'],
  ['/training', 'Training'],
  ['/blog', 'Journal'],
  ['/pricing', 'Pricing'],
];
const more = [
  ['/checklist', 'Launch checklist'],
  ['/about', 'About'],
  ['/compare', 'Compare'],
  ['/case-studies', 'Case studies'],
  ['/contact', 'Contact'],
];

export function Navigation() {
  const pathname = usePathname();
  const menu = useRef<HTMLButtonElement>(null);
  const { resolvedTheme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  function items(list: string[][]) {
    return list.map(([href, label]) => (
      <Link
        key={href}
        href={href}
        className={
          pathname === href || pathname.startsWith(href + '/') ? 'active' : ''
        }
        aria-current={pathname === href ? 'page' : undefined}
        onClick={() => setOpen(false)}
      >
        {label}
      </Link>
    ));
  }
  return (
    <nav
      aria-label="Primary"
      className="cf-nav"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          setOpen(false);
          menu.current?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <div className="cf-wrap cf-bar">
        <Link href="/" className="cf-brand" onClick={() => setOpen(false)}>
          <span aria-hidden="true" />
          CoFounder
        </Link>
        <div className="cf-links">{items(links)}</div>
        <div className="cf-actions">
          <button
            aria-label="Toggle theme"
            className="cf-icon"
            onClick={() =>
              setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')
            }
          >
            <Sun size={19} className="hidden dark:block" />
            <Moon size={19} className="dark:hidden" />
          </button>
          <Link
            href="/docs/quick-start"
            className="btn-primary cf-install"
            onClick={() => setOpen(false)}
          >
            Get started <ArrowUpRight size={16} />
          </Link>
          <button
            ref={menu}
            aria-controls="cf-menu"
            aria-expanded={open}
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="cf-icon cf-menu-btn"
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      <div id="cf-menu" className="cf-menu" hidden={!open}>
        {items([...links, ...more, ['/docs/quick-start', 'Get started']])}
      </div>
    </nav>
  );
}
