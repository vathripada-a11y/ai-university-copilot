import React from 'react';
import Card from './Card';

export default function StatCard({
  title,
  value,
  icon: Icon,
  subtitle,
  badgeText,
  isAlert = false,
  alertMessage
}) {
  return (
    <Card
      className={`transition-all duration-200 ${
        isAlert
          ? 'bg-[var(--pastel-pink)]'
          : 'hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(31,35,64,0.08)]'
      }`}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {title}
          </p>
          <div className="flex items-baseline space-x-2">
            <span
              className={`text-2xl font-bold tracking-tight ${
                isAlert ? 'text-[#A63D50]' : 'text-[var(--text)]'
              }`}
            >
              {value}
            </span>
            {badgeText && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[var(--surface)]/70 text-[var(--text)]">
                {badgeText}
              </span>
            )}
          </div>
        </div>

        {Icon && (
          <div
            className={`p-3 rounded-[14px] ${
              isAlert
                ? 'bg-[var(--surface)]/70 text-[#A63D50]'
                : 'bg-[var(--primary-soft)] text-[var(--primary)]'
            }`}
          >
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      {subtitle && (
        <p className="mt-3 text-xs text-[var(--text-muted)] flex items-center gap-1">
          {subtitle}
        </p>
      )}

      {isAlert && alertMessage && (
        <div className="mt-3 pt-3 border-t border-[#A63D50]/15 text-xs text-[#A63D50] font-medium flex items-center gap-1.5">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#A63D50] animate-pulse"></span>
          {alertMessage}
        </div>
      )}
    </Card>
  );
}
