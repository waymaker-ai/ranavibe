'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Moon, Sun, Menu, X } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useState, useEffect, useRef } from 'react';

const links = [
  { href: '/docs', label: 'Docs' },
  { href: '/playground', label: 'Playground' },
  { href: '/compare', label: 'Compare' },
  { href: '/case-studies', label: 'Case Studies' },
  { href: '/training', label: 'Training' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/about', label: 'About' },
];

export function Navigation() {
  const pathname = usePathname();
  const menu = useRef<HTMLButtonElement>(null);
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <nav aria-label="Primary" onKeyDown={(e) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
        menu.current?.focus();
      }
    }} className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container-wide">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2 group">
            <motion.div
              className="text-xl font-bold text-violet-800 dark:text-violet-300"
              whileHover={{ scale: 1.05 }}
              transition={{ duration: 0.2 }}
            >
              CoFounder
            </motion.div>
            <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-gradient-to-r from-gradient-from to-gradient-to text-white">
              BETA
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden xl:flex xl:items-center xl:space-x-1">
            {links.map((link) => {
              const isActive = pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href} aria-current={pathname === link.href ? 'page' : undefined}
                  className={`relative px-4 py-2 text-sm font-medium transition-colors hover:text-foreground ${
                    isActive ? 'text-foreground' : 'text-foreground-secondary'
                  }`}
                >
                  {link.label}
                  {isActive && (
                    <motion.div
                      layoutId="navbar-indicator"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-foreground"
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    />
                  )}
                </Link>
              );
            })}
          </div>

          {/* Right side actions */}
          <div className="flex items-center space-x-4">
            {/* Theme toggle */}
            {mounted && (
              <button
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="p-2 rounded-md hover:bg-background-secondary transition-colors focus-ring"
                aria-label="Toggle theme"
              >
                {theme === 'dark' ? (
                  <Sun className="h-5 w-5" />
                ) : (
                  <Moon className="h-5 w-5" />
                )}
              </button>
            )}

            {/* GitHub link */}
            <Link
              href="https://github.com/waymaker-ai/ranavibe"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden xl:inline-flex btn-secondary px-4 py-2"
            >
              GitHub
            </Link>

            {/* Get Started */}
            <Link href="/docs/quick-start" className="hidden xl:inline-flex btn-primary px-4 py-2">
              Get Started
            </Link>

            {/* Mobile menu button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="xl:hidden p-2 rounded-md hover:bg-background-secondary transition-colors"
              ref={menu}
              aria-expanded={mobileMenuOpen}
              aria-controls={mobileMenuOpen ? 'site-menu' : undefined}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            id="site-menu" className="xl:hidden max-h-[calc(100dvh-4rem)] overflow-y-auto py-4 border-t border-border"
          >
            <div className="flex flex-col space-y-3">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href} aria-current={pathname === link.href ? 'page' : undefined}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                    pathname.startsWith(link.href)
                      ? 'bg-background-secondary text-foreground'
                      : 'text-foreground-secondary hover:bg-background-secondary'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
              <div className="flex flex-col space-y-2 px-4 pt-2">
                <Link
                  href="https://github.com/waymaker-ai/ranavibe"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary px-4 py-2 text-center"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  GitHub
                </Link>
                <Link
                  href="/docs/quick-start"
                  className="btn-primary px-4 py-2 text-center"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Get Started
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </nav>
  );
}
