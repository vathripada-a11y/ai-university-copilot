import React, { useEffect, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import useDialogFocus from '../../hooks/useDialogFocus';
import { createFacultyAssignment, getAssignmentSubmissions, getFacultyAssignments } from '../../api/assignments';
import { getFacultyOfferings } from '../../api/users';
import { endOfDayLocal, isBeforeToday, todayISO } from '../../utils/dates';

const formatDate = (date) => endOfDayLocal(date).toLocaleDateString('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric'
});

export default function FacultyAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [offerings, setOfferings] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [submissionData, setSubmissionData] = useState(null);
  const [submissionTab, setSubmissionTab] = useState('SUBMITTED');
  const [submissionSearch, setSubmissionSearch] = useState('');
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [submissionError, setSubmissionError] = useState('');
  const [form, setForm] = useState({ subjectId: '', title: '', description: '', deadline: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [toast, setToast] = useState('');
  const [toastIsError, setToastIsError] = useState(false);
  const createDialogRef = useDialogFocus(showCreate, () => {
    if (!saving) setShowCreate(false);
  });
  const submissionDialogRef = useDialogFocus(Boolean(selectedAssignment), () => setSelectedAssignment(null));

  useEffect(() => {
    let isMounted = true;
    Promise.all([getFacultyAssignments(), getFacultyOfferings()])
      .then(([{ assignments: items }, { offerings: courses }]) => {
        if (isMounted) setAssignments(items);
        if (isMounted) {
          setOfferings(courses);
          setForm((current) => ({ ...current, subjectId: current.subjectId || courses[0]?.id || '' }));
        }
      })
      .catch((err) => {
        console.error('Failed to load faculty assignments:', err);
        if (isMounted) setError('Your assignments could not be loaded. Please try again later.');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = window.setTimeout(() => setToast(''), 3500);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    if (!selectedAssignment) return undefined;
    let active = true;
    setLoadingSubmissions(true);
    setSubmissionError('');
    setSubmissionData(null);
    getAssignmentSubmissions(selectedAssignment.id)
      .then((data) => {
        if (active) setSubmissionData(data);
      })
      .catch((err) => {
        if (active) {
          setSubmissionError(err.message || 'Submissions could not be loaded.');
          setToastIsError(true);
          setToast(err.message || 'Submissions could not be loaded.');
        }
      })
      .finally(() => {
        if (active) setLoadingSubmissions(false);
      });
    return () => {
      active = false;
    };
  }, [selectedAssignment]);

  const openCreate = () => {
    setForm({ subjectId: offerings[0]?.id || '', title: '', description: '', deadline: '' });
    setFieldErrors({});
    setShowCreate(true);
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    const errors = {};
    if (!form.subjectId) errors.subjectId = 'Offering is required.';
    if (!form.title.trim()) errors.title = 'Assignment title is required.';
    if (!form.deadline) errors.deadline = 'Deadline is required.';
    else if (Number.isNaN(endOfDayLocal(form.deadline).getTime())) errors.deadline = 'Choose a valid deadline.';
    else if (isBeforeToday(form.deadline)) errors.deadline = 'Deadline cannot be in the past';
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;
    setSaving(true);
    try {
      await createFacultyAssignment(form);
      const { assignments: updatedAssignments } = await getFacultyAssignments();
      setAssignments(updatedAssignments);
      setShowCreate(false);
      setToastIsError(false);
      setToast('Assignment created successfully.');
    } catch (err) {
      setToastIsError(true);
      setToast(err.message || 'The assignment could not be created.');
    } finally {
      setSaving(false);
    }
  };

  const openSubmissions = (assignment) => {
    setSubmissionTab('SUBMITTED');
    setSubmissionSearch('');
    setSelectedAssignment(assignment);
  };

  const matchesSearch = (student) => {
    const query = submissionSearch.trim().toLowerCase();
    return !query || student.name.toLowerCase().includes(query) || student.usn.toLowerCase().includes(query);
  };

  const visibleSubmissions = (submissionData?.submissions || []).filter(matchesSearch);
  const visibleNotSubmitted = (submissionData?.notSubmitted || []).filter(matchesSearch);

  return (
    <div className="space-y-6">
      <PageHeader title="Manage Assignments" description="Create and track assignments for your offerings." />
      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
      {!loading && offerings.length > 0 && (
        <div className="flex justify-end">
          <button type="button" onClick={openCreate} className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">
            <Plus className="h-4 w-4" /> Create assignment
          </button>
        </div>
      )}
      {loading ? (
        <div role="status" aria-live="polite" className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <div aria-hidden="true" className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-blue-900 border-t-transparent" />
          <p className="mt-2 text-xs font-medium text-slate-500">Loading assignments...</p>
        </div>
      ) : assignments.length === 0 && !error ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">You have not created any assignments yet.</div>
      ) : !error && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {assignments.map((assignment) => (
            <article key={assignment.id} className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase text-blue-800">{assignment.subject} · {assignment.code}</p>
                  <h2 className="mt-1 break-words font-bold text-slate-900">{assignment.title}</h2>
                </div>
                <span className="shrink-0 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">Due {formatDate(assignment.dueDate)}</span>
              </div>
              {assignment.description && <p className="mt-3 text-sm leading-6 text-slate-600">{assignment.description}</p>}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-sm">
                <span className="text-slate-500">Submissions <strong className="ml-1 text-slate-900">{assignment.submittedCount || 0} / {assignment.totalCount || 0}</strong></span>
                <button type="button" onClick={() => openSubmissions(assignment)} className="rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-900 hover:bg-blue-50">View submissions</button>
              </div>
            </article>
          ))}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setShowCreate(false); }}>
          <section ref={createDialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="create-assignment-title" className="my-auto max-h-[calc(100vh-2rem)] w-full max-w-xl overflow-y-auto rounded-xl bg-white p-5 shadow-xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="create-assignment-title" className="text-lg font-bold text-slate-900">Create assignment</h2>
                <p className="mt-1 text-sm text-slate-600">Choose one of your offerings and set a deadline.</p>
              </div>
              <button type="button" onClick={() => setShowCreate(false)} disabled={saving} aria-label="Close create assignment dialog" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"><X className="h-5 w-5" /></button>
            </div>
            <form noValidate onSubmit={handleCreate} className="mt-5 space-y-4">
              <label className="block text-sm font-medium text-slate-700">Offering
                <select data-dialog-autofocus required value={form.subjectId} onChange={(event) => { setForm({ ...form, subjectId: event.target.value }); setFieldErrors((current) => ({ ...current, subjectId: '' })); }} className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-800">
                  {offerings.map((offering) => <option key={offering.id} value={offering.id}>{offering.name} · {offering.code}</option>)}
                </select>
                {fieldErrors.subjectId && <span role="alert" className="mt-1 block text-xs text-rose-700">{fieldErrors.subjectId}</span>}
              </label>
              <label className="block text-sm font-medium text-slate-700">Title
                <input required value={form.title} onChange={(event) => { setForm({ ...form, title: event.target.value }); setFieldErrors((current) => ({ ...current, title: '' })); }} className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-800" />
                {fieldErrors.title && <span role="alert" className="mt-1 block text-xs text-rose-700">{fieldErrors.title}</span>}
              </label>
              <label className="block text-sm font-medium text-slate-700">Description
                <textarea rows={4} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className="mt-1.5 block w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-800" />
              </label>
              <label className="block text-sm font-medium text-slate-700">Deadline
                <input type="date" required min={todayISO()} value={form.deadline} onChange={(event) => { setForm({ ...form, deadline: event.target.value }); setFieldErrors((current) => ({ ...current, deadline: '' })); }} className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-800" />
                {fieldErrors.deadline && <span role="alert" className="mt-1 block text-xs text-rose-700">{fieldErrors.deadline}</span>}
              </label>
              <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => setShowCreate(false)} disabled={saving} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
                <button type="submit" disabled={saving || offerings.length === 0} className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60">{saving ? 'Creating...' : 'Create assignment'}</button>
              </div>
            </form>
          </section>
        </div>
      )}
      {selectedAssignment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedAssignment(null); }}>
          <section ref={submissionDialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="assignment-submissions-title" className="my-auto max-h-[calc(100vh-2rem)] w-full max-w-3xl overflow-y-auto rounded-xl bg-white p-5 shadow-xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="assignment-submissions-title" className="text-lg font-bold text-slate-900">Assignment submissions</h2>
                <p className="mt-1 text-sm text-slate-600">{selectedAssignment.title}</p>
              </div>
              <button type="button" onClick={() => setSelectedAssignment(null)} aria-label="Close submissions" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>

            {submissionError && <p role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{submissionError}</p>}
            {!submissionError && submissionData && (
              <>
                <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">
                      {submissionData.submittedCount} / {submissionData.totalCount} submitted
                    </p>
                    <p className="text-xs text-slate-600">
                      {submissionData.onTimeCount} on time · {submissionData.lateCount} late
                    </p>
                  </div>
                  <div role="progressbar" aria-label="Submission progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={submissionData.totalCount ? (submissionData.submittedCount / submissionData.totalCount) * 100 : 0} className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
                    <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${submissionData.totalCount ? (submissionData.submittedCount / submissionData.totalCount) * 100 : 0}%` }} />
                  </div>
                </div>

                <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div role="tablist" aria-label="Submission status" className="flex gap-2">
                    {[
                      { id: 'SUBMITTED', label: 'Submitted', count: submissionData.submittedCount },
                      { id: 'NOT_SUBMITTED', label: 'Not submitted', count: submissionData.notSubmitted.length }
                    ].map((tab) => (
                      <button key={tab.id} type="button" role="tab" aria-selected={submissionTab === tab.id} onClick={() => setSubmissionTab(tab.id)} className={`rounded-lg border px-3 py-2 text-sm font-medium ${submissionTab === tab.id ? 'border-blue-900 bg-blue-900 text-white' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}>
                        {tab.label} <span className="ml-1 text-xs">{tab.count}</span>
                      </button>
                    ))}
                  </div>
                  <label className="relative block w-full sm:max-w-xs">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input type="search" value={submissionSearch} onChange={(event) => setSubmissionSearch(event.target.value)} placeholder="Search name or USN" aria-label="Search submissions by name or USN" className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-800" />
                  </label>
                </div>

                <div role="tabpanel" className="mt-4 space-y-3">
                  {loadingSubmissions ? (
                    <div role="status" aria-live="polite" className="rounded-lg border border-slate-200 p-8 text-center text-sm text-slate-500">Loading submissions...</div>
                  ) : submissionTab === 'SUBMITTED' ? (
                    visibleSubmissions.length === 0 ? (
                      <p className="rounded-lg border border-slate-200 p-8 text-center text-sm text-slate-500">
                        {submissionData.submittedCount === 0 && !submissionSearch ? 'No submissions yet.' : 'No submissions match your search.'}
                      </p>
                    ) : visibleSubmissions.map((submission) => (
                      <article key={submission.studentId} className="rounded-lg border border-slate-200 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-semibold text-slate-900">{submission.name}</h3>
                            <p className="mt-0.5 text-xs text-slate-500">{submission.usn} · Submitted {submission.submittedAt ? new Date(submission.submittedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : 'date unavailable'}</p>
                          </div>
                          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${submission.status === 'LATE' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>{submission.status === 'LATE' ? 'Late' : 'On time'}</span>
                        </div>
                        <div className="mt-3 space-y-1 text-sm text-slate-700">
                          {submission.text && <p className="whitespace-pre-wrap break-words">{submission.text}</p>}
                          {submission.fileName && <p className="font-medium">File: {submission.fileName}</p>}
                          {!submission.text && !submission.fileName && <p className="text-slate-500">No submission text or file provided.</p>}
                        </div>
                      </article>
                    ))
                  ) : visibleNotSubmitted.length === 0 ? (
                    <p className="rounded-lg border border-slate-200 p-8 text-center text-sm text-slate-500">
                      {submissionData.notSubmitted.length === 0 && !submissionSearch ? 'All students have submitted.' : 'No students match your search.'}
                    </p>
                  ) : visibleNotSubmitted.map((student) => (
                    <div key={student.studentId} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-4 py-3">
                      <p className="text-sm font-semibold text-slate-900">{student.name}</p>
                      <p className="text-xs text-slate-500">{student.usn}</p>
                    </div>
                  ))}
                </div>
              </>
            )}
            {loadingSubmissions && !submissionData && (
              <div role="status" aria-live="polite" className="mt-5 rounded-lg border border-slate-200 p-8 text-center text-sm text-slate-500">Loading submissions...</div>
            )}
          </section>
        </div>
      )}
      {toast && <div role={toastIsError ? 'alert' : 'status'} className={`fixed bottom-5 right-5 z-[60] max-w-[calc(100vw-2.5rem)] rounded-lg px-4 py-3 text-sm font-medium text-white shadow-lg ${toastIsError ? 'bg-rose-700' : 'bg-emerald-700'}`}>{toast}</div>}
    </div>
  );
}