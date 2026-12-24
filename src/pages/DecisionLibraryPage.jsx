import React, { useMemo, useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BookOpen, ArrowUpRight } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { SearchBar } from '../components/ui/SearchBar';
import { StatusBadge } from '../components/ui/StatusBadge';
import { EmptyState } from '../components/ui/EmptyState';
import { formatDate } from '../utils/formatters';

export function DecisionLibraryPage() {
  const { decisions, meetings } = useWorkspace();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [query, setQuery] = useState(() => searchParams.get('q') || '');
  const [statusFilter, setStatusFilter] = useState('all');
  const [meetingFilter, setMeetingFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState('newest');

  useEffect(() => {
    const paramQ = searchParams.get('q');
    if (paramQ !== null) setQuery(paramQ);
  }, [searchParams]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return decisions
      .filter((d) => {
        const matchesQ =
          !q ||
          d.title.toLowerCase().includes(q) ||
          d.summary.toLowerCase().includes(q) ||
          d.reasoning.toLowerCase().includes(q) ||
          (d.evidenceQuote || '').toLowerCase().includes(q) ||
          (d.meetingTitle || '').toLowerCase().includes(q);
        const matchesStatus = statusFilter === 'all' || d.status === statusFilter;
        const matchesMeeting = meetingFilter === 'all' || d.meetingId === meetingFilter;
        return matchesQ && matchesStatus && matchesMeeting;
      })
      .sort((a, b) => {
        const cmp = (a.date || '').localeCompare(b.date || '');
        return sortOrder === 'newest' ? -cmp : cmp;
      });
  }, [decisions, query, statusFilter, meetingFilter, sortOrder]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-[-0.025em] text-ink">Decision Library</h2>
        <p className="mt-1 text-sm text-ink-secondary">
          Find what your team decided and why.
        </p>
      </div>

      {/* Filters bar */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <SearchBar
          value={query}
          onChange={setQuery}
          placeholder="Search decisions, reasoning, or quotes..."
          className="flex-1"
        />
        <div className="grid grid-cols-3 gap-2 md:flex md:items-center">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="h-9 rounded-lg border border-line bg-surface px-2.5 text-xs text-ink focus:border-accent focus:outline-none sm:text-sm"
          >
            <option value="all">All statuses</option>
            <option value="Approved">Approved</option>
            <option value="Proposed">Proposed</option>
            <option value="Revised">Revised</option>
            <option value="Superseded">Superseded</option>
          </select>

          <select
            value={meetingFilter}
            onChange={(e) => setMeetingFilter(e.target.value)}
            aria-label="Filter by meeting"
            className="h-9 max-w-[180px] rounded-lg border border-line bg-surface px-2.5 text-xs text-ink focus:border-accent focus:outline-none sm:text-sm"
          >
            <option value="all">All meetings</option>
            {meetings.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>

          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            aria-label="Sort by date"
            className="h-9 rounded-lg border border-line bg-surface px-2.5 text-xs text-ink focus:border-accent focus:outline-none sm:text-sm"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>
      </div>

      {/* List layout (intentionally not a card grid) */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No decisions found"
          description="Adjust your search or filters, or analyze a meeting transcript to record new decisions."
        />
      ) : (
        <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {filtered.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => navigate(`/app/decisions/${d.id}`)}
              className="group flex w-full flex-col gap-2.5 px-4 py-4 text-left transition-colors hover:bg-surface-hover/70 sm:flex-row sm:items-start sm:justify-between sm:gap-6 sm:px-5"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="truncate text-[15px] font-medium text-ink group-hover:text-accent">
                    {d.title}
                  </h3>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-ink-muted opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
                <p className="line-clamp-2 text-sm leading-relaxed text-ink-secondary">
                  {d.summary}
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-xs text-ink-muted">
                  <span>{d.meetingTitle}</span>
                  <span>·</span>
                  <span>{formatDate(d.date)}</span>
                  <span>·</span>
                  <span>Owner: {d.owner}</span>
                </div>
              </div>
              <div className="shrink-0 sm:pt-0.5">
                <StatusBadge status={d.status} />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
