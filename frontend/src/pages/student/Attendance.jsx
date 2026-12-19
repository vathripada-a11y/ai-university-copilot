import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import DataTable from '../../components/DataTable';
import ErrorState from '../../components/ErrorState';
import PageHeader from '../../components/PageHeader';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import Input from '../../components/Input';
import { getMyAttendance } from '../../api/attendance';

export default function StudentAttendance() {
  const [attendance, setAttendance] = useState(null);
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError('');
    getMyAttendance()
      .then((data) => {
        if (isMounted) setAttendance(data);
      })
      .catch((err) => {
        console.error('Failed to load student attendance:', err);
        if (isMounted) setError('Attendance could not be loaded. Please try again later.');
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
          title="My Attendance"
          description="Track your attendance by subject and stay above the 75% requirement."
        />
        <ErrorState message={error} onRetry={() => setRetryCount((count) => count + 1)} />
      </div>
    );
  }

  const subjects = attendance?.subjects || [];
  const filteredSubjects = selectedSubject === 'all'
    ? subjects
    : subjects.filter((subject) => String(subject.subjectId) === String(selectedSubject));
  const columns = [
    {
      header: 'Subject',
      render: (subject) => (
        <div>
          <p className="font-semibold text-slate-900">{subject.subjectName}</p>
          <p className="text-xs text-slate-500">{subject.code}</p>
        </div>
      )
    },
    {
      header: 'Attended',
      render: (subject) => `${subject.attended} / ${subject.total}`
    },
    {
      header: 'Attendance',
      render: (subject) => (
        <div className="flex min-w-32 items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--bg)]">
            <div
              className={`h-full rounded-full ${subject.percentage < 75 ? 'bg-[#D96678]' : 'bg-[#67A47B]'}`}
              style={{ width: `${Math.min(subject.percentage, 100)}%` }}
            />
          </div>
          <span className="w-12 text-right font-semibold">{subject.percentage}%</span>
        </div>
      )
    },
    {
      header: 'Status',
      render: (subject) => (
        <StatusBadge
          status={subject.percentage < 75 ? 'WARNING' : 'GOOD'}
          label={subject.percentage < 75 ? 'Shortage' : 'Good'}
        />
      )
    }
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Attendance"
        description="Track your attendance by subject and stay above the 75% requirement."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          title="Overall Attendance"
          value={`${attendance?.overallPercentage ?? 0}%`}
          icon={CheckCircle2}
          subtitle={`${attendance?.totalAttended ?? 0} of ${attendance?.totalClasses ?? 0} classes attended`}
          isAlert={attendance?.hasWarning}
          alertMessage={attendance?.hasWarning ? 'At least one subject is below 75%' : null}
        />
        <StatCard
          title="Subjects Below 75%"
          value={attendance?.lowAttendanceSubjects?.length ?? 0}
          icon={AlertTriangle}
          subtitle="Attendance shortage requiring attention"
          isAlert={(attendance?.lowAttendanceSubjects?.length ?? 0) > 0}
        />
      </div>

      <section className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-bold text-slate-900">Subject breakdown</h2>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <span>Subject</span>
            <Input
              as="select"
              value={selectedSubject}
              onChange={(event) => setSelectedSubject(event.target.value)}
              className="max-w-full"
              inputClassName="rounded-[14px] px-3 py-2 shadow-none"
            >
              <option value="all">All subjects</option>
              {subjects.map((subject) => (
                <option key={subject.subjectId} value={subject.subjectId}>
                  {subject.subjectName}
                </option>
              ))}
            </Input>
          </label>
        </div>
        <DataTable
          columns={columns}
          data={filteredSubjects}
          isLoading={loading}
          emptyMessage="No attendance records found for this subject."
          keyExtractor={(subject) => subject.subjectId}
        />
      </section>
    </div>
  );
}
