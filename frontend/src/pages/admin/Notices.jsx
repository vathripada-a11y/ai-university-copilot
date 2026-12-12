import React, { useEffect, useState } from 'react';
import { BellPlus, Pencil, Plus, Trash2, X } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import StatusBadge from '../../components/StatusBadge';
import useDialogFocus from '../../hooks/useDialogFocus';
import { deleteAdminNotice, getAllNotices, saveAdminNotice } from '../../api/notices';

const AUDIENCES = ['ALL', 'STUDENTS', 'FACULTY', 'SECTION A'];
const emptyForm = { title: '', content: '', audience: 'ALL' };

const formatDate = (date) => new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric'
});

export default function Notices() {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [showEditor, setShowEditor] = useState(false);
  const [editingId, setEditingId] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const editorDialogRef = useDialogFocus(showEditor, () => {
    if (!saving) setShowEditor(false);
  });

  const loadNotices = async () => {
    setError('');
    try {
      setNotices(await getAllNotices());
    } catch (err) {
      console.error('Failed to load admin notices:', err);
      setError(err.message || 'Notices could not be loaded.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotices();
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = window.setTimeout(() => setToast(''), 3500);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const openCreate = () => {
    setEditingId('');
    setForm(emptyForm);
    setFormError('');
    setActionError('');
    setShowEditor(true);
  };

  const openEdit = (notice) => {
    setEditingId(notice.id);
    setForm({ title: notice.title, content: notice.content, audience: notice.audience });
    setFormError('');
    setActionError('');
    setShowEditor(true);
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      await saveAdminNotice(editingId, form);
      await loadNotices();
      setShowEditor(false);
      setToast(editingId ? 'Notice updated.' : 'Notice published.');
    } catch (err) {
      setFormError(err.message || 'The notice could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (notice) => {
    if (!window.confirm(`Delete the notice "${notice.title}"? This cannot be undone.`)) return;
    setActionError('');
    try {
      await deleteAdminNotice(notice.id);
      setNotices((current) => current.filter((item) => String(item.id) !== String(notice.id)));
      setToast('Notice deleted.');
    } catch (err) {
      setActionError(err.message || 'The notice could not be deleted.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notices"
        description="Publish and manage campus announcements for their intended audiences."
        action={
          <button type="button" onClick={openCreate} className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">
            <Plus className="h-4 w-4" /> Publish notice
          </button>
        }
      />
      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
      {actionError && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{actionError}</div>}

      {loading ? (
        <div role="status" aria-live="polite" className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <div aria-hidden="true" className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-blue-900 border-t-transparent" />
          <p className="mt-2 text-xs font-medium text-slate-500">Loading notices...</p>
        </div>
      ) : notices.length === 0 && !error ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <BellPlus className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-2 text-sm text-slate-500">No notices have been published.</p>
        </div>
      ) : !error && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {notices.map((notice) => (
            <article key={notice.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h2 className="break-words font-bold text-slate-900">{notice.title}</h2>
                  <p className="mt-1 text-xs text-slate-500">Published by {notice.publishedBy} · {formatDate(notice.publishedDate)}</p>
                </div>
                <StatusBadge status={notice.audience} />
              </div>
              <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-600">{notice.content}</p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <StatusBadge status={notice.priority} />
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => openEdit(notice)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-900">
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button type="button" onClick={() => handleDelete(notice)} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50">
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {showEditor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setShowEditor(false); }}>
          <section ref={editorDialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="notice-dialog-title" className="my-auto max-h-[calc(100vh-2rem)] w-full max-w-xl overflow-y-auto rounded-xl bg-white p-5 shadow-xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="notice-dialog-title" className="text-lg font-bold text-slate-900">{editingId ? 'Edit notice' : 'Publish notice'}</h2>
                <p className="mt-1 text-sm text-slate-600">Choose who should receive this announcement.</p>
              </div>
              <button type="button" onClick={() => setShowEditor(false)} disabled={saving} aria-label="Close notice dialog" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <label className="block text-sm font-medium text-slate-700">Title
                <input data-dialog-autofocus required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-800" />
              </label>
              <label className="block text-sm font-medium text-slate-700">Audience
                <select required value={form.audience} onChange={(event) => setForm({ ...form, audience: event.target.value })} className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-800">
                  {AUDIENCES.map((audience) => <option key={audience} value={audience}>{audience === 'SECTION A' ? 'Section A' : audience[0] + audience.slice(1).toLowerCase()}</option>)}
                </select>
              </label>
              <label className="block text-sm font-medium text-slate-700">Content
                <textarea required rows={5} value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} className="mt-1.5 block w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-800" />
              </label>
              {formError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{formError}</p>}
              <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => setShowEditor(false)} disabled={saving} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
                <button type="submit" disabled={saving} className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60">{saving ? 'Saving...' : editingId ? 'Save changes' : 'Publish notice'}</button>
              </div>
            </form>
          </section>
        </div>
      )}
      {toast && <div role="status" className="fixed bottom-5 right-5 z-[60] max-w-[calc(100vw-2.5rem)] rounded-lg bg-emerald-700 px-4 py-3 text-sm font-medium text-white shadow-lg">{toast}</div>}
    </div>
  );
}
