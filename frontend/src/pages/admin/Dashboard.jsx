import React, { useState, useEffect } from 'react';
import {
  Users,
  GraduationCap,
  Bell,
  Activity,
  ArrowRight,
  ShieldCheck,
  Building2,
  Calendar,
  CheckCircle2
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
import { getAdminStats } from '../../api/users';
import { getAllNotices } from '../../api/notices';
import { useAuth } from '../../context/AuthContext';

export default function AdminDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [allNotices, setAllNotices] = useState([]);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError('');

    Promise.all([getAdminStats(), getAllNotices()])
      .then(([adminStats, notices]) => {
        if (isMounted) {
          setStats(adminStats);
          setAllNotices(notices);
        }
      })
      .catch((err) => {
        console.error('Failed to load admin dashboard data:', err);
        if (isMounted) setError(err.message || 'Dashboard data could not be loaded. Please try again.');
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
          title="Campus Administration Console"
          description="SDM Institute of Technology, Ujire • Academic Year 2026-27"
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
            Campus administration
          </p>
          <h1 className="font-greeting mt-3 text-3xl font-bold text-[var(--text)] sm:text-4xl">
            Hi, {user?.name?.split(' ')[0] || 'Admin'}!
          </h1>
          <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">
            {stats?.activeUsers || 0} active users • {stats?.noticesPublished || 0} notices published
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            SDM Institute of Technology, Ujire • Academic Year 2026-27
          </p>
        </div>
        <div aria-hidden="true" className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-[var(--accent)]/35" />
        <div aria-hidden="true" className="absolute right-16 bottom-[-55px] h-32 w-32 rounded-full border-[20px] border-[var(--surface)]/35" />
      </Card>

      {/* Top 4 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Students"
          value={stats?.totalStudents || 0}
          icon={GraduationCap}
          subtitle="ISE 5th Sem • Section A"
        />

        <StatCard
          title="Total Faculty"
          value={stats?.totalFaculty || 0}
          icon={Users}
          subtitle="Department of ISE"
        />

        <StatCard
          title="Notices Published"
          value={stats?.noticesPublished || 0}
          icon={Bell}
          subtitle="Active campus & dept circulars"
        />

        <StatCard
          title="Active Users"
          value={stats?.activeUsers || 0}
          icon={Activity}
          subtitle="Authenticated portal accounts"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { title: 'Users', text: 'Manage student and faculty accounts', icon: Users, to: '/admin/users', color: 'bg-[var(--pastel-periwinkle)]' },
          { title: 'Timetable', text: 'Configure the master schedule', icon: Calendar, to: '/admin/timetable', color: 'bg-[var(--pastel-beige)]' },
          { title: 'Attendance', text: 'Review campus attendance', icon: CheckCircle2, to: '/admin/attendance', color: 'bg-[var(--pastel-pink)]' },
          { title: 'Notices', text: 'Publish and manage circulars', icon: Bell, to: '/admin/notices', color: 'bg-[var(--pastel-sage)]' }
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

      {/* Administration Highlights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Notices & Circulars Overview (2 cols) */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-blue-900" />
              <h2 className="text-sm font-bold text-slate-900">
                Published Notices & Audience Targeting
              </h2>
            </div>
            <Link
              to="/admin/notices"
              className="text-xs font-semibold text-blue-700 hover:text-blue-900 flex items-center gap-1"
            >
              Manage Circulars <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="space-y-3">
            {allNotices.length ? allNotices.slice(0, 4).map((notice) => (
              <ListRow
                key={notice.id}
                icon={Bell}
                title={notice.title}
                meta={`Published by ${notice.publishedBy} • ${notice.publishedDate} • ${notice.audience}`}
                status={<StatusBadge status={notice.priority} />}
              />
            )) : <EmptyState title="No notices published" message="No notices have been published yet." className="py-6" />}
          </div>
          </Card>

        {/* System & Institutional Quick Actions (1 col) */}
        <Card className="flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4 pb-2 border-b border-slate-100">
              <ShieldCheck className="w-4 h-4 text-blue-900" />
              <h2 className="text-sm font-bold text-slate-900">Institutional Controls</h2>
            </div>

            <div className="space-y-3">
              <Card padding="sm" className="bg-[var(--bg)] shadow-none">
                <p className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-blue-900" />
                  SDMIT Department of ISE
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  5th Semester Section A configured with 5 Core Subjects, 10 Student Profiles, and 2 Primary Faculty Members.
                </p>
              </Card>

              <div className="space-y-2 pt-2">
                <Button
                  as={Link}
                  to="/admin/users"
                  variant="ghost"
                  size="sm"
                  className="w-full justify-between rounded-[14px] bg-[var(--bg)] px-3 text-[var(--text)] hover:bg-[var(--primary-soft)]"
                >
                  <span className="flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-blue-900" /> Manage Students & Faculty
                  </span>
                  <ArrowRight className="w-3 h-3 text-[var(--text-muted)]" />
                </Button>

                <Button
                  as={Link}
                  to="/admin/timetable"
                  variant="ghost"
                  size="sm"
                  className="w-full justify-between rounded-[14px] bg-[var(--bg)] px-3 text-[var(--text)] hover:bg-[var(--primary-soft)]"
                >
                  <span className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-blue-900" /> Configure Master Schedule
                  </span>
                  <ArrowRight className="w-3 h-3 text-[var(--text-muted)]" />
                </Button>

                <Button
                  as={Link}
                  to="/admin/attendance"
                  variant="ghost"
                  size="sm"
                  className="w-full justify-between rounded-[14px] bg-[var(--bg)] px-3 text-[var(--text)] hover:bg-[var(--primary-soft)]"
                >
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-900" /> View attendance overview
                  </span>
                  <ArrowRight className="w-3 h-3 text-[var(--text-muted)]" />
                </Button>

                <Button
                  as={Link}
                  to="/admin/notices"
                  variant="ghost"
                  size="sm"
                  className="w-full justify-between rounded-[14px] bg-[var(--bg)] px-3 text-[var(--text)] hover:bg-[var(--primary-soft)]"
                >
                  <span className="flex items-center gap-2">
                    <Bell className="w-3.5 h-3.5 text-blue-900" /> Manage notices
                  </span>
                  <ArrowRight className="w-3 h-3 text-[var(--text-muted)]" />
                </Button>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 text-[11px] text-[var(--text-muted)] text-center">
            Signed in as {user?.name}
          </div>
        </Card>
      </div>
    </div>
  );
}
