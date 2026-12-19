import React, { useEffect, useState } from 'react';
import { MapPin, UserRound } from 'lucide-react';
import DataTable from '../../components/DataTable';
import ErrorState from '../../components/ErrorState';
import PageHeader from '../../components/PageHeader';
import { getMyTimetable } from '../../api/timetable';
import Tabs from '../../components/Tabs';
import Card from '../../components/Card';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const getInitialDay = () => {
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  return DAYS.includes(today) ? today : 'Monday';
};

export default function StudentTimetable() {
  const [timetable, setTimetable] = useState([]);
  const [selectedDay, setSelectedDay] = useState(getInitialDay);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError('');
    getMyTimetable()
      .then((slots) => {
        if (isMounted) setTimetable(slots);
      })
      .catch((err) => {
        console.error('Failed to load student timetable:', err);
        if (isMounted) setError('The timetable could not be loaded. Please try again later.');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [retryCount]);

  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader title="Section A Timetable" description="Browse your weekly class schedule by day." />
        <ErrorState message={error} onRetry={() => setRetryCount((count) => count + 1)} />
      </div>
    );
  }

  const daySlots = timetable.filter((slot) => slot.day === selectedDay);
  const columns = [
    { header: 'Time', accessor: 'time' },
    {
      header: 'Subject',
      render: (slot, rowIdx) => (
        <Card padding="sm" className={`rounded-[14px] ${[
          'bg-[var(--pastel-pink)]',
          'bg-[var(--pastel-beige)]',
          'bg-[var(--pastel-periwinkle)]',
          'bg-[var(--pastel-sage)]',
          'bg-[var(--pastel-lavender)]'
        ][rowIdx % 5        ]}`}>
          <p className="font-semibold text-slate-900">{slot.subject}</p>
          <p className="text-xs text-slate-500">{slot.code}</p>
        </Card>
      )
    },
    {
      header: 'Faculty',
      render: (slot) => (
        <span className="inline-flex items-center gap-2">
          <UserRound className="h-4 w-4 text-[var(--text-muted)]" />
          {slot.faculty}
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
      <PageHeader
        title="Section A Timetable"
        description="Browse your weekly class schedule by day."
      />

      <Tabs
        items={DAYS.map((day) => ({ id: day, label: day }))}
        activeId={selectedDay}
        onChange={setSelectedDay}
        label="Timetable day"
        idPrefix="day-tab"
        layout="grid"
      />

      <div role="tabpanel" aria-labelledby={`day-tab-${selectedDay}`} className="space-y-3">
        <h2 className="text-sm font-bold text-slate-900">{selectedDay} classes</h2>
        <DataTable
          columns={columns}
          data={daySlots}
          isLoading={loading}
          emptyMessage={`No classes scheduled for ${selectedDay}.`}
          keyExtractor={(slot) => slot.id}
        />
      </div>
    </div>
  );
}
