import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusCircle,
  CheckCircle2,
  RefreshCw,
  Archive,
  GitCommitHorizontal,
  ArrowUpRight,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { EmptyState } from '../components/ui/EmptyState';
import { formatDate } from '../utils/formatters';

const TYPE_CONFIG = {
  created: {
    label: 'Created',
    icon: PlusCircle,
    dotClass: 'bg-surface border-accent text-accent',
  },
  approved: {
    label: 'Approved',
    icon: CheckCircle2,
    dotClass: 'bg-success-soft border-success text-success',
  },
  revised: {
    label: 'Revised',
    icon: RefreshCw,
    dotClass: 'bg-accent-soft border-accent text-accent',
  },
  superseded: {
    label: 'Superseded',
    icon: Archive,
    dotClass: 'bg-surface-subtle border-line-strong text-ink-muted',
  },
};

export function TimelinePage() {
  const { timeline } = useWorkspace();
  const [filterType, setFilterType] = useState('all');

  const events = useMemo(() => {
    return timeline
      .filter((e) => filterType === 'all' || e.type === filterType)
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [timeline, filterType]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-[-0.025em] text-ink">Decision Timeline</h2>
        <p className="mt-1 text-sm text-ink-secondary">
          A chronological record of how decisions were created, approved, revised, and superseded.
        </p>
      </div>

      {/* Filter pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {['all', 'created', 'approved', 'revised', 'superseded'].map((t) => {
          const active = filterType === t;
          return (
            <button
              key={t}
              type="button"
              onClick={() => setFilterType(t)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                active
                  ? 'bg-accent-soft text-accent'
                  : 'text-ink-secondary hover:bg-surface-hover hover:text-ink'
              }`}
            >
              {t === 'all' ? 'All events' : t}
            </button>
          );
        })}
      </div>

      {events.length === 0 ? (
        <EmptyState
          icon={GitCommitHorizontal}
          title="No timeline events"
          description="Decision lifecycle events appear here as your team records and updates decisions."
        />
      ) : (
        <div className="relative pl-9 sm:pl-11">
          {/* Vertical connecting line */}
          <div
            className="absolute bottom-4 left-[15px] top-4 w-px bg-line sm:left-[17px]"
            aria-hidden="true"
          />

          <div className="space-y-6">
            {events.map((ev) => {
              const cfg = TYPE_CONFIG[ev.type] || TYPE_CONFIG.created;
              const Icon = cfg.icon;
              return (
                <article key={ev.id} className="relative">
                  <span
                    className={`absolute -left-9 top-1 flex h-8 w-8 items-center justify-center rounded-full border sm:-left-11 sm:h-9 sm:w-9 ${cfg.dotClass}`}
                    aria-hidden="true"
                  >
                    <Icon className="h-4 w-4" strokeWidth={1.75} />
                  </span>

                  <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                      <span className="font-medium text-ink-secondary">{cfg.label}</span>
                      <span className="tabular-nums">{formatDate(ev.date)}</span>
                    </div>

                    <h3 className="mt-1.5 text-[15px] font-medium text-ink">{ev.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
                      {ev.description}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                      <span>{ev.actor ? `By ${ev.actor}` : 'Workspace'}</span>
                      {ev.decisionId && (
                        <Link
                          to={`/app/decisions/${ev.decisionId}`}
                          className="inline-flex items-center gap-1 font-medium text-accent hover:underline underline-offset-2"
                        >
                          Open decision
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
