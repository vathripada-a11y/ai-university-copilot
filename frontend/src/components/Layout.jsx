import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AlertCircle, X } from 'lucide-react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import ChatPanel from './ChatPanel';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { permissionNotice, clearPermissionNotice } = useAuth();
  const { pathname } = useLocation();
  const isCopilotRoute = ['/student/copilot', '/faculty/copilot', '/admin/copilot'].includes(pathname);

  return (
    <div className="min-h-screen bg-[var(--bg)] flex">
      {/* Sidebar (Desktop fixed/static, Mobile slide-over) */}
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar
          isMenuOpen={isSidebarOpen}
          onMenuClick={() => setIsSidebarOpen(true)}
        />

        <main
          className={`flex-1 max-w-7xl w-full mx-auto ${
            isCopilotRoute
              ? 'h-[calc(100vh-5rem)] overflow-hidden p-4 sm:p-6'
              : 'p-4 sm:p-6 lg:p-8'
          }`}
        >
          {/* Unauthorized Redirection Alert Banner */}
          {permissionNotice && (
            <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start justify-between shadow-xs">
              <div className="flex items-center gap-3">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                <div>
                  <p className="text-sm font-semibold">Access Restricted</p>
                  <p className="text-xs text-rose-700 mt-0.5">{permissionNotice}</p>
                </div>
              </div>
              <button
                onClick={clearPermissionNotice}
                className="p-1 rounded-md text-rose-600 hover:bg-rose-100"
                aria-label="Dismiss alert"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {isCopilotRoute ? <ChatPanel /> : <Outlet />}
        </main>
      </div>
    </div>
  );
}
