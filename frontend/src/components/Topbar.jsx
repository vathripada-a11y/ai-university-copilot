import React from 'react';
import { Menu, LogOut, RotateCcw, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import StatusBadge from './StatusBadge';
import { resetDemoData } from '../api/demoData';

export default function Topbar({ onMenuClick, isMenuOpen = false }) {
  const { user, role, logout } = useAuth();
  const [isResetting, setIsResetting] = React.useState(false);
  const [resetError, setResetError] = React.useState('');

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
    <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200/90 px-4 sm:px-6 flex items-center justify-between shadow-xs">
      {/* Left: Mobile Toggle & Context */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          aria-controls="primary-navigation"
          aria-expanded={isMenuOpen}
          className="p-2 -ml-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 lg:hidden focus:outline-hidden"
          aria-label="Toggle navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="hidden sm:block">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            SDM Institute of Technology, Ujire
          </p>
          <p className="text-sm font-bold text-slate-800">
            Intelligent Campus Platform
          </p>
        </div>
      </div>

      {/* Right: Demo Badge, User Chip, Logout */}
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        {/* Always-visible Demo Data Badge */}
        <div
          title="This application is running in prototype demonstration mode with synthetic campus data."
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-300 shadow-2xs select-none"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span className="hidden sm:inline">Demo data</span>
        </div>

        {/* User Profile & Role Chip */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
          <div className="flex min-w-0 max-w-20 flex-col text-right sm:max-w-36">
            <span title={user?.name || 'User'} className="truncate text-xs font-semibold leading-tight text-slate-900 sm:text-sm">
              {user?.name || 'User'}
            </span>
            <span className="hidden text-[11px] font-medium text-slate-500 lg:block">
              {user?.email}
            </span>
          </div>

          <StatusBadge status={role} />
        </div>

        {role === 'ADMIN' && (
          <button
            type="button"
            onClick={handleResetDemoData}
            disabled={isResetting}
            aria-label={isResetting ? 'Resetting demo data' : 'Reset demo data'}
            title="Reset demo data"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-900 disabled:cursor-wait disabled:opacity-60 lg:w-auto lg:gap-2 lg:px-3"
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
          className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 sm:px-3"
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
