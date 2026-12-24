import React from 'react';
import { motion } from 'framer-motion';
import {
  FileText,
  BookOpen,
  MessageSquareQuote,
  CheckSquare,
  GitCommitHorizontal,
  Quote,
  Check,
  Clock,
} from 'lucide-react';
import { SourceBadge, StatusBadge } from '../ui/StatusBadge';

const reveal = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.25 },
  transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
};

function FeatureRow({ eyebrow, title, description, points, preview, reverse = false, icon: Icon }) {
  return (
    <motion.div
      {...reveal}
      className={`grid items-center gap-10 lg:grid-cols-12 lg:gap-14 ${
        reverse ? 'lg:[&>*:first-child]:order-2' : ''
      }`}
    >
      <div className="lg:col-span-5">
        <div className="inline-flex items-center gap-2 text-xs font-medium text-accent">
          <Icon className="h-4 w-4" strokeWidth={1.75} />
          <span>{eyebrow}</span>
        </div>
        <h3 className="mt-3 text-2xl font-semibold tracking-[-0.025em] text-ink sm:text-[28px]">
          {title}
        </h3>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-secondary">{description}</p>
        <ul className="mt-5 space-y-2">
          {points.map((pt) => (
            <li key={pt} className="flex items-start gap-2.5 text-sm text-ink-secondary">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" strokeWidth={2} />
              <span>{pt}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="lg:col-span-7">{preview}</div>
    </motion.div>
  );
}

export function FeatureShowcase() {
  return (
    <div className="space-y-20 sm:space-y-24">
      <FeatureRow
        icon={FileText}
        eyebrow="Meeting Manager"
        title="Capture transcripts. Review before saving."
        description="Paste notes or upload a TXT transcript. DecisionTrace drafts candidate decisions, reasoning, and owners—while keeping your team in control before anything becomes official."
        points={[
          'Upload plain-text transcripts or paste directly',
          'Edit every extracted decision, quote, and owner before publishing',
        ]}
        preview={
          <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-subtle">
            <div className="flex items-center justify-between border-b border-line bg-surface-subtle/60 px-4 py-2.5 text-xs">
              <span className="font-medium text-ink">Draft extraction review</span>
              <span className="text-ink-muted">2 decisions · 2 actions</span>
            </div>
            <div className="divide-y divide-line">
              <div className="flex items-start justify-between gap-4 p-4">
                <div>
                  <p className="text-sm font-medium text-ink">
                    Include free read-only viewers on paid plans
                  </p>
                  <p className="mt-1 text-xs text-ink-secondary">
                    Source: Q1 Packaging & Team Pricing Sync · 00:11:48
                  </p>
                </div>
                <span className="rounded border border-accent/25 bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent">
                  Editable draft
                </span>
              </div>
              <div className="flex items-start justify-between gap-4 p-4">
                <div>
                  <p className="text-sm font-medium text-ink">
                    Cap Starter workspace at 15 meetings / month
                  </p>
                  <p className="mt-1 text-xs text-ink-secondary">
                    Assigned to Elena Brooks · Editable before publish
                  </p>
                </div>
                <StatusBadge status="Proposed" />
              </div>
            </div>
          </div>
        }
      />

      <FeatureRow
        reverse
        icon={BookOpen}
        eyebrow="Decision Library"
        title="A quiet, permanent record of every choice."
        description="Browse past decisions as a clean, searchable list instead of digging through endless chat threads or stale slide decks."
        points={[
          'Filter by approval status, meeting, and date',
          'Inspect reasoning, alternatives considered, and version history',
        ]}
        preview={
          <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-subtle">
            <div className="divide-y divide-line">
              {[
                {
                  title: 'Adopt PostgreSQL 16 as primary database',
                  meta: 'Backend Architecture Review · Dec 8',
                  status: 'Approved',
                },
                {
                  title: 'Include free read-only viewers on paid plans',
                  meta: 'Q1 Packaging Sync · Dec 12',
                  status: 'Revised',
                },
                {
                  title: 'Require human review before saving AI drafts',
                  meta: 'Design Critique · Dec 17',
                  status: 'Approved',
                },
                {
                  title: 'Flat $18/user per-seat pricing',
                  meta: 'Pre-pilot draft · Nov 28',
                  status: 'Superseded',
                },
              ].map((row) => (
                <div
                  key={row.title}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{row.title}</p>
                    <p className="text-xs text-ink-muted">{row.meta}</p>
                  </div>
                  <StatusBadge status={row.status} />
                </div>
              ))}
            </div>
          </div>
        }
      />

      <FeatureRow
        icon={MessageSquareQuote}
        eyebrow="Why We Decided"
        title="Ask a question. See the exact evidence."
        description="Query your team's memory in plain language and get answers that clearly separate verbatim quotes, AI inferences, and missing context."
        points={[
          'Visual distinction between explicit quotes and inferred summaries',
          'Honest response when reasoning was never recorded',
        ]}
        preview={
          <div className="rounded-xl border border-line bg-surface p-5 shadow-subtle">
            <div className="rounded-lg border border-line bg-surface-subtle/60 px-3.5 py-2.5 text-sm text-ink">
              Why did we choose PostgreSQL?
            </div>
            <div className="mt-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-ink-secondary">Grounded answer</span>
                <SourceBadge type="explicit" />
              </div>
              <p className="text-sm leading-relaxed text-ink">
                Selected for consistent relational joins across decision versions, JSONB flexibility, built-in search with pgvector, and ~30% lower infrastructure cost.
              </p>
              <div className="rounded-lg border border-line bg-surface-subtle/70 p-3">
                <div className="flex items-center justify-between text-[11px] text-ink-muted">
                  <span className="inline-flex items-center gap-1 font-medium text-ink-secondary">
                    <Quote className="h-3 w-3 text-accent" />
                    David Chen
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock className="h-3 w-3" />
                    00:21:18
                  </span>
                </div>
                <p className="mt-1.5 border-l-2 border-accent/60 pl-2.5 text-xs leading-relaxed text-ink">
                  “It also cuts our projected monthly infra cost by roughly 30% because we avoid running two managed clusters.”
                </p>
              </div>
            </div>
          </div>
        }
      />

      <FeatureRow
        reverse
        icon={CheckSquare}
        eyebrow="Action Tracker"
        title="Clear ownership linked to context."
        description="Every follow-up stays attached to the decision and meeting that created it, so no one loses track of what needs to ship or why."
        points={[
          'Update task status and owners in one click',
          'Jump straight from any action back to the originating decision',
        ]}
        preview={
          <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-subtle">
            <div className="grid grid-cols-12 border-b border-line bg-surface-subtle/60 px-4 py-2 text-[11px] font-medium uppercase tracking-[0.04em] text-ink-muted">
              <span className="col-span-6">Task</span>
              <span className="col-span-3">Owner</span>
              <span className="col-span-3 text-right">Status</span>
            </div>
            <div className="divide-y divide-line text-sm">
              {[
                {
                  task: 'Draft PostgreSQL migration checklist',
                  owner: 'Maya Patel',
                  status: 'Completed',
                },
                {
                  task: 'Provision staging PostgreSQL instance',
                  owner: 'David Chen',
                  status: 'In progress',
                },
                {
                  task: 'Finalize citation badge copy',
                  owner: 'Maya Patel',
                  status: 'To do',
                },
              ].map((item) => (
                <div key={item.task} className="grid grid-cols-12 items-center gap-2 px-4 py-3">
                  <span className="col-span-6 truncate font-medium text-ink">{item.task}</span>
                  <span className="col-span-3 truncate text-xs text-ink-secondary">{item.owner}</span>
                  <span className="col-span-3 flex justify-end">
                    <StatusBadge status={item.status} />
                  </span>
                </div>
              ))}
            </div>
          </div>
        }
      />

      <FeatureRow
        icon={GitCommitHorizontal}
        eyebrow="Decision Timeline"
        title="See how thinking evolved over time."
        description="Track when decisions were proposed, approved, revised, or superseded across your team's history."
        points={[
          'Chronological log with dates and decision owners',
          'Spot superseded proposals before acting on outdated context',
        ]}
        preview={
          <div className="rounded-xl border border-line bg-surface p-5 shadow-subtle">
            <div className="relative space-y-5 pl-6">
              <div className="absolute bottom-2 left-[7px] top-2 w-px bg-line" />
              {[
                {
                  date: 'Dec 17',
                  title: 'Approved: Mandatory review for AI drafts',
                  dot: 'bg-success',
                },
                {
                  date: 'Dec 12',
                  title: 'Revised: Free read-only viewers on paid plans',
                  dot: 'bg-accent',
                },
                {
                  date: 'Dec 8',
                  title: 'Approved: Adopt PostgreSQL 16 as primary DB',
                  dot: 'bg-success',
                },
                {
                  date: 'Nov 28',
                  title: 'Superseded: Flat $18/user per-seat pricing',
                  dot: 'bg-ink-muted',
                },
              ].map((ev) => (
                <div key={ev.title} className="relative flex items-start justify-between gap-4">
                  <span
                    className={`absolute -left-6 top-1.5 h-3.5 w-3.5 rounded-full border-2 border-surface ${ev.dot}`}
                  />
                  <span className="text-sm font-medium text-ink">{ev.title}</span>
                  <span className="shrink-0 text-xs tabular-nums text-ink-muted">{ev.date}</span>
                </div>
              ))}
            </div>
          </div>
        }
      />
    </div>
  );
}
