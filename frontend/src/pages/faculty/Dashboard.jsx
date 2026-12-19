import React, { useState, useEffect } from 'react';
import {
  Calendar,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Bell,
  ArrowRight,
  Clock,
  MapPin,
  Users
} from 'lucide-react';
import { Link } from 'react-router-dom';
import PageHeader from '../../components/PageHeader';
import ErrorState from '../../components/ErrorState';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import Card from '../../components/Card';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import ListRow from '../../components/ListRow';
import { getClassesToday } from '../../api/timetable';
import { getFacultyOfferings } from '../../api/users';
import { getFacultyAttendanceStats } from '../../api/attendance';
import { getFacultyAssignments } from '../../api/assignments';
import { getMyNotices } from '../../api/notices';
import { useAuth } from '../../context/AuthContext';

export default function FacultyDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [todayClasses, setTodayClasses] = useState(null);
  const [offerings, setOfferings] = useState(null);
  const [attendanceStats, setAttendanceStats] = useState(null);
  const [assignmentStats, setAssignmentStats] = useState(null);
  const [notices, setNotices] = useState([]);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError('');

    Promise.all([
      getClassesToday(),
      getFacultyOfferings(),
      getFacultyAttendanceStats(),
      getFacultyAssignments(),
      getMyNotices()
    ])
      .then(([classes, courseOfferings, attStats, asgStats, noticeList]) => {
        if (isMounted) {
          setTodayClasses(classes);
          setOfferings(courseOfferings);
          setAttendanceStats(attStats);
          setAssignmentStats(asgStats);
          setNotices(noticeList.slice(0, 4));
        }
      })
      .catch((err) => {
        console.error('Failed to load faculty dashboard data:', err);
        if (isMounted) setError(err.message || 'Faculty dashboard data could not be loaded. Please try again.');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [retryCount]);

  if (loading) {
    return (
      <div className="space-y-6">
        <LoadingSkeleton rows={1} className="h-44" />
        <LoadingSkeleton rows={4} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader
          title={`Welcome, ${user?.name || 'Faculty Member'}`}
          description={`${user?.designation || 'Faculty'} • Department of Information Science & Engineering`}
        />
        <ErrorState message={error} onRetry={() => setRetryCount((count) => count + 1)} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card padding="lg" className="relative overflow-hidden bg-[var(--primary-soft)]">
        <div className="relative z-10 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--primary)]">
            Faculty dashboard
          </p>
          <h1 className="font-greeting mt-3 text-3xl font-bold text-[var(--text)] sm:text-4xl">
            Hi, {user?.name || 'Faculty Member'}!
          </h1>
          <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">
            {todayClasses?.count || 0} teaching sessions today • {attendanceStats?.pendingToMarkCount || 0} attendance entries pending
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {user?.designation || 'Faculty'} • Department of Information Science & Engineering
          </p>
        </div>
        <div aria-hidden="true" className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-[var(--accent)]/35" />
        <div aria-hidden="true" className="absolute right-16 bottom-[-55px] h-32 w-32 rounded-full border-[20px] border-[var(--surface)]/35" />
      </Card>

      {/* Top 4 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Classes Today"
          value={todayClasses?.count || 0}
          icon={Calendar}
          subtitle={`${todayClasses?.day || 'Today'} • Scheduled sessions`}
        />

        <StatCard
          title="My Offerings"
          value={offerings?.count || 0}
          icon={BookOpen}
          subtitle={offerings?.offerings?.map((o) => o.shortName).join(', ') || 'Assigned subjects'}
        />

        <StatCard
          title="Pending Attendance"
          value={attendanceStats?.pendingToMarkCount || 0}
          icon={CheckCircle2}
          subtitle="Classes pending entry"
          isAlert={attendanceStats?.pendingToMarkCount > 0}
          alertMessage={attendanceStats?.pendingToMarkCount > 0 ? 'Mark today\'s class attendance' : null}
        />

        <StatCard
          title="Assignments Created"
          value={assignmentStats?.totalCreated || 0}
          icon={ClipboardList}
          subtitle="Active submissions in progress"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { title: 'Timetable', text: 'Review teaching sessions', icon: Calendar, to: '/faculty/timetable', color: 'bg-[var(--pastel-periwinkle)]' },
          { title: 'Offerings', text: 'Manage course assignments', icon: BookOpen, to: '/faculty/offerings', color: 'bg-[var(--pastel-beige)]' },
          { title: 'Attendance', text: 'Mark class attendance', icon: CheckCircle2, to: '/faculty/attendance', color: 'bg-[var(--pastel-pink)]' },
          { title: 'Assignments', text: 'Create and track work', icon: ClipboardList, to: '/faculty/assignments', color: 'bg-[var(--pastel-sage)]' }
        ].map((module) => (
          <Card key={module.title} className={`${module.color} flex min-h-44 flex-col justify-between`}>
            <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-[var(--surface)]/75 text-[var(--text)]">
              <module.icon className="h-5 w-5" />
            </div>
            <div className="mt-5">
              <h2 className="text-base font-bold text-[var(--text)]">{module.title}</h2>
              <p className="mt-1 text-xs leading-5 text-[var(--text-muted)]">{module.text}</p>
            </div>
            <Button
              as={Link}
              to={module.to}
              variant="accent"
              size="sm"
              aria-label={`Open ${module.title}`}
              className="mt-4 h-9 w-9 self-end p-0"
            >
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Card>
        ))}
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Teaching Schedule (2 cols) */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-purple-900" />
              <h2 className="text-sm font-bold text-slate-900">
                Today's Teaching Schedule ({todayClasses?.day})
              </h2>
            </div>
            <Link
              to="/faculty/timetable"
              className="text-xs font-semibold text-blue-700 hover:text-blue-900 flex items-center gap-1"
            >
              Full Timetable <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {todayClasses?.slots?.length > 0 ? (
            <div className="space-y-3">
              {todayClasses.slots.map((slot, idx) => (
                <ListRow
                  key={slot.id || idx}
                  icon={Calendar}
                  title={`${slot.subject} · ${slot.code}`}
                  meta={`ISE 5th Sem - Section A • ${slot.room}`}
                  status={
                    <span className="flex items-center gap-2">
                      <span className="flex items-center gap-1.5 rounded-full bg-[var(--primary-soft)] px-3 py-1 text-xs font-medium text-[var(--primary)]">
                        <Clock className="h-3.5 w-3.5" />
                        {slot.time}
                      </span>
                      <Button as={Link} to="/faculty/attendance" size="sm" className="h-8 px-3">
                        Mark
                      </Button>
                    </span>
                  }
                />
              ))}
            </div>
          ) : (
            <EmptyState title="No teaching sessions" message="No teaching sessions are scheduled for today." className="py-6" />
          )}
        </Card>

        {/* Notices for Faculty */}
        <Card className="flex flex-col">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-purple-900" />
              <h2 className="text-sm font-bold text-slate-900">Staff & Campus Notices</h2>
            </div>
            <Link
              to="/faculty/notices"
              className="text-xs font-semibold text-blue-700 hover:text-blue-900 flex items-center gap-1"
            >
              View All <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="space-y-3 flex-1">
            {notices.length > 0 ? notices.map((notice) => (
              <ListRow
                key={notice.id}
                icon={Bell}
                title={notice.title}
                meta={`${notice.content} • ${notice.publishedDate} • ${notice.audience}`}
                status={<StatusBadge status={notice.priority} />}
              />
            )) : <EmptyState title="No faculty notices" message="No notices are currently visible to faculty." className="py-6" />}
          </div>
          </Card>
        </div>
    </div>
  );
}
