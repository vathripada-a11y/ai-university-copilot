import React, { useEffect, useState } from 'react';
import { ArrowLeft, BookOpen, Users } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import { getFacultyOfferingRoster, getFacultyOfferings } from '../../api/users';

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
          <button type="button" onClick={() => setSelectedOffering(null)} className="inline-flex items-center gap-2 text-sm font-semibold text-blue-900 hover:text-blue-700">
            <ArrowLeft className="h-4 w-4" /> All offerings
          </button>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-blue-800">{selectedOffering.code}</p>
              <h2 className="mt-1 text-lg font-bold text-slate-900">{selectedOffering.name}</h2>
            </div>
            <p className="text-sm text-slate-500">{students.length} enrolled students</p>
          </div>
          {rosterError && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{rosterError}</div>}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            {rosterLoading ? (
              <div role="status" aria-live="polite" className="p-8 text-center">
                <div aria-hidden="true" className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-blue-900 border-t-transparent" />
                <p className="mt-2 text-xs font-medium text-slate-500">Loading enrolled students...</p>
              </div>
            ) : students.length === 0 && !rosterError ? (
              <p className="p-8 text-center text-sm text-slate-500">No students are enrolled in this offering.</p>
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
          </div>
        </section>
      ) : loading ? (
        <div role="status" aria-live="polite" className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <div aria-hidden="true" className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-blue-900 border-t-transparent" />
          <p className="mt-2 text-xs font-medium text-slate-500">Loading offerings...</p>
        </div>
      ) : offerings.length === 0 && !error ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">No courses are assigned to your account.</div>
      ) : !error && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {offerings.map((course) => (
            <button key={course.id} type="button" onClick={() => openOffering(course)} className="flex min-h-36 items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-blue-300 hover:bg-blue-50/30 focus:outline-hidden focus:ring-2 focus:ring-blue-800">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-900"><BookOpen className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-slate-900">{course.shortName}</span>
                <span className="mt-1 block text-sm text-slate-600">{course.name}</span>
                <span className="mt-3 flex items-center gap-1.5 text-xs text-slate-500"><Users className="h-3.5 w-3.5" /> View enrolled students <span className="ml-auto">{course.code}</span></span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}