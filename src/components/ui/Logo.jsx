import React from 'react';

export function LogoMark({ className = 'h-6 w-6' }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="28" height="28" rx="7" className="fill-accent" />
      <path
        d="M8.5 9.5H13.5C15.9853 9.5 18 11.5147 18 14C18 16.4853 15.9853 18.5 13.5 18.5H8.5"
        className="stroke-accent-ink"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M8.5 14H15"
        className="stroke-accent-ink"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeOpacity="0.65"
      />
      <circle cx="8.5" cy="9.5" r="1.6" className="fill-accent-ink" />
      <circle cx="8.5" cy="18.5" r="1.6" className="fill-accent-ink" />
      <circle cx="19.8" cy="14" r="2.1" className="fill-accent-ink" />
    </svg>
  );
}

export function Logo({ compact = false, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <LogoMark className="h-6 w-6 shrink-0" />
      {!compact && (
        <span className="text-[15px] font-semibold tracking-[-0.02em] text-ink">
          DecisionTrace
        </span>
      )}
    </span>
  );
}
