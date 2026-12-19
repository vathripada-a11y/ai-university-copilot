import React, { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import DataTable from '../../components/DataTable';
import PageHeader from '../../components/PageHeader';
import StatusBadge from '../../components/StatusBadge';
import { getAdminAttendanceOverview } from '../../api/attendance';
import Card from '../../components/Card';
import Input from '../../components/Input';

export default function AttendanceOverview() {
  const [rows, setRows] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [shortageOnly, setShortageOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getAdminAttendanceOverview()
      .then((result) => {
        if (!active) return;
        setRows(result.rows);
        setSubjects(result.subjects);
      })
      .catch((err) => {
        console.error('Failed to load attendance overview:', err);
        if (active) setError(err.message || 'Attendance overview could not be loaded.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const visibleRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rows.filter((row) => (
      (subjectFilter === 'ALL' || String(row.subjectId) === String(subjectFilter))
      && (!shortageOnly || row.percentage < 75)
      && (!query || `${row.studentName} ${row.usn} ${row.subjectName} ${row.code}`.toLowerCase().includes(query))
    ));
  }, [rows, subjectFilter, shortageOnly, search]);

  const columns = [
    {
      header: 'Student',
      render: (row) => (
        <div className="min-w-36 whitespace-normal">
          <p className="font-semibold text-slate-900">{row.studentName}</p>
          <p className="text-xs text-slate-500">{row.usn}</p>
        </div>
      )
    },
    {
      header: 'Subject',
      render: (row) => (
        <div className="min-w-40 whitespace-normal">
          <p className="font-medium text-slate-900">{row.subjectName}</p>
          <p className="text-xs text-slate-500">{row.code}</p>
        </div>
      )
    },
    { header: 'Attended', render: (row) => `${row.attended} / ${row.total}` },
    {
      header: 'Attendance',
      render: (row) => (
        <div className="flex min-w-32 items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--bg)]">
            <div className={`h-full rounded-full ${row.percentage < 75 ? 'bg-[#D96678]' : 'bg-[#67A47B]'}`} style={{ width: `${Math.min(row.percentage, 100)}%` }} />
          </div>
          <span className="w-12 text-right font-semibold">{row.percentage}%</span>
        </div>
      )
    },
    {
      header: 'Status',
      render: (row) => row.percentage < 75
        ? <StatusBadge status="WARNING" label="Shortage" />
        : <StatusBadge status="GOOD" label="Good" />
    }
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Attendance Overview" description="Read-only attendance percentages across students and subjects." />
      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

      <Card padding="sm" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="relative block">
          <span className="sr-only">Search students or subjects</span>
          <Input type="search" icon={Search} variant="form" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search student or subject" inputClassName="pl-9" />
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <span>Subject</span>
          <Input as="select" variant="form" value={subjectFilter} onChange={(event) => setSubjectFilter(event.target.value)} inputClassName="min-w-0 flex-1">
            <option value="ALL">All subjects</option>
            {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
          </Input>
        </label>
        <label className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700">
          <input type="checkbox" checked={shortageOnly} onChange={(event) => setShortageOnly(event.target.checked)} className="h-4 w-4 rounded border-[var(--text-muted)] text-[var(--primary)] focus:ring-[var(--primary)]" />
          Shortage only (&lt; 75%)
        </label>
      </Card>

      {!error && (
        <DataTable
          columns={columns}
          data={visibleRows}
          isLoading={loading}
          emptyMessage={rows.length ? 'No attendance records match these filters.' : 'No student attendance records are available.'}
          keyExtractor={(row) => `${row.studentId}-${row.subjectId}`}
        />
      )}
    </div>
  );
}
