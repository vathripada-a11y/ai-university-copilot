import React, { useEffect, useState } from 'react';
import PageHeader from '../../components/PageHeader';
import StatusBadge from '../../components/StatusBadge';
import { getFacultyNoticeAudiences, getMyNotices, publishFacultyNotice } from '../../api/notices';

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
      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900">Publish notice</h2>
          <p className="mt-1 text-sm text-slate-500">Faculty can publish to their own sections only.</p>
        </div>
        {loading ? (
          <div role="status" aria-live="polite" className="py-4 text-sm text-slate-500">Loading your publishing options...</div>
        ) : audiences.length === 0 ? (
          <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">No section audience is available for your account.</div>
        ) : (
          <form onSubmit={handlePublish} className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">Title
              <input required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-800" />
            </label>
            <label className="block text-sm font-medium text-slate-700">Audience
              <select required value={form.audience} onChange={(event) => setForm({ ...form, audience: event.target.value })} className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-800">
                {audiences.map((audience) => <option key={audience.value} value={audience.value}>{audience.label}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700 md:col-span-2">Body
              <textarea required rows={4} value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} className="mt-1.5 block w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-800" />
            </label>
            {formError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 md:col-span-2">{formError}</p>}
            <div className="md:col-span-2 md:flex md:justify-end">
              <button type="submit" disabled={publishing} className="w-full rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 md:w-auto">{publishing ? 'Publishing...' : 'Publish notice'}</button>
            </div>
          </form>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-bold text-slate-900">Notices visible to faculty</h2>
        {loading ? (
          <div role="status" aria-live="polite" className="rounded-xl border border-slate-200 bg-white p-8 text-center">
            <div aria-hidden="true" className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-blue-900 border-t-transparent" />
            <p className="mt-2 text-xs font-medium text-slate-500">Loading notices...</p>
          </div>
        ) : notices.length === 0 && !error ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">There are no notices addressed to faculty or your sections.</div>
        ) : !error && (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {notices.map((notice) => (
              <article key={notice.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="min-w-0 flex-1 font-semibold text-slate-900">{notice.title}</h3>
                  <StatusBadge status={notice.audience} />
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{notice.content}</p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span>Published by {notice.publishedBy}</span>
                  <span>{formatDate(notice.publishedDate)}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      {toast && <div role={toastIsError ? 'alert' : 'status'} className={`fixed bottom-5 right-5 z-[60] max-w-[calc(100vw-2.5rem)] rounded-lg px-4 py-3 text-sm font-medium text-white shadow-lg ${toastIsError ? 'bg-rose-700' : 'bg-emerald-700'}`}>{toast}</div>}
    </div>
  );
}