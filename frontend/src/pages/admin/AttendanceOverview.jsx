import React, { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import DataTable from '../../components/DataTable';
import PageHeader from '../../components/PageHeader';
import StatusBadge from '../../components/StatusBadge';
import { getAdminAttendanceOverview } from '../../api/attendance';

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
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
            <div className={`h-full rounded-full ${row.percentage < 75 ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(row.percentage, 100)}%` }} />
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

      <section className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
        <label className="relative block">
          <span className="sr-only">Search students or subjects</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search student or subject" className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-800" />
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <span>Subject</span>
          <select value={subjectFilter} onChange={(event) => setSubjectFilter(event.target.value)} className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-800">
            <option value="ALL">All subjects</option>
            {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700">
          <input type="checkbox" checked={shortageOnly} onChange={(event) => setShortageOnly(event.target.checked)} className="h-4 w-4 rounded border-slate-300 text-blue-900 focus:ring-blue-800" />
          Shortage only (&lt; 75%)
        </label>
      </section>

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
