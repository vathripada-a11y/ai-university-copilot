import React, { useEffect, useState } from 'react';
import DataTable from '../../components/DataTable';
import PageHeader from '../../components/PageHeader';
import StatusBadge from '../../components/StatusBadge';
import { getAdminCopilotLogs } from '../../api/copilot';

const formatTimestamp = (timestamp) => new Date(timestamp).toLocaleString('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short'
});

export default function CopilotLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getAdminCopilotLogs()
      .then((items) => {
        if (active) setLogs(items);
      })
      .catch((requestError) => {
        console.error('Failed to load Copilot logs:', requestError);
        if (active) setError(requestError.message || 'Copilot logs could not be loaded.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const columns = [
    { header: 'User role', render: (log) => <StatusBadge status={log.role} /> },
    {
      header: 'Question',
      render: (log) => <span className="block min-w-48 max-w-xl whitespace-normal break-words">{log.question || '(empty question)'}</span>
    },
    { header: 'Tool used', render: (log) => log.toolUsed || '—' },
    {
      header: 'Status',
      render: (log) => <StatusBadge status={log.status} label={log.status} />
    },
    { header: 'Timestamp', render: (log) => formatTimestamp(log.timestamp) }
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Copilot Logs" description="Review question metadata and tool outcomes. Answers and user account details are not stored in these logs." />
      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
      {!error && (
        <DataTable
          columns={columns}
          data={logs}
          isLoading={loading}
          emptyMessage="No Copilot requests have been logged yet."
          keyExtractor={(log) => log.id}
        />
      )}
    </div>
  );
}
