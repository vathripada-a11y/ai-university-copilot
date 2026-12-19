import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  ShieldCheck,
  User,
  BookOpen,
  AlertCircle,
  Sparkles,
  ArrowRight,
  Loader2
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';

export default function Login() {
  const demoMode = import.meta.env.VITE_DEMO_MODE === 'true';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleEmailChange = (e) => {
    setEmail(e.target.value);
    if (errorMessage) {
      setErrorMessage(null);
    }
  };

  const handlePasswordChange = (e) => {
    setPassword(e.target.value);
    if (errorMessage) {
      setErrorMessage(null);
    }
  };

  const handleLoginSubmit = async (e) => {
    if (e) e.preventDefault();
    if (isSubmitting) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage('Invalid email or password');
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const loggedUser = await login(trimmedEmail, password);
      // Role-based redirection after successful login
      if (loggedUser.role === 'STUDENT') {
        navigate('/student', { replace: true });
      } else if (loggedUser.role === 'FACULTY') {
        navigate('/faculty', { replace: true });
      } else if (loggedUser.role === 'ADMIN') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    } catch (err) {
      setErrorMessage(err.message || 'Invalid email or password');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSelectDemoAccount = async (demoEmail, demoPassword = 'demo123') => {
    if (isSubmitting) return;

    setEmail(demoEmail);
    setPassword(demoPassword);
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const loggedUser = await login(demoEmail, demoPassword);
      if (loggedUser.role === 'STUDENT') {
        navigate('/student', { replace: true });
      } else if (loggedUser.role === 'FACULTY') {
        navigate('/faculty', { replace: true });
      } else if (loggedUser.role === 'ADMIN') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    } catch (err) {
      setErrorMessage(err.message || 'Invalid email or password');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[var(--bg)] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div aria-hidden="true" className="absolute -left-24 top-20 h-64 w-64 rounded-full bg-[var(--primary-soft)]/70" />
      <div aria-hidden="true" className="absolute -right-20 bottom-16 h-72 w-72 rounded-full border-[36px] border-[var(--accent)]/25" />
      <div aria-hidden="true" className="absolute right-[14%] top-[12%] h-16 w-16 rotate-12 rounded-[20px] bg-[var(--pastel-pink)]/80" />
      <div className="relative sm:mx-auto sm:w-full sm:max-w-md text-center px-4">
        {/* Institutional Crest Icon */}
        <div className="w-16 h-16 mx-auto rounded-[20px] bg-[var(--primary)] text-white flex items-center justify-center shadow-[0_10px_28px_rgba(91,63,181,0.22)] mb-4">
          <GraduationCap className="w-9 h-9" />
        </div>

        <p className="text-xs font-bold uppercase tracking-widest text-[var(--primary)]">
          SDM Institute of Technology, Ujire
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-[var(--text)] tracking-tight">
          AI University Copilot
        </h1>
        <p className="text-xs text-[var(--text-muted)] mt-1">
          Intelligent Campus Management Platform • Dept. of ISE
        </p>
      </div>

      <div className="relative mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <Card padding="lg" className="px-6 sm:px-8">
          {/* Header */}
          <div className="mb-6 pb-4 border-b border-black/[0.04]">
            <h2 className="text-2xl font-bold text-[var(--text)]">
              Welcome back
            </h2>
            <p className="text-sm text-[var(--text-muted)] mt-1">
              Enter your institutional credentials or use a 1-click demo role below.
            </p>
          </div>

          {/* Error Message Alert */}
          {errorMessage && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-2.5 text-xs animate-in fade-in duration-200"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span className="font-medium">{errorMessage}</span>
            </div>
          )}

          {/* Login Form */}
          <form className="space-y-4" onSubmit={handleLoginSubmit} noValidate={false}>
            <div className="min-w-0 flex-1">
              <label
                htmlFor="email"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
              >
                Institutional Email
              </label>
              <Input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={handleEmailChange}
                placeholder="name@institution.edu"
                disabled={isSubmitting}
                inputClassName="mt-1.5"
              />
            </div>

            <div className="min-w-0 flex-1">
              <label
                htmlFor="password"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
              >
                Password
              </label>
              <Input
                id="password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={handlePasswordChange}
                placeholder="••••••••"
                disabled={isSubmitting}
                inputClassName="mt-1.5"
              />
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              size="lg"
              className="w-full"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Logging in...</span>
                </>
              ) : (
                <>
                  <span>Login</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </Button>
          </form>

          {/* Demo Accounts Panel */}
          {demoMode && <div className="mt-8 pt-6 border-t border-slate-100">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                Quick 1-Click Demo Accounts
              </span>
              <span className="text-[10px] text-[var(--text-muted)] font-mono">pwd: demo123</span>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {/* Student 1 (Ananya - Low Attendance Edge Case) */}
              <Button
                type="button"
                onClick={() => handleSelectDemoAccount('student1@demo.edu')}
                disabled={isSubmitting}
                variant="ghost"
                className="w-full h-auto justify-between rounded-[16px] bg-[var(--pastel-periwinkle)] p-3 text-left text-xs hover:bg-[var(--pastel-periwinkle)]"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-[10px] bg-[var(--surface)]/70 text-[var(--primary)] flex items-center justify-center font-bold">
                    <User className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900 group-hover:text-blue-900">
                      Ananya Rao (Student 1)
                    </p>
                    <p className="text-[11px] text-slate-500">
                      4SU24IS101 • DBMS attendance &lt; 75%
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-semibold text-blue-700 px-2 py-0.5 rounded bg-blue-50 border border-blue-200">
                  STUDENT
                </span>
              </Button>

              {/* Student 2 (Rahul Shetty - Permission Boundaries) */}
              <Button
                type="button"
                onClick={() => handleSelectDemoAccount('student2@demo.edu')}
                disabled={isSubmitting}
                variant="ghost"
                className="w-full h-auto justify-between rounded-[16px] bg-[var(--pastel-sage)] p-3 text-left text-xs hover:bg-[var(--pastel-sage)]"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-[10px] bg-[var(--surface)]/70 text-[var(--primary)] flex items-center justify-center font-bold">
                    <User className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900 group-hover:text-blue-900">
                      Rahul Shetty (Student 2)
                    </p>
                    <p className="text-[11px] text-slate-500">
                      4SU24IS102 • Clean Attendance &gt; 85%
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-semibold text-blue-700 px-2 py-0.5 rounded bg-blue-50 border border-blue-200">
                  STUDENT
                </span>
              </Button>

              {/* Faculty 1 (Dr. Meera K - DBMS & SE) */}
              <Button
                type="button"
                onClick={() => handleSelectDemoAccount('faculty1@demo.edu')}
                disabled={isSubmitting}
                variant="ghost"
                className="w-full h-auto justify-between rounded-[16px] bg-[var(--pastel-lavender)] p-3 text-left text-xs hover:bg-[var(--pastel-lavender)]"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-[10px] bg-[var(--surface)]/70 text-[var(--primary)] flex items-center justify-center font-bold">
                    <BookOpen className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 group-hover:text-purple-900">
                      Dr. Meera K (Faculty 1)
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Teaches DBMS & Software Engineering
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-semibold text-purple-700 px-2 py-0.5 rounded bg-purple-50 border border-purple-200">
                  FACULTY
                </span>
              </Button>

              {/* Admin (Institutional Admin) */}
              <Button
                type="button"
                onClick={() => handleSelectDemoAccount('admin@demo.edu')}
                disabled={isSubmitting}
                variant="ghost"
                className="w-full h-auto justify-between rounded-[16px] bg-[var(--pastel-beige)] p-3 text-left text-xs hover:bg-[var(--pastel-beige)]"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-[10px] bg-[var(--surface)]/70 text-[var(--text)] flex items-center justify-center font-bold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">
                      Admin Office (Administrator)
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Institutional & System Access
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-semibold text-slate-700 px-2 py-0.5 rounded bg-slate-100 border border-slate-300">
                  ADMIN
                </span>
              </Button>
            </div>
          </div>}
        </Card>

        <p className="text-center text-xs text-[var(--text-muted)] mt-6">
          SDMIT Ujire • 5th Semester ISE Mini Project Prototype
        </p>
      </div>
    </div>
  );
}
