import React from 'react';
import { Quote, Clock, Calendar } from 'lucide-react';
import { formatDate } from '../../utils/formatters';
import { SourceBadge } from './StatusBadge';

export function EvidenceViewer({
  quote,
  speaker,
  timestamp,
  meetingTitle,
  date,
  sourceType = 'explicit',
  onMeetingClick,
  compact = false,
}) {
  if (!quote) {
    return (
      <div className="rounded-lg border border-dashed border-line-strong bg-surface-subtle px-4 py-3 text-sm text-ink-secondary">
        No verbatim transcript quotation attached to this record.
      </div>
    );
  }

  return (
    <div
      className={`rounded-lg border border-line bg-surface-subtle/70 ${
        compact ? 'p-3.5' : 'p-4'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
          <Quote className="h-3.5 w-3.5 text-accent" />
          Original transcript evidence
        </span>
        <SourceBadge type={sourceType} />
      </div>
      <blockquote className="border-l-2 border-accent/60 pl-3.5 text-sm leading-relaxed text-ink">
        “{quote}”
      </blockquote>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-muted">
        {speaker && <span className="font-medium text-ink-secondary">{speaker}</span>}
        {timestamp && (
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Clock className="h-3 w-3" />
            {timestamp}
          </span>
        )}
        {date && (
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            {formatDate(date)}
          </span>
        )}
        {meetingTitle && (
          onMeetingClick ? (
            <button
              type="button"
              onClick={onMeetingClick}
              className="text-accent underline-offset-2 hover:underline"
            >
              {meetingTitle}
            </button>
          ) : (
            <span>{meetingTitle}</span>
          )
        )}
      </div>
    </div>
  );
}
