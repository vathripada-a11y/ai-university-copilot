import React, { useEffect, useState } from 'react';
import { Check, CheckCheck, X } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import { getFacultyAttendanceRoster, markFacultyAttendance } from '../../api/attendance';
import { getFacultyOfferings } from '../../api/users';
import { endOfDayLocal, isAfterToday, todayISO } from '../../utils/dates';
import Button from '../../components/Button';
import Card from '../../components/Card';
import EmptyState from '../../components/EmptyState';
import Input from '../../components/Input';
import LoadingSkeleton from '../../components/LoadingSkeleton';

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
        <LoadingSkeleton rows={3} />
      ) : offerings.length === 0 ? (
        <EmptyState title="No offerings assigned" message="No course offerings are assigned to your account." />
      ) : (
        <form onSubmit={handleSave} className="space-y-4">
          <Card padding="sm" className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <label className="block text-sm font-medium text-slate-700">
              Offering
              <Input as="select" variant="form" value={subjectId} onChange={(event) => setSubjectId(event.target.value)} inputClassName="mt-1.5">
                {offerings.map((offering) => <option key={offering.id} value={offering.id}>{offering.name} · {offering.code}</option>)}
              </Input>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Class date
              <Input type="date" variant="form" value={date} max={todayISO()} onChange={(event) => { setDate(event.target.value); setDateError(''); }} required aria-invalid={Boolean(dateError)} inputClassName="mt-1.5 sm:w-48" />
              {dateError && <p role="alert" className="mt-1 text-xs text-rose-700">{dateError}</p>}
              {hasClassScheduled === false && <p className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">No class is scheduled on this day</p>}
            </label>
          </Card>

          <Card padding="none" className="overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Enrolled students</h2>
                <p className="mt-1 text-xs text-slate-500">{students.length} students · {date}</p>
              </div>
              <Button type="button" onClick={markAllPresent} disabled={loading || students.length === 0} variant="ghost" size="sm" className="self-start border border-[var(--pastel-sage)] text-[#356447] hover:bg-[var(--pastel-sage)] sm:self-auto">
                <CheckCheck className="h-4 w-4" /> Mark all present
              </Button>
            </div>

            {loading ? (
              <LoadingSkeleton rows={3} className="border-0 shadow-none" />
            ) : students.length === 0 ? (
              <EmptyState title="No students enrolled" message="No students are enrolled in this offering." className="border-0 shadow-none" />
            ) : (
              <div className="divide-y divide-slate-100">
                {students.map((student) => (
                  <div key={student.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{student.name}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{student.usn}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:flex">
                      <Button type="button" aria-pressed={student.status === 'PRESENT'} onClick={() => updateStudent(student.id, 'PRESENT')} variant="ghost" size="sm" className={`rounded-[12px] border ${student.status === 'PRESENT' ? 'border-[#67A47B] bg-[#67A47B] text-white hover:bg-[#579268]' : 'border-slate-200 text-slate-600 hover:bg-[var(--bg)]'}`}>
                        <Check className="h-4 w-4" /> Present
                      </Button>
                      <Button type="button" aria-pressed={student.status === 'ABSENT'} onClick={() => updateStudent(student.id, 'ABSENT')} variant="ghost" size="sm" className={`rounded-[12px] border ${student.status === 'ABSENT' ? 'border-[#D96678] bg-[#D96678] text-white hover:bg-[#BF5667]' : 'border-slate-200 text-slate-600 hover:bg-[var(--bg)]'}`}>
                        <X className="h-4 w-4" /> Absent
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end border-t border-slate-100 p-4">
              <Button type="submit" disabled={saving || loading || students.length === 0} className="w-full sm:w-auto">
                {saving ? 'Saving...' : 'Save attendance'}
              </Button>
            </div>
          </Card>
        </form>
      )}

      {toast && <div role={toastIsError ? 'alert' : 'status'} className={`fixed bottom-5 right-5 z-[60] max-w-[calc(100vw-2.5rem)] rounded-lg px-4 py-3 text-sm font-medium text-white shadow-lg ${toastIsError ? 'bg-rose-700' : 'bg-emerald-700'}`}>{toast}</div>}
    </div>
  );
}