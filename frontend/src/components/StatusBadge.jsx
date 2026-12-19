import React from 'react';

const BADGE_STYLES = {
  // Assignment / Workflow Statuses
  SUBMITTED: 'bg-[var(--pastel-sage)] text-[#356447]',
  LATE: 'bg-[var(--pastel-beige)] text-[#80611A]',
  PENDING: 'bg-[var(--pastel-beige)] text-[#80611A]',
  OVERDUE: 'bg-[var(--pastel-pink)] text-[#A63D50]',

  // Attendance Statuses
  PRESENT: 'bg-[var(--pastel-sage)] text-[#356447]',
  ABSENT: 'bg-[var(--pastel-pink)] text-[#A63D50]',
  WARNING: 'bg-[var(--pastel-pink)] text-[#A63D50] font-semibold',
  GOOD: 'bg-[var(--pastel-sage)] text-[#356447]',

  // Notice Priority
  HIGH: 'bg-[var(--pastel-pink)] text-[#A63D50]',
  MEDIUM: 'bg-[var(--pastel-periwinkle)] text-[#43558F]',
  LOW: 'bg-[var(--bg)] text-[var(--text-muted)]',
  ALL: 'bg-[var(--bg)] text-[var(--text-muted)]',

  // Roles
  STUDENT: 'bg-[var(--pastel-periwinkle)] text-[#43558F]',
  FACULTY: 'bg-[var(--primary-soft)] text-[var(--primary)]',
  ADMIN: 'bg-[var(--pastel-beige)] text-[var(--text)]'
};

export default function StatusBadge({ status, label }) {
  const normalizedKey = (status || '').toUpperCase();
  const style = BADGE_STYLES[normalizedKey] || 'bg-[var(--bg)] text-[var(--text-muted)]';
  const displayLabel = label || status || 'Unknown';

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${style}`}
    >
      {displayLabel}
    </span>
  );
}
