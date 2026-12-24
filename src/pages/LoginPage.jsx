import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, AlertCircle, ArrowRight } from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const { login, enterSampleWorkspace } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    try {
      const result = await login({ email, password, remember });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast({ title: 'Welcome back', description: `Signed in as ${result.user.name}.` });
      navigate('/app');
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = () => {
    enterSampleWorkspace();
    toast({
      title: 'Sample workspace ready',
      description: 'Exploring realistic demo meetings and decisions stored locally.',
      variant: 'info',
    });
    navigate('/app');
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Continue where your team's decisions left off."
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link to="/signup" className="font-medium text-accent hover:underline underline-offset-2">
            Create one
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-danger/25 bg-danger-soft px-3.5 py-2.5 text-xs leading-relaxed text-danger"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-xs font-medium text-ink">
            Email address
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="h-10 w-full rounded-lg border border-line bg-canvas/60 px-3.5 text-sm text-ink placeholder:text-ink-muted transition-colors focus:border-accent focus:bg-surface focus:outline-none"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="login-password" className="text-xs font-medium text-ink">
              Password
            </label>
            <button
              type="button"
              onClick={() => setForgotOpen((p) => !p)}
              className="text-xs font-medium text-accent hover:underline underline-offset-2"
            >
              Forgot password?
            </button>
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="h-10 w-full rounded-lg border border-line bg-canvas/60 pl-3.5 pr-10 text-sm text-ink placeholder:text-ink-muted transition-colors focus:border-accent focus:bg-surface focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((p) => !p)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-ink-muted hover:text-ink"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {forgotOpen && (
          <div className="rounded-lg border border-line bg-surface-subtle px-3.5 py-2.5 text-xs leading-relaxed text-ink-secondary">
            Accounts in this preview are stored locally in your browser without an email server.
            Create a new local account or open the sample workspace below.
          </div>
        )}

        <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-secondary select-none">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-line-strong accent-[var(--accent)]"
          />
          Remember me on this browser
        </label>

        <Button type="submit" loading={loading} className="h-10 w-full">
          Sign in
        </Button>

        <div className="relative py-2">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-line" />
          </div>
          <div className="relative flex justify-center">
            <span className="bg-surface px-3 text-[11px] uppercase tracking-[0.06em] text-ink-muted">
              or
            </span>
          </div>
        </div>

        <Button variant="secondary" className="h-10 w-full" onClick={handleDemo}>
          Explore sample workspace
          <ArrowRight className="h-3.5 w-3.5" />
        </Button>

        <p className="text-center text-[11px] leading-relaxed text-ink-muted">
          Local preview mode: authentication and workspace data stay in your browser storage.
        </p>
      </form>
    </AuthLayout>
  );
}
