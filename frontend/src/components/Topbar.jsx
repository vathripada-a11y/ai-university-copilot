import React from 'react';
import { Bell, Mail, Menu, LogOut, RotateCcw, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { resetDemoData } from '../api/demoData';

export default function Topbar({ onMenuClick, isMenuOpen = false }) {
  const { user, role, logout } = useAuth();
  const demoMode = import.meta.env.VITE_DEMO_MODE === 'true';
  const [isResetting, setIsResetting] = React.useState(false);
  const [resetError, setResetError] = React.useState('');
  const today = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  }).format(new Date());
  const initials = user?.name
    ? user.name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
    : 'U';

  const handleResetDemoData = async () => {
    if (isResetting || !window.confirm('Reset all demo data to its original state? This will remove changes made during this session.')) return;

    setIsResetting(true);
    setResetError('');
    try {
      await resetDemoData();
      window.location.reload();
    } catch (error) {
      console.error('Failed to reset demo data:', error);
      setResetError(error.message || 'Demo data could not be reset.');
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 h-20 bg-[var(--surface)]/95 backdrop-blur-md border-b border-black/[0.04] px-4 sm:px-6 flex items-center justify-between">
      {/* Left: Mobile Toggle & Context */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          aria-controls="primary-navigation"
          aria-expanded={isMenuOpen}
          className="p-2 -ml-2 rounded-full text-[var(--text-muted)] hover:text-[var(--primary)] hover:bg-[var(--primary-soft)] transition-colors duration-200 lg:hidden"
          aria-label="Toggle navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="hidden sm:block">
          <p className="text-sm font-bold text-[var(--text)]">
            AI University Copilot
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            {today}
          </p>
        </div>
      </div>

      {/* Right: Demo Badge, Utility Icons, User Chip, Logout */}
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        {/* Demo Data Badge */}
        {demoMode && <div
          title="This application is running in prototype demonstration mode with synthetic campus data."
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--pastel-beige)] text-[var(--text)] select-none"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span className="hidden sm:inline">Demo data</span>
        </div>}

        <span
          role="img"
          aria-label="Notifications"
          title="Notifications"
          className="hidden sm:flex w-9 h-9 items-center justify-center rounded-full text-[var(--text-muted)] bg-[var(--bg)]"
        >
          <Bell className="w-4 h-4" />
        </span>
        <span
          role="img"
          aria-label="Messages"
          title="Messages"
          className="hidden sm:flex w-9 h-9 items-center justify-center rounded-full text-[var(--text-muted)] bg-[var(--bg)]"
        >
          <Mail className="w-4 h-4" />
        </span>

        {/* User Profile & Role */}
        <div className="flex items-center gap-2 pl-2 border-l border-black/[0.06]">
          <div className="w-10 h-10 rounded-full bg-[var(--primary-soft)] text-[var(--primary)] flex items-center justify-center text-xs font-bold">
            {initials}
          </div>
          <div className="hidden min-w-0 max-w-36 flex-col text-left sm:flex">
            <span title={user?.name || 'User'} className="truncate text-xs font-semibold leading-tight text-[var(--text)] sm:text-sm">
              {user?.name || 'User'}
            </span>
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              {role ? role.charAt(0) + role.slice(1).toLowerCase() : 'Member'}
            </span>
          </div>
        </div>

        {demoMode && role === 'ADMIN' && (
          <button
            type="button"
            onClick={handleResetDemoData}
            disabled={isResetting}
            aria-label={isResetting ? 'Resetting demo data' : 'Reset demo data'}
            title="Reset demo data"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--bg)] text-[var(--text-muted)] transition-colors duration-200 hover:bg-[var(--pastel-beige)] hover:text-[var(--text)] disabled:cursor-wait disabled:opacity-60 lg:w-auto lg:gap-2 lg:px-3"
          >
            <RotateCcw className={`h-4 w-4 ${isResetting ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span className="hidden text-xs font-medium lg:inline">Reset demo data</span>
          </button>
        )}

        {/* Logout Button */}
        <button
          onClick={logout}
          aria-label="Log out"
          title="Sign out of current account"
          className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[var(--bg)] px-3 text-xs font-medium text-[var(--text-muted)] transition-colors duration-200 hover:bg-[var(--primary-soft)] hover:text-[var(--primary)]"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
      {resetError && (
        <div role="alert" className="fixed bottom-5 right-5 z-[60] max-w-[calc(100vw-2.5rem)] rounded-lg bg-rose-700 px-4 py-3 text-sm font-medium text-white shadow-lg">
          {resetError}
        </div>
      )}
    </header>
  );
}
