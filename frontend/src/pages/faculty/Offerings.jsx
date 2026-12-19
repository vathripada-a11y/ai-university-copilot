import React, { useEffect, useState } from 'react';
import { ArrowLeft, BookOpen, Users } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import { getFacultyOfferingRoster, getFacultyOfferings } from '../../api/users';
import Button from '../../components/Button';
import Card from '../../components/Card';
import EmptyState from '../../components/EmptyState';
import LoadingSkeleton from '../../components/LoadingSkeleton';

export default function FacultyOfferings() {
  const [offerings, setOfferings] = useState([]);
  const [selectedOffering, setSelectedOffering] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [error, setError] = useState('');
  const [rosterError, setRosterError] = useState('');

  useEffect(() => {
    let isMounted = true;
    getFacultyOfferings()
      .then(({ offerings: items }) => {
        if (isMounted) setOfferings(items);
      })
      .catch((err) => {
        console.error('Failed to load faculty offerings:', err);
        if (isMounted) setError('Course offerings could not be loaded. Please try again later.');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const openOffering = async (offering) => {
    setSelectedOffering(offering);
    setRosterLoading(true);
    setRosterError('');
    try {
      const result = await getFacultyOfferingRoster(offering.id);
      setStudents(result.students);
    } catch (err) {
      setRosterError(err.message || 'The enrolled students could not be loaded.');
      setStudents([]);
    } finally {
      setRosterLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="My Offerings" description="Your assigned courses and enrolled students." />
      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
      {selectedOffering ? (
        <section className="space-y-4">
          <Button type="button" onClick={() => setSelectedOffering(null)} variant="ghost" size="sm" className="h-auto px-0 text-[var(--primary)] hover:bg-transparent">
            <ArrowLeft className="h-4 w-4" /> All offerings
          </Button>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-blue-800">{selectedOffering.code}</p>
              <h2 className="mt-1 text-lg font-bold text-slate-900">{selectedOffering.name}</h2>
            </div>
            <p className="text-sm text-slate-500">{students.length} enrolled students</p>
          </div>
          {rosterError && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{rosterError}</div>}
          <Card padding="none" className="overflow-hidden">
            {rosterLoading ? (
              <LoadingSkeleton rows={3} className="border-0 shadow-none" />
            ) : students.length === 0 && !rosterError ? (
              <EmptyState title="No enrolled students" message="No students are enrolled in this offering." className="border-0 shadow-none" />
            ) : students.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[34rem] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr><th className="px-4 py-3 font-semibold">Student</th><th className="px-4 py-3 font-semibold">USN</th><th className="px-4 py-3 font-semibold">Attendance</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {students.map((student) => (
                      <tr key={student.id}>
                        <td className="px-4 py-3 font-medium text-slate-900">{student.name}</td>
                        <td className="px-4 py-3 text-slate-600">{student.usn}</td>
                        <td className="px-4 py-3">
                          <span className={`font-semibold ${student.attendancePercentage < 75 ? 'text-rose-700' : 'text-emerald-700'}`}>{student.attendancePercentage}%</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </Card>
        </section>
      ) : loading ? (
        <LoadingSkeleton rows={3} />
      ) : offerings.length === 0 && !error ? (
        <EmptyState title="No courses assigned" message="No courses are assigned to your account." />
      ) : !error && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {offerings.map((course) => (
            <Button key={course.id} type="button" onClick={() => openOffering(course)} variant="ghost" className="flex min-h-36 items-start gap-3 rounded-[20px] border border-black/[0.04] bg-[var(--surface)] p-4 text-left shadow-[0_8px_24px_rgba(31,35,64,0.05)] hover:bg-[var(--primary-soft)]">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-900"><BookOpen className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-slate-900">{course.shortName}</span>
                <span className="mt-1 block text-sm text-slate-600">{course.name}</span>
                <span className="mt-3 flex items-center gap-1.5 text-xs text-slate-500"><Users className="h-3.5 w-3.5" /> View enrolled students <span className="ml-auto">{course.code}</span></span>
              </span>
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}