import React from 'react';

const STATUS_STYLES = {
  Active: 'bg-success-soft text-success border-success/20',
  Approved: 'bg-success-soft text-success border-success/20',
  Completed: 'bg-success-soft text-success border-success/20',
  Reviewed: 'bg-success-soft text-success border-success/20',
  Revised: 'bg-accent-soft text-accent border-accent/25',
  'In progress': 'bg-accent-soft text-accent border-accent/25',
  'In Progress': 'bg-accent-soft text-accent border-accent/25',
  Proposed: 'bg-warning-soft text-warning border-warning/25',
  Pending: 'bg-warning-soft text-warning border-warning/25',
  'Needs review': 'bg-warning-soft text-warning border-warning/25',
  'At Risk': 'bg-danger-soft text-danger border-danger/25',
  'To do': 'bg-surface-subtle text-ink-secondary border-line',
  Superseded: 'bg-surface-subtle text-ink-muted border-line line-through',
};

export function StatusBadge({ status, className = '' }) {
  const style = STATUS_STYLES[status] || 'bg-surface-subtle text-ink-secondary border-line';
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium ${style} ${className}`}
    >
      {status}
    </span>
  );
}

const SOURCE_META = {
  explicit: {
    label: 'Explicitly stated',
    className: 'bg-success-soft text-success border-success/20',
  },
  inferred: {
    label: 'AI inference',
    className: 'bg-accent-soft text-accent border-accent/25',
  },
  unknown: {
    label: 'Not recorded',
    className: 'bg-warning-soft text-warning border-warning/25',
  },
};

export function SourceBadge({ type = 'explicit', className = '' }) {
  const meta = SOURCE_META[type] || SOURCE_META.explicit;
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium ${meta.className} ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      {meta.label}
    </span>
  );
}
