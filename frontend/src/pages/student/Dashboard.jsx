import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  Calendar,
  ClipboardList,
  Bell,
  AlertTriangle,
  ArrowRight,
  Clock,
  MapPin,
  UserCheck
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
import { getMyAttendance } from '../../api/attendance';
import { getClassesToday } from '../../api/timetable';
import { getMyAssignments } from '../../api/assignments';
import { getMyNotices } from '../../api/notices';
import { useAuth } from '../../context/AuthContext';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [attendanceData, setAttendanceData] = useState(null);
  const [todayClasses, setTodayClasses] = useState(null);
  const [assignmentData, setAssignmentData] = useState(null);
  const [notices, setNotices] = useState([]);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError('');

    Promise.all([
      getMyAttendance(),
      getClassesToday(),
      getMyAssignments(),
      getMyNotices()
    ])
      .then(([attendance, classes, assignments, noticeList]) => {
        if (isMounted) {
          setAttendanceData(attendance);
          setTodayClasses(classes);
          setAssignmentData(assignments);
          setNotices(noticeList.slice(0, 4));
        }
      })
      .catch((err) => {
        console.error('Failed to load student dashboard data:', err);
        if (isMounted) setError('Your dashboard data could not be loaded. Please try again.');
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
          title={`Welcome back, ${user?.name?.split(' ')[0] || 'Student'}!`}
          description="ISE 5th Semester • Section A"
        />
        <ErrorState message={error} onRetry={() => setRetryCount((count) => count + 1)} />
      </div>
    );
  }

  const hasLowAttendance = attendanceData?.hasWarning;
  const lowSubjects = attendanceData?.lowAttendanceSubjects || [];

  return (
    <div className="space-y-6">
      <Card padding="lg" className="relative overflow-hidden bg-[var(--primary-soft)]">
        <div className="relative z-10 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--primary)]">
            Student dashboard
          </p>
          <h1 className="font-greeting mt-3 text-3xl font-bold text-[var(--text)] sm:text-4xl">
            Hi, {user?.name?.split(' ')[0] || 'Student'}!
          </h1>
          <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">
            {todayClasses?.count || 0} classes today • {assignmentData?.pendingCount || 0} assignments pending
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            ISE 5th Semester • Section {user?.section || 'A'} • USN: {user?.usn || 'N/A'}
          </p>
        </div>
        <div aria-hidden="true" className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-[var(--accent)]/35" />
        <div aria-hidden="true" className="absolute right-16 bottom-[-55px] h-32 w-32 rounded-full border-[20px] border-[var(--surface)]/35" />
      </Card>

      {/* Critical Low Attendance Alert Banner (triggers for Ananya Rao) */}
      {hasLowAttendance && (
        <Card className="bg-[var(--pastel-pink)]">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-rose-100 text-rose-700 mt-0.5">
              <AlertTriangle className="w-5 h-5 shrink-0" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-rose-900">
                  Attendance Shortage Warning (&lt; 75%)
                </h3>
                <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-rose-200 text-rose-800">
                  Action Required
                </span>
              </div>
              <p className="text-xs text-rose-700 mt-1">
                Your attendance is below the mandatory VTU 75% threshold in{' '}
                <span className="font-semibold">
                  {lowSubjects.map((s) => `${s.subjectName} (${s.percentage}%)`).join(', ')}
                </span>
                . You must attend upcoming lectures to avoid hall-ticket withholding.
              </p>
              <div className="mt-2.5 flex items-center gap-2">
                <Link
                  to="/student/attendance"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-rose-900 hover:text-rose-950 underline"
                >
                  View Attendance Breakdown <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
        </div>
        </div>
        </Card>
      )}

      {/* Top 4 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Overall Attendance"
          value={`${attendanceData?.overallPercentage || 0}%`}
          icon={CheckCircle2}
          subtitle={`${attendanceData?.totalAttended || 0} of ${attendanceData?.totalClasses || 0} classes attended`}
          isAlert={hasLowAttendance}
          alertMessage={hasLowAttendance ? '1 subject below 75%' : null}
        />

        <StatCard
          title="Classes Today"
          value={todayClasses?.count || 0}
          icon={Calendar}
          subtitle={`${todayClasses?.day || 'Today'} • Next: ${todayClasses?.nextClass?.subject || 'None'}`}
        />

        <StatCard
          title="Pending Assignments"
          value={assignmentData?.pendingCount || 0}
          icon={ClipboardList}
          subtitle={
            assignmentData?.overdueCount > 0
              ? `${assignmentData.overdueCount} assignment overdue`
              : 'All caught up'
          }
          isAlert={assignmentData?.overdueCount > 0}
          alertMessage={assignmentData?.overdueCount > 0 ? '1 assignment is overdue!' : null}
        />

        <StatCard
          title="Latest Notices"
          value={notices.length}
          icon={Bell}
          subtitle="Circulated for Section A & Students"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { title: 'Attendance', text: 'Check subject-wise progress', icon: CheckCircle2, to: '/student/attendance', color: 'bg-[var(--pastel-pink)]' },
          { title: 'Timetable', text: 'View today’s classes', icon: Calendar, to: '/student/timetable', color: 'bg-[var(--pastel-periwinkle)]' },
          { title: 'Assignments', text: 'Review and submit work', icon: ClipboardList, to: '/student/assignments', color: 'bg-[var(--pastel-beige)]' },
          { title: 'Notices', text: 'See the latest updates', icon: Bell, to: '/student/notices', color: 'bg-[var(--pastel-sage)]' }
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

      {/* Two Column Section: Schedule & Notices */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Classes Today (2 cols) */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-900" />
              <h2 className="text-sm font-bold text-slate-900">
                Today's Class Schedule ({todayClasses?.day})
              </h2>
            </div>
            <Link
              to="/student/timetable"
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
                  meta={`${slot.faculty} • ${slot.room}`}
                  status={
                    <span className="flex items-center gap-1.5 rounded-full bg-[var(--primary-soft)] px-3 py-1 text-xs font-medium text-[var(--primary)]">
                    <Clock className="w-3.5 h-3.5 text-blue-800" />
                    <span>{slot.time}</span>
                    </span>
                  }
                />
              ))}
            </div>
          ) : (
            <EmptyState title="No classes today" message="No classes are scheduled for today." className="py-6" />
          )}
        </Card>

        {/* Notices Panel (1 col) */}
        <Card className="flex flex-col">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-blue-900" />
              <h2 className="text-sm font-bold text-slate-900">Recent Notices</h2>
            </div>
            <Link
              to="/student/notices"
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
            )) : (
              <EmptyState title="No recent notices" message="No recent notices are available." className="py-6" />
            )}
          </div>
          </Card>
        </div>
    </div>
  );
}
