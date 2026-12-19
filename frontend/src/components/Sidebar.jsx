import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  GraduationCap,
  LayoutDashboard,
  Calendar,
  CheckCircle2,
  BookOpen,
  ClipboardList,
  Bell,
  Users,
  Bot,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import useDialogFocus from '../hooks/useDialogFocus';

export default function Sidebar({ isOpen, onClose }) {
  const { user, role } = useAuth();
  const [isMobile, setIsMobile] = useState(() => (
    typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches
  ));
  const sidebarRef = useDialogFocus(isOpen && isMobile, onClose);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 1023px)');
    const updateViewport = () => setIsMobile(mediaQuery.matches);
    mediaQuery.addEventListener('change', updateViewport);
    return () => mediaQuery.removeEventListener('change', updateViewport);
  }, []);

  useEffect(() => {
    const sidebar = sidebarRef.current;
    if (!sidebar) return;
    if (isMobile && !isOpen) sidebar.setAttribute('inert', '');
    else sidebar.removeAttribute('inert');
  }, [isMobile, isOpen, sidebarRef]);

  // Role-specific navigation links
  const getNavItems = () => {
    switch (role) {
      case 'STUDENT':
        return [
          { name: 'Dashboard', path: '/student', icon: LayoutDashboard },
          { name: 'Attendance', path: '/student/attendance', icon: CheckCircle2 },
          { name: 'Timetable', path: '/student/timetable', icon: Calendar },
          { name: 'Assignments', path: '/student/assignments', icon: ClipboardList },
          { name: 'Notices', path: '/student/notices', icon: Bell },
          { name: 'AI Copilot', path: '/student/copilot', icon: Bot }
        ];
      case 'FACULTY':
        return [
          { name: 'Dashboard', path: '/faculty', icon: LayoutDashboard },
          { name: 'My Timetable', path: '/faculty/timetable', icon: Calendar },
          { name: 'Course Offerings', path: '/faculty/offerings', icon: BookOpen },
          { name: 'Mark Attendance', path: '/faculty/attendance', icon: CheckCircle2 },
          { name: 'Assignments', path: '/faculty/assignments', icon: ClipboardList },
          { name: 'Notices', path: '/faculty/notices', icon: Bell },
          { name: 'AI Copilot', path: '/faculty/copilot', icon: Bot }
        ];
      case 'ADMIN':
        return [
          { name: 'Dashboard', path: '/admin', icon: LayoutDashboard },
          { name: 'Users', path: '/admin/users', icon: Users },
          { name: 'Timetable', path: '/admin/timetable', icon: Calendar },
          { name: 'Attendance Overview', path: '/admin/attendance', icon: CheckCircle2 },
          { name: 'Notices', path: '/admin/notices', icon: Bell },
          { name: 'AI Copilot', path: '/admin/copilot', icon: Bot },
          { name: 'Copilot Logs', path: '/admin/copilot-logs', icon: ClipboardList }
        ];
      default:
        return [];
    }
  };

  const navItems = getNavItems();

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-[#1F2340]/45 backdrop-blur-sm lg:hidden transition-opacity duration-200"
        />
      )}

      {/* Sidebar Container */}
      <aside
        ref={sidebarRef}
        id="primary-navigation"
        aria-label="Campus navigation"
        aria-hidden={isMobile && !isOpen ? 'true' : undefined}
        aria-modal={isMobile && isOpen ? 'true' : undefined}
        role={isMobile && isOpen ? 'dialog' : undefined}
        className={`fixed top-0 bottom-0 left-0 z-50 w-72 bg-[var(--surface)] text-[var(--text)] border-r border-black/[0.04] shadow-[0_8px_30px_rgba(31,35,64,0.06)] flex flex-col transition-transform duration-200 ease-in-out lg:translate-x-0 lg:static ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Header / Brand */}
        <div className="h-20 px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-[14px] bg-[var(--primary)] flex items-center justify-center text-white shadow-[0_6px_16px_rgba(91,63,181,0.24)]">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight text-[var(--text)] leading-tight">
                AI University
              </h2>
              <p className="text-[11px] text-[var(--text-muted)] font-medium">
                Copilot
              </p>
            </div>
          </div>

          {/* Mobile Close Button */}
          <button
            onClick={onClose}
            className="p-2 rounded-full text-[var(--text-muted)] hover:text-[var(--primary)] hover:bg-[var(--primary-soft)] transition-colors duration-200 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Quick Info */}
        <div className="mx-4 mb-3 px-4 py-3 rounded-[16px] bg-[var(--bg)]">
          <p className="text-[11px] text-[var(--text-muted)]">Signed in as</p>
          <p className="text-sm font-semibold text-[var(--text)] truncate mt-0.5">
            {user?.name || 'User'}
          </p>
          <p className="text-[11px] text-[var(--primary)] font-medium mt-0.5">
            {user?.usn || user?.designation || user?.department || role}
          </p>
        </div>

        {/* Navigation Items */}
        <nav aria-label="Primary navigation" className="flex-1 px-4 py-3 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/student' || item.path === '/faculty' || item.path === '/admin'}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-full text-sm font-medium transition-colors duration-200 ${
                  isActive
                    ? 'bg-[var(--primary-soft)] text-[var(--primary)] font-semibold'
                    : 'text-[var(--text-muted)] hover:bg-[var(--bg)] hover:text-[var(--text)]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className={`w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0 ${
                    isActive ? 'bg-[var(--surface)]' : 'bg-[var(--bg)]'
                  }`}>
                    <item.icon className="w-4 h-4" />
                  </span>
                  <span>{item.name}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Copilot shortcut */}
        <div className="p-4">
          <div className="rounded-[20px] bg-[var(--primary)] p-4 text-white shadow-[0_8px_24px_rgba(91,63,181,0.18)]">
            <div className="w-9 h-9 rounded-[12px] bg-white/15 flex items-center justify-center mb-3">
              <Bot className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold">Ask Copilot</p>
            <p className="mt-1 text-xs leading-5 text-white/90">
              Get help with your campus day.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
