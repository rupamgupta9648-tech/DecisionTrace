import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  FileText,
  BookOpen,
  CheckSquare,
  ArrowUpRight,
  MessageSquareQuote,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { Button } from '../components/ui/Button';
import { StatusBadge } from '../components/ui/StatusBadge';
import { firstName, formatShortDate, getGreeting } from '../utils/formatters';

export function DashboardOverview() {
  const { user } = useAuth();
  const { meetings, decisions, actions, hasSampleData } = useWorkspace();
  const navigate = useNavigate();

  const openActionsCount = useMemo(
    () => actions.filter((a) => a.status !== 'Completed').length,
    [actions]
  );

  const activityItems = useMemo(() => {
    const meetingEntries = meetings.slice(0, 3).map((m) => ({
      id: `m-${m.id}`,
      kind: 'Meeting',
      icon: FileText,
      title: m.title,
      date: m.date,
      status: m.status,
      actionLabel: 'Open meeting',
      to: `/app/meetings?meeting=${encodeURIComponent(m.id)}`,
    }));

    const decisionEntries = decisions.slice(0, 4).map((d) => ({
      id: `d-${d.id}`,
      kind: 'Decision',
      icon: BookOpen,
      title: d.title,
      date: d.date,
      status: d.status,
      actionLabel: 'View evidence',
      to: `/app/decisions/${d.id}`,
    }));

    const actionEntries = actions
      .filter((a) => a.status !== 'Completed')
      .slice(0, 2)
      .map((a) => ({
        id: `a-${a.id}`,
        kind: 'Action',
        icon: CheckSquare,
        title: a.title,
        date: a.dueDate,
        status: a.status,
        actionLabel: 'Track task',
        to: '/app/actions',
      }));

    return [...decisionEntries, ...meetingEntries, ...actionEntries]
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
      .slice(0, 8);
  }, [meetings, decisions, actions]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-[-0.025em] text-ink sm:text-[28px]">
            {getGreeting()}, {firstName(user?.name)}
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            Here&apos;s what&apos;s happening with your team&apos;s decisions.
          </p>
        </div>

        {/* Two clear quick actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" onClick={() => navigate('/app/decisions')}>
            <Search className="h-4 w-4 text-ink-secondary" />
            Find a decision
          </Button>
          <Button onClick={() => navigate('/app/meetings?new=1')}>
            <Plus className="h-4 w-4" />
            Add a meeting
          </Button>
        </div>
      </div>

      {/* Compact inline statistics — intentionally not large cards */}
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4 border-y border-line py-4">
        <Link
          to="/app/meetings"
          className="group flex items-baseline gap-2.5 transition-colors hover:text-accent"
        >
          <span className="text-2xl font-semibold tabular-nums tracking-[-0.02em] text-ink group-hover:text-accent">
            {meetings.length}
          </span>
          <span className="text-sm text-ink-secondary">Total meetings</span>
        </Link>

        <span className="hidden h-5 w-px bg-line sm:block" aria-hidden="true" />

        <Link
          to="/app/decisions"
          className="group flex items-baseline gap-2.5 transition-colors hover:text-accent"
        >
          <span className="text-2xl font-semibold tabular-nums tracking-[-0.02em] text-ink group-hover:text-accent">
            {decisions.length}
          </span>
          <span className="text-sm text-ink-secondary">Decisions recorded</span>
        </Link>

        <span className="hidden h-5 w-px bg-line sm:block" aria-hidden="true" />

        <Link
          to="/app/actions"
          className="group flex items-baseline gap-2.5 transition-colors hover:text-accent"
        >
          <span className="text-2xl font-semibold tabular-nums tracking-[-0.02em] text-ink group-hover:text-accent">
            {openActionsCount}
          </span>
          <span className="text-sm text-ink-secondary">Open action items</span>
        </Link>

        {hasSampleData && (
          <span className="ml-auto hidden rounded-md border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-muted md:inline-flex">
            Viewing clearly labeled sample data · manage in Settings
          </span>
        )}
      </div>

      {/* Recent Activity */}
      <section aria-labelledby="recent-activity-heading">
        <div className="mb-3 flex items-center justify-between gap-4">
          <h3 id="recent-activity-heading" className="text-sm font-semibold text-ink">
            Recent activity
          </h3>
          <Link
            to="/app/timeline"
            className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary transition-colors hover:text-accent"
          >
            Full timeline
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          {activityItems.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-medium text-ink">No activity yet</p>
              <p className="mt-1 text-sm text-ink-secondary">
                Add your first meeting transcript to capture decisions and action items.
              </p>
              <div className="mt-4">
                <Button onClick={() => navigate('/app/meetings?new=1')}>Add a meeting</Button>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-line">
              {activityItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.to)}
                    className="group flex w-full flex-col gap-2 px-4 py-3.5 text-left transition-colors hover:bg-surface-hover/70 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-surface-subtle text-ink-secondary transition-colors group-hover:border-accent/30 group-hover:text-accent">
                        <Icon className="h-4 w-4" strokeWidth={1.7} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">{item.title}</p>
                        <p className="text-xs text-ink-muted">
                          {item.kind} · {formatShortDate(item.date)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 pl-11 sm:justify-end sm:pl-0">
                      <StatusBadge status={item.status} />
                      <span className="hidden items-center gap-1 whitespace-nowrap text-xs font-medium text-ink-secondary transition-colors group-hover:text-accent md:inline-flex">
                        {item.actionLabel}
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Subtle shortcut strip to Why We Decided */}
      <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-line bg-surface-subtle/60 px-5 py-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <MessageSquareQuote className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
          <div>
            <p className="text-sm font-medium text-ink">Need to verify why something changed?</p>
            <p className="text-xs text-ink-secondary">
              Ask Why We Decided to get an answer linked to the original transcript quote.
            </p>
          </div>
        </div>
        <Link to="/app/why" className="shrink-0">
          <Button variant="secondary" size="sm">
            Ask a question
          </Button>
        </Link>
      </div>
    </div>
  );
}
