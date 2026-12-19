import React from 'react';
import Card from './Card';
import EmptyState from './EmptyState';
import LoadingSkeleton from './LoadingSkeleton';

export default function DataTable({
  columns = [],
  data = [],
  keyExtractor = (item, idx) => item.id || idx,
  emptyMessage = 'No records found.',
  isLoading = false
}) {
  if (isLoading) {
    return (
      <LoadingSkeleton rows={4} />
    );
  }

  if (!data || data.length === 0) {
    return (
      <EmptyState title="No records found" message={emptyMessage} />
    );
  }

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-black/[0.04] text-left text-sm">
          <thead className="bg-[var(--bg)] text-xs uppercase font-semibold text-[var(--text-muted)] tracking-wider">
            <tr>
              {columns.map((col, idx) => (
                <th
                  key={idx}
                  scope="col"
                  className={`px-5 py-3 ${col.className || ''}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.04] bg-[var(--surface)]">
            {data.map((item, rowIdx) => (
              <tr
                key={keyExtractor(item, rowIdx)}
                className="hover:bg-[var(--bg)] transition-colors duration-200"
              >
                {columns.map((col, colIdx) => (
                  <td
                    key={colIdx}
                    className={`px-5 py-3.5 whitespace-nowrap text-[var(--text)] ${col.className || ''}`}
                  >
                    {col.render ? col.render(item, rowIdx) : item[col.accessor]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
