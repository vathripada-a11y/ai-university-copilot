import React from 'react';

export default function Tabs({
  items = [],
  activeId,
  onChange,
  label = 'Tabs',
  idPrefix = 'tabs',
  layout = 'flex',
  className = ''
}) {
  const layoutStyles = layout === 'grid'
    ? 'grid grid-cols-3 gap-2 sm:grid-cols-6'
    : 'flex gap-2 overflow-x-auto pb-1';

  return (
    <div
      role="tablist"
      aria-label={label}
      className={`${layoutStyles} ${className}`}
    >
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            id={idPrefix ? `${idPrefix}-${item.id}` : undefined}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(item.id)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 ${
              isActive
                ? 'bg-[var(--primary)] text-white shadow-[0_6px_16px_rgba(91,63,181,0.18)]'
                : 'bg-[var(--surface)] text-[var(--text-muted)] hover:bg-[var(--primary-soft)] hover:text-[var(--primary)]'
            }`}
          >
            {item.label}
            {item.count !== undefined && (
              <span className={`ml-2 rounded-full px-2 py-0.5 text-xs ${
                isActive ? 'bg-white/15 text-white' : 'bg-[var(--bg)] text-[var(--text-muted)]'
              }`}>
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
