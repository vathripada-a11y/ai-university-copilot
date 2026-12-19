import React from 'react';
import { Inbox } from 'lucide-react';

export default function EmptyState({
  title = 'Nothing here yet',
  message,
  icon: Icon = Inbox,
  action,
  className = ''
}) {
  return (
    <section
      role="status"
      className={`rounded-[20px] border border-black/[0.04] bg-[var(--surface)] px-6 py-10 text-center shadow-[0_8px_24px_rgba(31,35,64,0.04)] ${className}`}
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[14px] bg-[var(--primary-soft)] text-[var(--primary)]">
        <Icon className="h-5 w-5" />
      </div>
      <h2 className="mt-4 text-sm font-bold text-[var(--text)]">{title}</h2>
      {message && (
        <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-[var(--text-muted)]">
          {message}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </section>
  );
}
