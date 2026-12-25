import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  FileText,
  BookOpen,
  CheckSquare,
  ArrowUpRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { Button } from '../components/ui/Button';
import { StatusBadge } from '../components/ui/StatusBadge';
import { firstName, formatShortDate, getGreeting } from '../utils/formatters';

function DashboardSection({ title, to, items, emptyText, emptyTo, emptyAction }) {
  return (
    <section aria-label={title} className="min-w-0">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        <Link
          to={to}
          className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary transition-colors hover:text-accent"
        >
          View all
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      <div className="divide-y divide-line border-y border-line">
        {items.length === 0 ? (
          <div className="py-5">
            <p className="text-sm text-ink-secondary">{emptyText}</p>
            {emptyAction && (
              <Link
                to={emptyTo}
                className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-accent hover:text-accent-hover"
              >
                {emptyAction}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        ) : (
          items.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.id}
                to={item.to}
                className="group flex min-w-0 items-center gap-3 py-3 transition-colors hover:bg-surface-hover/60"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-line bg-surface-subtle text-ink-secondary group-hover:text-accent">
                  <Icon className="h-4 w-4" strokeWidth={1.7} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">{item.title}</span>
                  <span className="block truncate text-xs text-ink-muted">
                    {item.kind} · {item.meta}
                  </span>
                </span>
                {item.status && <StatusBadge status={item.status} />}
              </Link>
            );
          })
        )}
      </div>
    </section>
  );
}

export function DashboardOverview() {
  const { user } = useAuth();
  const { meetings, decisions, actions, hasSampleData } = useWorkspace();
  const navigate = useNavigate();

  const openActionsCount = useMemo(
    () => actions.filter((a) => a.status !== 'Completed').length,
    [actions]
  );

  const recentMeetings = useMemo(
    () =>
      [...meetings]
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
        .slice(0, 3)
        .map((m) => ({
          id: m.id,
          kind: 'Meeting',
          icon: FileText,
          title: m.title,
          meta: formatShortDate(m.date),
          status: m.status,
          to: `/app/meetings?meeting=${encodeURIComponent(m.id)}`,
        })),
    [meetings]
  );

  const importantDecisions = useMemo(
    () =>
      [...decisions]
        .sort((a, b) => {
          const importance = Number(b.status === 'Approved') - Number(a.status === 'Approved');
          return importance || (b.date || '').localeCompare(a.date || '');
        })
        .slice(0, 3)
        .map((d) => ({
          id: d.id,
          kind: 'Decision',
          icon: BookOpen,
          title: d.title,
          meta: formatShortDate(d.date),
          status: d.status,
          to: `/app/decisions/${d.id}`,
        })),
    [decisions]
  );

  const pendingActions = useMemo(
    () =>
      actions
        .filter((a) => a.status !== 'Completed')
        .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''))
        .slice(0, 3)
        .map((a) => ({
          id: a.id,
          kind: 'Action',
          icon: CheckSquare,
          title: a.title,
          meta: a.dueDate ? `Due ${formatShortDate(a.dueDate)}` : 'No due date',
          status: a.status,
          to: '/app/actions',
        })),
    [actions]
  );

  const activityItems = useMemo(() => {
    const meetingEntries = [...meetings]
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
      .slice(0, 3)
      .map((m) => ({
        id: `m-${m.id}`,
        kind: 'Meeting',
        icon: FileText,
        title: m.title,
        date: m.date,
        meta: formatShortDate(m.date),
        status: m.status,
        to: `/app/meetings?meeting=${encodeURIComponent(m.id)}`,
      }));

    const decisionEntries = [...decisions]
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
      .slice(0, 4)
      .map((d) => ({
        id: `d-${d.id}`,
        kind: 'Decision',
        icon: BookOpen,
        title: d.title,
        date: d.date,
        meta: formatShortDate(d.date),
        status: d.status,
        to: `/app/decisions/${d.id}`,
      }));

    const actionEntries = actions
      .filter((a) => a.status !== 'Completed')
      .sort((a, b) => (b.dueDate || '').localeCompare(a.dueDate || ''))
      .slice(0, 2)
      .map((a) => ({
        id: `a-${a.id}`,
        kind: 'Action',
        icon: CheckSquare,
        title: a.title,
        date: a.dueDate,
        meta: a.dueDate ? `Due ${formatShortDate(a.dueDate)}` : 'No due date',
        status: a.status,
        to: '/app/actions',
      }));

    return [...decisionEntries, ...meetingEntries, ...actionEntries]
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
      .slice(0, 4);
  }, [meetings, decisions, actions]);

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-[-0.035em] text-ink sm:text-[26px]">
            {getGreeting()}, {firstName(user?.name)}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/app/decisions"
            className="inline-flex h-9 items-center gap-2 rounded-md border border-line bg-surface px-3 text-xs font-medium text-ink hover:bg-surface-hover"
          >
            <Search className="h-3.5 w-3.5 text-ink-secondary" />
            Search decisions
          </Link>
          <Button size="sm" onClick={() => navigate('/app/meetings?new=1')}>
            <Plus className="h-4 w-4" />
            Add meeting
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-7 gap-y-3 border-y border-line py-3">
        <Link
          to="/app/meetings"
          className="group flex items-baseline gap-2 transition-colors hover:text-accent"
        >
          <span className="text-2xl font-semibold tabular-nums tracking-[-0.02em] text-ink group-hover:text-accent">
            {meetings.length}
          </span>
          <span className="text-xs text-ink-secondary">Meetings</span>
        </Link>

        <span className="hidden h-5 w-px bg-line sm:block" aria-hidden="true" />

        <Link
          to="/app/decisions"
          className="group flex items-baseline gap-2 transition-colors hover:text-accent"
        >
          <span className="text-2xl font-semibold tabular-nums tracking-[-0.02em] text-ink group-hover:text-accent">
            {decisions.length}
          </span>
          <span className="text-xs text-ink-secondary">Decisions</span>
        </Link>

        <span className="hidden h-5 w-px bg-line sm:block" aria-hidden="true" />

        <Link
          to="/app/actions"
          className="group flex items-baseline gap-2 transition-colors hover:text-accent"
        >
          <span className="text-2xl font-semibold tabular-nums tracking-[-0.02em] text-ink group-hover:text-accent">
            {openActionsCount}
          </span>
          <span className="text-xs text-ink-secondary">Open actions</span>
        </Link>

        {hasSampleData && (
          <span className="ml-auto hidden text-[11px] font-medium text-ink-muted md:inline-flex">
            Sample workspace
          </span>
        )}
      </div>

      <div className="grid gap-x-10 gap-y-7 lg:grid-cols-2">
        <DashboardSection
          title="Recent meetings"
          to="/app/meetings"
          items={recentMeetings}
          emptyText="No meetings yet"
          emptyTo="/app/meetings?new=1"
          emptyAction="Add a meeting"
        />
        <DashboardSection
          title="Important decisions"
          to="/app/decisions"
          items={importantDecisions}
          emptyText="No decisions recorded"
        />
        <DashboardSection
          title="Pending actions"
          to="/app/actions"
          items={pendingActions}
          emptyText="No pending actions"
        />
        <DashboardSection
          title="Recent activity"
          to="/app/timeline"
          items={activityItems}
          emptyText="Activity will appear here"
        />
      </div>
    </div>
  );
}
