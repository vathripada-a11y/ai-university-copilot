import React, { useEffect, useState } from 'react';
import { Check, CheckCheck, X } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import { getFacultyAttendanceRoster, markFacultyAttendance } from '../../api/attendance';
import { getFacultyOfferings } from '../../api/users';
import { endOfDayLocal, isAfterToday, todayISO } from '../../utils/dates';

export default function MarkAttendance() {
  const [offerings, setOfferings] = useState([]);
  const [subjectId, setSubjectId] = useState('');
  const [date, setDate] = useState(todayISO);
  const [students, setStudents] = useState([]);
  const [hasClassScheduled, setHasClassScheduled] = useState(null);
  const [loadingOfferings, setLoadingOfferings] = useState(true);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [dateError, setDateError] = useState('');
  const [toast, setToast] = useState('');
  const [toastIsError, setToastIsError] = useState(false);

  useEffect(() => {
    let active = true;
    getFacultyOfferings()
      .then(({ offerings: items }) => {
        if (!active) return;
        setOfferings(items);
        setSubjectId(items[0]?.id || '');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Your offerings could not be loaded.');
      })
      .finally(() => {
        if (active) setLoadingOfferings(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!subjectId || !date) {
      setStudents([]);
      setHasClassScheduled(null);
      return undefined;
    }
    let active = true;
    setLoadingRoster(true);
    setHasClassScheduled(null);
    setError('');
    getFacultyAttendanceRoster(subjectId, date)
      .then((roster) => {
        if (active) {
          setStudents(roster.students);
          setHasClassScheduled(roster.hasClassScheduled);
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'The attendance roster could not be loaded.');
      })
      .finally(() => {
        if (active) setLoadingRoster(false);
      });
    return () => { active = false; };
  }, [subjectId, date]);

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = window.setTimeout(() => setToast(''), 3500);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const updateStudent = (studentId, status) => {
    setStudents((current) => current.map((student) => (
      String(student.id) === String(studentId) ? { ...student, status } : student
    )));
  };

  const markAllPresent = () => {
    setStudents((current) => current.map((student) => ({ ...student, status: 'PRESENT' })));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setError('');
    setDateError('');
    try {
      if (!date) {
        throw new Error('Attendance date is required.');
      }
      if (Number.isNaN(endOfDayLocal(date).getTime())) {
        throw new Error('Choose a valid attendance date.');
      }
      if (isAfterToday(date)) {
        throw new Error('Attendance cannot be marked for a future date');
      }
      const earliestDate = endOfDayLocal(todayISO());
      earliestDate.setHours(0, 0, 0, 0);
      earliestDate.setDate(earliestDate.getDate() - 60);
      const selectedDate = endOfDayLocal(date);
      selectedDate.setHours(0, 0, 0, 0);
      if (selectedDate < earliestDate) {
        throw new Error('Attendance can only be marked up to 60 days in the past');
      }
      if (students.some((student) => !student.status)) {
        throw new Error('Choose present or absent for every student before saving.');
      }
      setSaving(true);
      const result = await markFacultyAttendance(subjectId, date, students.map(({ id, status }) => ({
        studentId: id,
        status
      })));
      setToastIsError(false);
      setToast(`Attendance saved for ${result.savedCount} students.`);
      const { students: updatedRoster } = await getFacultyAttendanceRoster(subjectId, date);
      setStudents(updatedRoster);
    } catch (err) {
      setError(err.message || 'Attendance could not be saved.');
      if ([
        'Attendance date is required.',
        'Choose a valid attendance date.',
        'Attendance cannot be marked for a future date',
        'Attendance can only be marked up to 60 days in the past'
      ].includes(err.message)) {
        setDateError(err.message);
      }
      setToastIsError(true);
      setToast(err.message || 'Attendance could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const loading = loadingOfferings || loadingRoster;

  return (
    <div className="space-y-6">
      <PageHeader title="Mark Attendance" description="Record attendance for a course and class date." />

      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

      {loadingOfferings ? (
        <div role="status" aria-live="polite" className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <div aria-hidden="true" className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-blue-900 border-t-transparent" />
          <p className="mt-2 text-xs font-medium text-slate-500">Loading your offerings...</p>
        </div>
      ) : offerings.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">No course offerings are assigned to your account.</div>
      ) : (
        <form onSubmit={handleSave} className="space-y-4">
          <section className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <label className="block text-sm font-medium text-slate-700">
              Offering
              <select value={subjectId} onChange={(event) => setSubjectId(event.target.value)} className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-800">
                {offerings.map((offering) => <option key={offering.id} value={offering.id}>{offering.name} · {offering.code}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Class date
              <input type="date" value={date} max={todayISO()} onChange={(event) => { setDate(event.target.value); setDateError(''); }} required aria-invalid={Boolean(dateError)} className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-800 sm:w-48" />
              {dateError && <p role="alert" className="mt-1 text-xs text-rose-700">{dateError}</p>}
              {hasClassScheduled === false && <p className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">No class is scheduled on this day</p>}
            </label>
          </section>

          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Enrolled students</h2>
                <p className="mt-1 text-xs text-slate-500">{students.length} students · {date}</p>
              </div>
              <button type="button" onClick={markAllPresent} disabled={loading || students.length === 0} className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-emerald-200 px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50 sm:self-auto">
                <CheckCheck className="h-4 w-4" /> Mark all present
              </button>
            </div>

            {loading ? (
              <div role="status" aria-live="polite" className="p-8 text-center text-sm text-slate-500">Loading roster...</div>
            ) : students.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">No students are enrolled in this offering.</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {students.map((student) => (
                  <div key={student.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{student.name}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{student.usn}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:flex">
                      <button type="button" aria-pressed={student.status === 'PRESENT'} onClick={() => updateStudent(student.id, 'PRESENT')} className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium ${student.status === 'PRESENT' ? 'border-emerald-700 bg-emerald-700 text-white' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                        <Check className="h-4 w-4" /> Present
                      </button>
                      <button type="button" aria-pressed={student.status === 'ABSENT'} onClick={() => updateStudent(student.id, 'ABSENT')} className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium ${student.status === 'ABSENT' ? 'border-rose-700 bg-rose-700 text-white' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                        <X className="h-4 w-4" /> Absent
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end border-t border-slate-100 p-4">
              <button type="submit" disabled={saving || loading || students.length === 0} className="w-full rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto">
                {saving ? 'Saving...' : 'Save attendance'}
              </button>
            </div>
          </section>
        </form>
      )}

      {toast && <div role={toastIsError ? 'alert' : 'status'} className={`fixed bottom-5 right-5 z-[60] max-w-[calc(100vw-2.5rem)] rounded-lg px-4 py-3 text-sm font-medium text-white shadow-lg ${toastIsError ? 'bg-rose-700' : 'bg-emerald-700'}`}>{toast}</div>}
    </div>
  );
}