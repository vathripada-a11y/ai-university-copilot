import React, { useEffect, useMemo, useState } from 'react';
import { CalendarPlus, MapPin, Pencil, Plus, Trash2, UserRound, X } from 'lucide-react';
import DataTable from '../../components/DataTable';
import PageHeader from '../../components/PageHeader';
import useDialogFocus from '../../hooks/useDialogFocus';
import { createAdminTimetableSlot, deleteAdminTimetableSlot, getAdminTimetable, updateAdminTimetableSlot } from '../../api/timetable';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import Modal from '../../components/Modal';
import Tabs from '../../components/Tabs';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const emptyForm = { day: 'Monday', subjectId: '', facultyId: '', room: '', startTime: '09:00', endTime: '10:00' };

export default function TimetableManagement() {
  const [timetable, setTimetable] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [selectedDay, setSelectedDay] = useState(() => {
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    return DAYS.includes(today) ? today : 'Monday';
  });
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

  const loadTimetable = async () => {
    setError('');
    try {
      const result = await getAdminTimetable();
      setTimetable(result.timetable);
      setSubjects(result.subjects);
      setFaculty(result.faculty);
    } catch (err) {
      console.error('Failed to load admin timetable:', err);
      setError(err.message || 'The timetable could not be loaded.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTimetable();
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = window.setTimeout(() => setToast(''), 3500);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const daySlots = useMemo(() => timetable
    .filter((slot) => slot.day === selectedDay)
    .sort((first, second) => first.startTime.localeCompare(second.startTime)), [timetable, selectedDay]);

  const openAdd = () => {
    setEditingId('');
    setForm({ ...emptyForm, day: selectedDay, subjectId: subjects[0]?.id || '', facultyId: faculty[0]?.id || '' });
    setFormError('');
    setActionError('');
    setShowEditor(true);
  };

  const openEdit = (slot) => {
    setEditingId(slot.id);
    setForm({
      day: slot.day,
      subjectId: subjects.find((subject) => subject.code === slot.code)?.id || subjects[0]?.id || '',
      facultyId: slot.facultyId || faculty[0]?.id || '',
      room: slot.room,
      startTime: slot.startTime,
      endTime: slot.endTime
    });
    setFormError('');
    setActionError('');
    setShowEditor(true);
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      if (form.endTime <= form.startTime) throw new Error('End time must be after start time.');
      if (editingId) await updateAdminTimetableSlot(editingId, form);
      else await createAdminTimetableSlot(form);
      await loadTimetable();
      setSelectedDay(form.day);
      setShowEditor(false);
      setToast(editingId ? 'Timetable slot updated.' : 'Timetable slot added.');
    } catch (err) {
      setFormError(err.message || 'The timetable slot could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (slot) => {
    if (!window.confirm(`Remove ${slot.subject} from ${slot.day} at ${slot.time}?`)) return;
    setActionError('');
    try {
      await deleteAdminTimetableSlot(slot.id);
      setTimetable((current) => current.filter((item) => item.id !== slot.id));
      setToast('Timetable slot removed.');
    } catch (err) {
      setActionError(err.message || 'The timetable slot could not be removed.');
    }
  };

  const columns = [
    { header: 'Time', render: (slot) => `${slot.startTime} – ${slot.endTime}` },
    {
      header: 'Subject',
      render: (slot, rowIdx) => (
        <Card padding="sm" className={`min-w-40 whitespace-normal ${[
          'bg-[var(--pastel-pink)]',
          'bg-[var(--pastel-beige)]',
          'bg-[var(--pastel-periwinkle)]',
          'bg-[var(--pastel-sage)]',
          'bg-[var(--pastel-lavender)]'
        ][rowIdx % 5]}`}>
          <p className="font-semibold text-slate-900">{slot.subject}</p>
          <p className="text-xs text-slate-500">{slot.code}</p>
        </Card>
      )
    },
    {
      header: 'Faculty',
      render: (slot) => <span className="inline-flex items-center gap-2"><UserRound className="h-4 w-4 text-[var(--text-muted)]" />{slot.faculty}</span>
    },
    {
      header: 'Room',
      render: (slot) => <span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4 text-[var(--text-muted)]" />{slot.room}</span>
    },
    {
      header: 'Actions',
      render: (slot) => (
        <div className="flex items-center gap-2">
          <Button type="button" onClick={() => openEdit(slot)} aria-label={`Edit ${slot.subject}`} variant="ghost" size="sm" className="h-auto w-auto rounded-[12px] border border-slate-200 p-2 text-slate-600 hover:bg-[var(--primary-soft)] hover:text-[var(--primary)]">
            <Pencil className="h-4 w-4" />
          </Button>
          <Button type="button" onClick={() => handleDelete(slot)} aria-label={`Remove ${slot.subject}`} variant="ghost" size="sm" className="h-auto w-auto rounded-[12px] border border-rose-200 p-2 text-rose-700 hover:bg-rose-50">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Timetable Management"
        description="Manage Section A timetable slots. Changes are shared with student and faculty schedules."
        action={
          <Button type="button" onClick={openAdd} disabled={loading || subjects.length === 0 || faculty.length === 0}>
            <Plus className="h-4 w-4" /> Add slot
          </Button>
        }
      />
      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
      {actionError && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{actionError}</div>}

      <Tabs
        items={DAYS.map((day) => ({ id: day, label: day }))}
        activeId={selectedDay}
        onChange={setSelectedDay}
        label="Timetable day"
        idPrefix="admin-day-tab"
        layout="grid"
      />

      {!error && (
        <section role="tabpanel" aria-labelledby={`admin-day-tab-${selectedDay}`} className="space-y-3">
          <h2 className="text-sm font-bold text-slate-900">{selectedDay} slots</h2>
          <DataTable
            columns={columns}
            data={daySlots}
            isLoading={loading}
            emptyMessage={`No timetable slots are scheduled for ${selectedDay}.`}
            keyExtractor={(slot) => slot.id}
          />
        </section>
      )}

      <Modal
        open={showEditor}
        onClose={() => setShowEditor(false)}
        dialogRef={editorDialogRef}
        labelledBy="slot-dialog-title"
        closeDisabled={saving}
      >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="slot-dialog-title" className="flex items-center gap-2 text-lg font-bold text-slate-900"><CalendarPlus className="h-5 w-5 text-blue-900" />{editingId ? 'Edit timetable slot' : 'Add timetable slot'}</h2>
                <p className="mt-1 text-sm text-slate-600">Set the subject, faculty, room, and class time.</p>
              </div>
              <Button type="button" onClick={() => setShowEditor(false)} disabled={saving} aria-label="Close timetable dialog" variant="ghost" size="sm" className="h-auto w-auto rounded-[12px] p-2 text-[var(--text-muted)]"><X className="h-5 w-5" /></Button>
            </div>
            <form onSubmit={handleSave} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700">Day
                <Input as="select" data-dialog-autofocus required variant="form" value={form.day} onChange={(event) => setForm({ ...form, day: event.target.value })} inputClassName="mt-1.5">
                  {DAYS.map((day) => <option key={day} value={day}>{day}</option>)}
                </Input>
              </label>
              <label className="block text-sm font-medium text-slate-700">Subject
                <Input as="select" required variant="form" value={form.subjectId} onChange={(event) => setForm({ ...form, subjectId: event.target.value })} inputClassName="mt-1.5">
                  {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
                </Input>
              </label>
              <label className="block text-sm font-medium text-slate-700 sm:col-span-2">Faculty
                <Input as="select" required variant="form" value={form.facultyId} onChange={(event) => setForm({ ...form, facultyId: event.target.value })} inputClassName="mt-1.5">
                  {faculty.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
                </Input>
              </label>
              <label className="block text-sm font-medium text-slate-700 sm:col-span-2">Room
                <Input required variant="form" value={form.room} onChange={(event) => setForm({ ...form, room: event.target.value })} inputClassName="mt-1.5" />
              </label>
              <label className="block text-sm font-medium text-slate-700">Start time
                <Input required type="time" variant="form" value={form.startTime} onChange={(event) => setForm({ ...form, startTime: event.target.value })} inputClassName="mt-1.5" />
              </label>
              <label className="block text-sm font-medium text-slate-700">End time
                <Input required type="time" variant="form" value={form.endTime} onChange={(event) => setForm({ ...form, endTime: event.target.value })} inputClassName="mt-1.5" />
              </label>
              {formError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 sm:col-span-2">{formError}</p>}
              <div className="flex flex-col-reverse gap-2 pt-1 sm:col-span-2 sm:flex-row sm:justify-end">
                <Button type="button" onClick={() => setShowEditor(false)} disabled={saving} variant="ghost" className="border border-slate-300 bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--bg)]">Cancel</Button>
                <Button type="submit" disabled={saving}>{saving ? 'Saving...' : editingId ? 'Save changes' : 'Add slot'}</Button>
              </div>
            </form>
      </Modal>
      {toast && <div role="status" className="fixed bottom-5 right-5 z-[60] max-w-[calc(100vw-2.5rem)] rounded-lg bg-emerald-700 px-4 py-3 text-sm font-medium text-white shadow-lg">{toast}</div>}
    </div>
  );
}
