import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const ROLE_HOME = {
  STUDENT: '/student',
  FACULTY: '/faculty',
  ADMIN: '/admin'
};

export default function NotFound() {
  const { isAuthenticated, role } = useAuth();
  const dashboardPath = ROLE_HOME[role] || '/login';

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-10">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-900">
          <Compass className="h-7 w-7" aria-hidden="true" />
        </span>
        <p className="mt-5 text-sm font-bold uppercase tracking-widest text-blue-800">404 · Page not found</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">This page is off the map</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          The address may be incorrect, or the page may have moved.
        </p>
        <Link
          to={dashboardPath}
          className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {isAuthenticated ? 'Return to dashboard' : 'Go to sign in'}
        </Link>
      </section>
    </main>
  );
}
