import React, { useEffect, useState } from 'react';
import { MapPin, Users } from 'lucide-react';
import DataTable from '../../components/DataTable';
import PageHeader from '../../components/PageHeader';
import { getMyTimetable } from '../../api/timetable';
import { endOfDayLocal, todayISO } from '../../utils/dates';
import Card from '../../components/Card';
import Tabs from '../../components/Tabs';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function TeachingTimetable() {
  const [timetable, setTimetable] = useState([]);
  const [selectedDay, setSelectedDay] = useState(() => {
    const weekday = endOfDayLocal(todayISO()).getDay();
    return DAYS[weekday === 0 ? 0 : weekday - 1] || 'Monday';
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;
    getMyTimetable()
      .then((slots) => {
        if (isMounted) setTimetable(slots);
      })
      .catch((err) => {
        console.error('Failed to load faculty timetable:', err);
        if (isMounted) setError(err.message || 'Your timetable could not be loaded. Please try again later.');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const daySlots = timetable.filter((slot) => slot.day === selectedDay);
  const columns = [
    { header: 'Time', accessor: 'time' },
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
      header: 'Section',
      render: () => (
        <span className="inline-flex items-center gap-2">
          <Users className="h-4 w-4 text-[var(--text-muted)]" />
          ISE 5th Sem - Section A
        </span>
      )
    },
    {
      header: 'Room',
      render: (slot) => (
        <span className="inline-flex items-center gap-2">
          <MapPin className="h-4 w-4 text-[var(--text-muted)]" />
          {slot.room}
        </span>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="My Teaching Timetable" description="Review your assigned classes by day." />
      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
      <Tabs
        items={DAYS.map((day) => ({ id: day, label: day }))}
        activeId={selectedDay}
        onChange={setSelectedDay}
        label="Timetable day"
        idPrefix="faculty-day-tab"
        layout="grid"
      />
      <section role="tabpanel" aria-labelledby={`faculty-day-tab-${selectedDay}`} className="space-y-3">
        <h2 className="text-sm font-bold text-slate-900">{selectedDay} classes</h2>
        {!error && <DataTable columns={columns} data={daySlots} isLoading={loading} emptyMessage={`No classes assigned for ${selectedDay}.`} keyExtractor={(slot) => slot.id} />}
      </section>
    </div>
  );
}