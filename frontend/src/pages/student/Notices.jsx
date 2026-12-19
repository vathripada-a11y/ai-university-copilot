import React, { useEffect, useState } from 'react';
import DataTable from '../../components/DataTable';
import ErrorState from '../../components/ErrorState';
import PageHeader from '../../components/PageHeader';
import StatusBadge from '../../components/StatusBadge';
import ListRow from '../../components/ListRow';
import { getMyNotices } from '../../api/notices';

const formatDate = (date) => new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric'
});

export default function StudentNotices() {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError('');
    getMyNotices()
      .then((items) => {
        if (isMounted) setNotices(items);
      })
      .catch((err) => {
        console.error('Failed to load student notices:', err);
        if (isMounted) setError('Notices could not be loaded. Please try again later.');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [retryCount]);

  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Student Notices"
          description="Announcements addressed to all, students, or Section A."
        />
        <ErrorState message={error} onRetry={() => setRetryCount((count) => count + 1)} />
      </div>
    );
  }

  const columns = [
    {
      header: 'Notice',
      render: (notice) => (
        <ListRow
          title={notice.title}
          meta={`${notice.content} • Published by ${notice.publishedBy}`}
          className="min-w-56 max-w-xl"
        />
      )
    },
    {
      header: 'Audience',
      render: (notice) => <StatusBadge status={notice.audience} />
    },
    {
      header: 'Date',
      render: (notice) => formatDate(notice.publishedDate)
    }
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Notices"
        description="Announcements addressed to all, students, or Section A."
      />

      <DataTable
        columns={columns}
        data={notices}
        isLoading={loading}
        emptyMessage="There are no notices addressed to you."
        keyExtractor={(notice) => notice.id}
      />
    </div>
  );
}
