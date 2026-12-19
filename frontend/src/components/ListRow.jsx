import React from 'react';

export default function ListRow({
  icon: Icon,
  title,
  meta,
  status,
  actions,
  className = ''
}) {
  return (
    <div className={`flex items-center gap-3 rounded-[16px] bg-[var(--surface)] p-3 transition-colors duration-200 hover:bg-[var(--bg)] ${className}`}>
      {Icon && (
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--primary-soft)] text-[var(--primary)]">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-[var(--text)]">{title}</p>
        {meta && (
          <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">{meta}</p>
        )}
      </div>
      {status && <div className="shrink-0">{status}</div>}
      {actions && <div className="shrink-0">{actions}</div>}
    </div>
  );
}
