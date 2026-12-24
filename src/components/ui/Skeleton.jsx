import React from 'react';

export function Skeleton({ className = '' }) {
  return <div className={`dt-skeleton rounded-md ${className}`} aria-hidden="true" />;
}
