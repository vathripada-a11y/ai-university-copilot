import React, { useEffect, useState } from 'react';
import PageHeader from '../../components/PageHeader';
import StatusBadge from '../../components/StatusBadge';
import { getFacultyNoticeAudiences, getMyNotices, publishFacultyNotice } from '../../api/notices';
import Button from '../../components/Button';
import Card from '../../components/Card';
import EmptyState from '../../components/EmptyState';
import Input from '../../components/Input';
import LoadingSkeleton from '../../components/LoadingSkeleton';

const formatDate = (date) => new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric'
});

export default function FacultyNotices() {
  const [notices, setNotices] = useState([]);
  const [audiences, setAudiences] = useState([]);
  const [form, setForm] = useState({ title: '', body: '', audience: '' });
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [toast, setToast] = useState('');
  const [toastIsError, setToastIsError] = useState(false);

  useEffect(() => {
    let isMounted = true;
    Promise.all([getMyNotices(), getFacultyNoticeAudiences()])
      .then(([items, sectionAudiences]) => {
        if (isMounted) setNotices(items);
        if (isMounted) {
          setAudiences(sectionAudiences);
          setForm((current) => ({ ...current, audience: current.audience || sectionAudiences[0]?.value || '' }));
        }
      })
      .catch((err) => {
        console.error('Failed to load faculty notices:', err);
        if (isMounted) setError('Notices could not be loaded. Please try again later.');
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

  const handlePublish = async (event) => {
    event.preventDefault();
    setPublishing(true);
    setFormError('');
    try {
      await publishFacultyNotice(form);
      setNotices(await getMyNotices());
      setForm({ title: '', body: '', audience: audiences[0]?.value || '' });
      setToastIsError(false);
      setToast('Notice published successfully.');
    } catch (err) {
      setFormError(err.message || 'The notice could not be published.');
      setToastIsError(true);
      setToast(err.message || 'The notice could not be published.');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Notices" description="Review notices and publish updates to your sections." />
      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
      <Card padding="sm" className="sm:p-5">
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900">Publish notice</h2>
          <p className="mt-1 text-sm text-slate-500">Faculty can publish to their own sections only.</p>
        </div>
        {loading ? (
          <LoadingSkeleton rows={2} />
        ) : audiences.length === 0 ? (
          <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">No section audience is available for your account.</div>
        ) : (
          <form onSubmit={handlePublish} className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">Title
              <Input required variant="form" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} inputClassName="mt-1.5" />
            </label>
            <label className="block text-sm font-medium text-slate-700">Audience
              <Input as="select" required variant="form" value={form.audience} onChange={(event) => setForm({ ...form, audience: event.target.value })} inputClassName="mt-1.5">
                {audiences.map((audience) => <option key={audience.value} value={audience.value}>{audience.label}</option>)}
              </Input>
            </label>
            <label className="block text-sm font-medium text-slate-700 md:col-span-2">Body
              <Input as="textarea" required rows={4} variant="form" value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} inputClassName="mt-1.5 resize-y" />
            </label>
            {formError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 md:col-span-2">{formError}</p>}
            <div className="md:col-span-2 md:flex md:justify-end">
              <Button type="submit" disabled={publishing} className="w-full md:w-auto">{publishing ? 'Publishing...' : 'Publish notice'}</Button>
            </div>
          </form>
        )}
      </Card>

      <section className="space-y-3">
        <h2 className="text-sm font-bold text-slate-900">Notices visible to faculty</h2>
        {loading ? (
          <LoadingSkeleton rows={3} />
        ) : notices.length === 0 && !error ? (
          <EmptyState title="No faculty notices" message="There are no notices addressed to faculty or your sections." />
        ) : !error && (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {notices.map((notice) => (
              <Card as="article" key={notice.id} padding="sm">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="min-w-0 flex-1 font-semibold text-slate-900">{notice.title}</h3>
                  <StatusBadge status={notice.audience} />
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{notice.content}</p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span>Published by {notice.publishedBy}</span>
                  <span>{formatDate(notice.publishedDate)}</span>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
      {toast && <div role={toastIsError ? 'alert' : 'status'} className={`fixed bottom-5 right-5 z-[60] max-w-[calc(100vw-2.5rem)] rounded-lg px-4 py-3 text-sm font-medium text-white shadow-lg ${toastIsError ? 'bg-rose-700' : 'bg-emerald-700'}`}>{toast}</div>}
    </div>
  );
}