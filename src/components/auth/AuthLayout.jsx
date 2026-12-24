import React from 'react';
import { Link } from 'react-router-dom';
import { Quote, GitCommitHorizontal } from 'lucide-react';
import { Logo } from '../ui/Logo';
import { ThemeToggle } from '../ui/ThemeToggle';

export function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <header className="flex h-16 shrink-0 items-center justify-between px-5 sm:px-8">
        <Link to="/" className="focus-visible:outline-none">
          <Logo />
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8">
        <div className="grid w-full max-w-4xl items-center gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Left subtle context column */}
          <div className="hidden lg:col-span-5 lg:block">
            <p className="text-[11px] font-medium uppercase tracking-[0.09em] text-accent">
              Traceable memory
            </p>
            <h2 className="mt-3 text-2xl font-semibold leading-snug tracking-[-0.025em] text-ink">
              Decisions connected to the exact conversation that created them.
            </h2>

            <div className="mt-8 space-y-4 border-l border-line pl-5">
              <div className="relative">
                <span className="absolute -left-[25px] top-1.5 h-2 w-2 rounded-full bg-accent" />
                <p className="text-xs font-medium text-ink">Dec 08 · Architecture Review</p>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  Adopted PostgreSQL 16 for unified relational and vector search.
                </p>
              </div>
              <div className="relative">
                <span className="absolute -left-[25px] top-1.5 h-2 w-2 rounded-full bg-success" />
                <p className="text-xs font-medium text-ink">Dec 12 · Pricing Sync</p>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  Revised to free read-only viewers across paid tiers.
                </p>
              </div>
              <div className="relative rounded-lg border border-line bg-surface p-3 shadow-subtle">
                <span className="absolute -left-[25px] top-4 h-2 w-2 rounded-full border-2 border-accent bg-canvas" />
                <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                  <Quote className="h-3 w-3 text-accent" />
                  Sample transcript evidence
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-ink">
                  “DecisionTrace loses value if only managers can look up why a decision was made.”
                </p>
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] text-ink-muted">
                  <GitCommitHorizontal className="h-3 w-3" />
                  Linked to v2.0 · 00:07:22
                </p>
              </div>
            </div>
          </div>

          {/* Right auth surface */}
          <div className="mx-auto w-full max-w-md lg:col-span-7">
            <div className="rounded-xl border border-line bg-surface p-6 shadow-subtle sm:p-8">
              <div className="mb-6">
                <h1 className="text-2xl font-semibold tracking-[-0.025em] text-ink">{title}</h1>
                <p className="mt-1.5 text-sm text-ink-secondary">{subtitle}</p>
              </div>
              {children}
            </div>
            {footer && <div className="mt-5 text-center text-sm text-ink-secondary">{footer}</div>}
          </div>
        </div>
      </main>
    </div>
  );
}
