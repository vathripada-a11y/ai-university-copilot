import React from 'react';

export default function LoadingSkeleton({
  rows = 3,
  className = ''
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading"
      className={`rounded-[20px] border border-black/[0.04] bg-[var(--surface)] p-5 shadow-[0_8px_24px_rgba(31,35,64,0.04)] ${className}`}
    >
      <span className="sr-only">Loading...</span>
      <div className="space-y-4" aria-hidden="true">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="flex items-center gap-3">
            <div className="h-10 w-10 shrink-0 animate-pulse rounded-[12px] bg-[var(--primary-soft)]" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-3/4 animate-pulse rounded-full bg-[var(--bg)]" />
              <div className="h-2.5 w-1/2 animate-pulse rounded-full bg-[var(--bg)]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
