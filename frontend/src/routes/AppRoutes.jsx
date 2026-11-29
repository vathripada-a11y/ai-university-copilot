import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ProtectedRoute from './ProtectedRoute';
import Layout from '../components/Layout';

// Pages
import Login from '../pages/auth/Login';
import StudentDashboard from '../pages/student/Dashboard';
import StudentAttendance from '../pages/student/Attendance';
import StudentTimetable from '../pages/student/Timetable';
import StudentAssignments from '../pages/student/Assignments';
import StudentNotices from '../pages/student/Notices';
import FacultyDashboard from '../pages/faculty/Dashboard';
import FacultyTimetable from '../pages/faculty/TeachingTimetable';
import FacultyOfferings from '../pages/faculty/Offerings';
import MarkAttendance from '../pages/faculty/MarkAttendance';
import FacultyAssignments from '../pages/faculty/Assignments';
import FacultyNotices from '../pages/faculty/Notices';
import AdminDashboard from '../pages/admin/Dashboard';
import AdminUsers from '../pages/admin/Users';
import AdminTimetable from '../pages/admin/TimetableManagement';
import AdminAttendanceOverview from '../pages/admin/AttendanceOverview';
import AdminNotices from '../pages/admin/Notices';
import AdminCopilotLogs from '../pages/admin/CopilotLogs';
import NotFound from '../pages/NotFound';

function RootRedirect() {
  const { role, isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div role="status" aria-live="polite" className="min-h-screen bg-slate-50 flex items-center justify-center">
        <span className="sr-only">Loading your account...</span>
        <div aria-hidden="true" className="w-8 h-8 border-3 border-blue-900 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  switch (role) {
    case 'STUDENT':
      return <Navigate to="/student" replace />;
    case 'FACULTY':
      return <Navigate to="/faculty" replace />;
    case 'ADMIN':
      return <Navigate to="/admin" replace />;
    default:
      return <Navigate to="/login" replace />;
  }
}

function LoginRoute() {
  const { role, isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div role="status" aria-live="polite" className="min-h-screen bg-slate-900 flex items-center justify-center">
        <span className="sr-only">Loading your account...</span>
        <div aria-hidden="true" className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (isAuthenticated) {
    switch (role) {
      case 'STUDENT':
        return <Navigate to="/student" replace />;
      case 'FACULTY':
        return <Navigate to="/faculty" replace />;
      case 'ADMIN':
        return <Navigate to="/admin" replace />;
      default:
        break;
    }
  }

  return <Login />;
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* Root & Authentication */}
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<LoginRoute />} />

      {/* STUDENT ROUTES */}
      <Route element={<ProtectedRoute allowedRoles={['STUDENT']} />}>
        <Route element={<Layout />}>
          <Route path="/student" element={<StudentDashboard />} />
          <Route path="/student/attendance" element={<StudentAttendance />} />
          <Route path="/student/timetable" element={<StudentTimetable />} />
          <Route path="/student/assignments" element={<StudentAssignments />} />
          <Route path="/student/notices" element={<StudentNotices />} />
          <Route path="/student/copilot" element={null} />
        </Route>
      </Route>

      {/* FACULTY ROUTES */}
      <Route element={<ProtectedRoute allowedRoles={['FACULTY']} />}>
        <Route element={<Layout />}>
          <Route path="/faculty" element={<FacultyDashboard />} />
          <Route path="/faculty/timetable" element={<FacultyTimetable />} />
          <Route path="/faculty/offerings" element={<FacultyOfferings />} />
          <Route path="/faculty/attendance" element={<MarkAttendance />} />
          <Route path="/faculty/assignments" element={<FacultyAssignments />} />
          <Route path="/faculty/notices" element={<FacultyNotices />} />
          <Route path="/faculty/copilot" element={null} />
        </Route>
      </Route>

      {/* ADMIN ROUTES */}
      <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
        <Route element={<Layout />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/timetable" element={<AdminTimetable />} />
          <Route path="/admin/attendance" element={<AdminAttendanceOverview />} />
          <Route path="/admin/notices" element={<AdminNotices />} />
          <Route path="/admin/copilot" element={null} />
          <Route path="/admin/copilot-logs" element={<AdminCopilotLogs />} />
        </Route>
      </Route>

      {/* Catch-All / 404 */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
