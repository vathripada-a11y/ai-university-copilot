import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import Card from '../components/Card';

const ROLE_HOME = {
  STUDENT: '/student',
  FACULTY: '/faculty',
  ADMIN: '/admin'
};

export default function NotFound() {
  const { isAuthenticated, role } = useAuth();
  const dashboardPath = ROLE_HOME[role] || '/login';

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-4 py-10">
      <Card padding="lg" className="w-full max-w-lg text-center sm:p-10">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-[18px] bg-[var(--primary-soft)] text-[var(--primary)]">
          <Compass className="h-7 w-7" aria-hidden="true" />
        </span>
        <p className="mt-5 text-sm font-bold uppercase tracking-widest text-[var(--primary)]">404 · Page not found</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[var(--text)]">This page is off the map</h1>
        <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">
          The address may be incorrect, or the page may have moved.
        </p>
        <Button
          as={Link}
          to={dashboardPath}
          className="mt-6"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {isAuthenticated ? 'Return to dashboard' : 'Go to sign in'}
        </Button>
      </Card>
    </main>
  );
}
