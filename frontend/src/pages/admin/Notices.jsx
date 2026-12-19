import React, { useEffect, useState } from 'react';
import { BellPlus, Pencil, Plus, Trash2, X } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import StatusBadge from '../../components/StatusBadge';
import useDialogFocus from '../../hooks/useDialogFocus';
import { deleteAdminNotice, getAllNotices, saveAdminNotice } from '../../api/notices';
import Button from '../../components/Button';
import Card from '../../components/Card';
import EmptyState from '../../components/EmptyState';
import Input from '../../components/Input';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import Modal from '../../components/Modal';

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
          <Button type="button" onClick={openCreate}>
            <Plus className="h-4 w-4" /> Publish notice
          </Button>
        }
      />
      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
      {actionError && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{actionError}</div>}

      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : notices.length === 0 && !error ? (
        <EmptyState title="No notices published" message="No notices have been published." icon={BellPlus} />
      ) : !error && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {notices.map((notice) => (
            <Card as="article" key={notice.id} padding="sm" className="sm:p-5">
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
                  <Button type="button" onClick={() => openEdit(notice)} variant="ghost" size="sm" className="border border-slate-200 text-slate-700 hover:bg-[var(--primary-soft)] hover:text-[var(--primary)]">
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </Button>
                  <Button type="button" onClick={() => handleDelete(notice)} variant="ghost" size="sm" className="border border-rose-200 text-rose-700 hover:bg-rose-50">
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={showEditor}
        onClose={() => setShowEditor(false)}
        dialogRef={editorDialogRef}
        labelledBy="notice-dialog-title"
        closeDisabled={saving}
      >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="notice-dialog-title" className="text-lg font-bold text-slate-900">{editingId ? 'Edit notice' : 'Publish notice'}</h2>
                <p className="mt-1 text-sm text-slate-600">Choose who should receive this announcement.</p>
              </div>
              <Button type="button" onClick={() => setShowEditor(false)} disabled={saving} aria-label="Close notice dialog" variant="ghost" size="sm" className="h-auto w-auto rounded-[12px] p-2 text-[var(--text-muted)]"><X className="h-5 w-5" /></Button>
            </div>
            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <label className="block text-sm font-medium text-slate-700">Title
                <Input data-dialog-autofocus required variant="form" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} inputClassName="mt-1.5" />
              </label>
              <label className="block text-sm font-medium text-slate-700">Audience
                <Input as="select" required variant="form" value={form.audience} onChange={(event) => setForm({ ...form, audience: event.target.value })} inputClassName="mt-1.5">
                  {AUDIENCES.map((audience) => <option key={audience} value={audience}>{audience === 'SECTION A' ? 'Section A' : audience[0] + audience.slice(1).toLowerCase()}</option>)}
                </Input>
              </label>
              <label className="block text-sm font-medium text-slate-700">Content
                <Input as="textarea" required rows={5} variant="form" value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} inputClassName="mt-1.5 resize-y" />
              </label>
              {formError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{formError}</p>}
              <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                <Button type="button" onClick={() => setShowEditor(false)} disabled={saving} variant="ghost" className="border border-slate-300 bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--bg)]">Cancel</Button>
                <Button type="submit" disabled={saving}>{saving ? 'Saving...' : editingId ? 'Save changes' : 'Publish notice'}</Button>
              </div>
            </form>
      </Modal>
      {toast && <div role="status" className="fixed bottom-5 right-5 z-[60] max-w-[calc(100vw-2.5rem)] rounded-lg bg-emerald-700 px-4 py-3 text-sm font-medium text-white shadow-lg">{toast}</div>}
    </div>
  );
}
