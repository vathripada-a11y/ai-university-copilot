import React, { useEffect, useState } from 'react';
import { MapPin, Users } from 'lucide-react';
import DataTable from '../../components/DataTable';
import PageHeader from '../../components/PageHeader';
import { getMyTimetable } from '../../api/timetable';
import { endOfDayLocal, todayISO } from '../../utils/dates';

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
      render: (slot) => (
        <div className="min-w-40 whitespace-normal">
          <p className="font-semibold text-slate-900">{slot.subject}</p>
          <p className="text-xs text-slate-500">{slot.code}</p>
        </div>
      )
    },
    {
      header: 'Section',
      render: () => (
        <span className="inline-flex items-center gap-2">
          <Users className="h-4 w-4 text-slate-400" />
          ISE 5th Sem - Section A
        </span>
      )
    },
    {
      header: 'Room',
      render: (slot) => (
        <span className="inline-flex items-center gap-2">
          <MapPin className="h-4 w-4 text-slate-400" />
          {slot.room}
        </span>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="My Teaching Timetable" description="Review your assigned classes by day." />
      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
      <div role="tablist" aria-label="Timetable day" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {DAYS.map((day) => (
          <button
            key={day}
            id={`faculty-day-tab-${day}`}
            type="button"
            role="tab"
            aria-selected={selectedDay === day}
            onClick={() => setSelectedDay(day)}
            className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${selectedDay === day ? 'border-blue-900 bg-blue-900 text-white' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
          >
            {day}
          </button>
        ))}
      </div>
      <section role="tabpanel" aria-labelledby={`faculty-day-tab-${selectedDay}`} className="space-y-3">
        <h2 className="text-sm font-bold text-slate-900">{selectedDay} classes</h2>
        {!error && <DataTable columns={columns} data={daySlots} isLoading={loading} emptyMessage={`No classes assigned for ${selectedDay}.`} keyExtractor={(slot) => slot.id} />}
      </section>
    </div>
  );
}