import React, { useEffect, useState } from 'react';
import { CalendarDays, FileText, X } from 'lucide-react';
import ErrorState from '../../components/ErrorState';
import PageHeader from '../../components/PageHeader';
import StatusBadge from '../../components/StatusBadge';
import useDialogFocus from '../../hooks/useDialogFocus';
import { getMyAssignments, submitAssignment } from '../../api/assignments';
import Button from '../../components/Button';
import Card from '../../components/Card';
import EmptyState from '../../components/EmptyState';
import Input from '../../components/Input';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import Modal from '../../components/Modal';
import Tabs from '../../components/Tabs';

const TABS = [
  { id: 'PENDING', label: 'Pending' },
  { id: 'SUBMITTED', label: 'Submitted' },
  { id: 'OVERDUE', label: 'Overdue' }
];

const formatDate = (date) => new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric'
});

export default function StudentAssignments() {
  const [assignmentData, setAssignmentData] = useState(null);
  const [activeTab, setActiveTab] = useState('PENDING');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [submissionText, setSubmissionText] = useState('');
  const [fileName, setFileName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [toast, setToast] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const submissionDialogRef = useDialogFocus(Boolean(selectedAssignment), () => {
    if (!isSubmitting) setSelectedAssignment(null);
  });

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError('');
    getMyAssignments()
      .then((data) => {
        if (isMounted) setAssignmentData(data);
      })
      .catch((err) => {
        console.error('Failed to load student assignments:', err);
        if (isMounted) setError('Your assignments could not be loaded. Please try again later.');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [retryCount]);

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = window.setTimeout(() => setToast(''), 3500);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader title="My Assignments" description="Review deadlines and submit your coursework." />
        <ErrorState message={error} onRetry={() => setRetryCount((count) => count + 1)} />
      </div>
    );
  }

  const assignments = assignmentData?.assignments || [];
  const counts = {
    PENDING: assignmentData?.pendingCount || 0,
    SUBMITTED: assignmentData?.submittedCount || 0,
    OVERDUE: assignmentData?.overdueCount || 0
  };
  const visibleAssignments = assignments.filter((assignment) => (
    activeTab === 'SUBMITTED'
      ? ['SUBMITTED', 'LATE'].includes(assignment.status)
      : assignment.status === activeTab
  ));

  const openSubmitDialog = (assignment) => {
    setSelectedAssignment(assignment);
    setSubmissionText('');
    setFileName('');
    setSubmitError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!selectedAssignment || isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError('');
    try {
      const result = await submitAssignment(selectedAssignment.id, {
        text: submissionText,
        fileName
      });
      const updatedData = await getMyAssignments();
      setAssignmentData(updatedData);
      setActiveTab('SUBMITTED');
      setSelectedAssignment(null);
      setToast(result.status === 'LATE' ? 'Assignment submitted late.' : 'Assignment submitted successfully.');
    } catch (err) {
      console.error('Failed to submit assignment:', err);
      setSubmitError(err.message || 'The assignment could not be submitted. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Assignments"
        description="Review deadlines and submit your coursework."
      />

      <Tabs
        items={TABS.map((tab) => ({ ...tab, count: counts[tab.id] }))}
        activeId={activeTab}
        onChange={setActiveTab}
        label="Assignment status"
        idPrefix="assignment-tab"
      />

      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : visibleAssignments.length === 0 ? (
        <EmptyState
          title={`No ${activeTab.toLowerCase()} assignments`}
          message={`No ${activeTab.toLowerCase()} assignments.`}
        />
      ) : (
        <div role="tabpanel" aria-labelledby={`assignment-tab-${activeTab}`} className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {visibleAssignments.map((assignment) => (
            <Card as="article" key={assignment.id} className="flex flex-col">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-blue-800">{assignment.subject} · {assignment.code}</p>
                  <h2 className="mt-1 text-base font-bold text-slate-900">{assignment.title}</h2>
                </div>
                <StatusBadge
                  status={assignment.status}
                  label={assignment.status === 'LATE' ? 'Late' : undefined}
                />
              </div>
              <p className="mt-3 flex-1 text-sm leading-6 text-slate-600">{assignment.description}</p>
              <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <span className="inline-flex items-center gap-2 text-xs text-slate-500">
                  <CalendarDays className="h-4 w-4" />
                  Due {formatDate(assignment.dueDate)}
                </span>
                {['PENDING', 'OVERDUE'].includes(assignment.status) && (
                  <Button
                    onClick={() => openSubmitDialog(assignment)}
                    size="sm"
                  >
                    Submit
                  </Button>
                )}
              </div>
              {assignment.status === 'LATE' && (
                <p className="mt-3 text-xs text-orange-700">
                  Submitted text/file: {assignment.fileName || (assignment.submissionText ? 'Text response' : 'Not specified')}
                </p>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(selectedAssignment)}
        onClose={() => setSelectedAssignment(null)}
        dialogRef={submissionDialogRef}
        labelledBy="submission-dialog-title"
        size="lg"
        closeDisabled={isSubmitting}
      >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="submission-dialog-title" className="text-lg font-bold text-slate-900">Submit assignment</h2>
                <p className="mt-1 text-sm text-slate-600">{selectedAssignment?.title}</p>
              </div>
              <Button
                onClick={() => setSelectedAssignment(null)}
                disabled={isSubmitting}
                aria-label="Close submission dialog"
                variant="ghost"
                size="sm"
                className="h-auto w-auto rounded-[12px] p-2 text-[var(--text-muted)]"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <label className="block text-sm font-medium text-slate-700">
                Submission text
                <Input
                  as="textarea"
                  data-dialog-autofocus
                  value={submissionText}
                  onChange={(event) => setSubmissionText(event.target.value)}
                  rows={5}
                  disabled={isSubmitting}
                  placeholder="Write your response..."
                  variant="form"
                  inputClassName="mt-1.5 resize-y"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                File name <span className="font-normal text-slate-500">(optional; no file is uploaded)</span>
                <Input
                  icon={FileText}
                  variant="form"
                  className="mt-1.5"
                    type="text"
                    value={fileName}
                    onChange={(event) => setFileName(event.target.value)}
                    disabled={isSubmitting}
                    placeholder="e.g. assignment.pdf"
                  />
              </label>
              {submitError && (
                <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                  {submitError}
                </p>
              )}
              <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                <Button
                  onClick={() => setSelectedAssignment(null)}
                  disabled={isSubmitting}
                  variant="ghost"
                  className="border border-slate-300 bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--bg)]"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Submitting...' : 'Submit assignment'}
                </Button>
              </div>
            </form>
      </Modal>

      {toast && (
        <div role="status" className="fixed bottom-5 right-5 z-[60] rounded-lg bg-emerald-700 px-4 py-3 text-sm font-medium text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
