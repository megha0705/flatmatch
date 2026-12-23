import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Heart,
  LockKeyhole,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Input } from '../ui/input';
import { cn } from '../../utils/cn';
import { loginUser, registerUser, resendOtp, verifyOtp } from '../../api/auth';

export default function RoomieAuthDialog({
  open,
  initialMode = 'login',
  onOpenChange,
  onAuthSuccess,
}) {
  const [step, setStep] = useState(initialMode === 'signup' ? 'signup' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [needsVerifyPrompt, setNeedsVerifyPrompt] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (open) {
      setStep(initialMode === 'signup' ? 'signup' : 'login');
      setError('');
      setNotice('');
      setNeedsVerifyPrompt(false);
    }
  }, [open, initialMode]);

  const handleOpenChange = (nextOpen) => {
    onOpenChange(nextOpen);
    if (!nextOpen) {
      setError('');
      setNotice('');
      setOtp('');
      setPassword('');
      setConfirmPassword('');
      setNeedsVerifyPrompt(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setNeedsVerifyPrompt(false);

    if (!email.trim() || !password) {
      setError('Enter both your email address and password.');
      return;
    }

    setLoading(true);
    try {
      const result = await loginUser(email.trim(), password);
      onAuthSuccess(result.user);
      handleOpenChange(false);
    } catch (err) {
      const msg = err?.message || 'Sign in failed.';
      setError(msg);
      if (err?.status === 403 || msg.toLowerCase().includes('verify')) {
        setNeedsVerifyPrompt(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (!email.trim() || !email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const result = await registerUser(email.trim(), password);
      setNotice(result.message || 'Verification code sent to your email.');
      setOtp('');
      setStep('otp');
    } catch (err) {
      setError(err?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (!/^\d{6}$/.test(otp)) {
      setError('Enter the 6-digit verification code.');
      return;
    }

    setLoading(true);
    try {
      const result = await verifyOtp(email.trim(), otp);
      setNotice(result.message || 'Email verified!');

      if (password) {
        try {
          const loginResult = await loginUser(email.trim(), password);
          onAuthSuccess(loginResult.user);
          handleOpenChange(false);
          return;
        } catch {
          // Fall back to login form if password wasn't kept or changed
        }
      }

      setStep('login');
      setNotice('Email verified. Sign in with your password to continue.');
    } catch (err) {
      setError(err?.message || 'Invalid or expired verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!email.trim()) {
      setError('Enter your email address first.');
      return;
    }
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const result = await resendOtp(email.trim());
      setNotice(result.message || 'A new verification code was sent.');
    } catch (err) {
      setError(err?.message || 'Failed to resend code.');
    } finally {
      setLoading(false);
    }
  };

  const goToVerifyFromLogin = async () => {
    setError('');
    setNeedsVerifyPrompt(false);
    setStep('otp');
    await handleResendOtp();
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mb-3 grid size-11 place-items-center rounded-full bg-primary-tint text-primary-text">
            {step === 'otp' ? <LockKeyhole aria-hidden="true" /> : <Heart aria-hidden="true" />}
          </div>
          <DialogTitle className="text-2xl">
            {step === 'otp' ? 'Check your inbox.' : 'Your next place starts here.'}
          </DialogTitle>
          <DialogDescription>
            {step === 'login' && 'Sign in to your roomie account to manage your profile, habits, and listings.'}
            {step === 'signup' && 'Create your roomie account and verify your email with a 6-digit code.'}
            {step === 'otp' && `Enter the 6-digit verification code sent to ${email}.`}
          </DialogDescription>
        </DialogHeader>

        {step !== 'otp' ? (
          <div className="grid grid-cols-2 gap-1 rounded-control bg-inset p-1">
            {[
              { id: 'login', label: 'Sign in' },
              { id: 'signup', label: 'Sign up' },
            ].map((tab) => (
              <Button
                key={tab.id}
                type="button"
                aria-pressed={step === tab.id}
                className={cn(
                  'min-h-[44px] rounded-[9px] border border-transparent shadow-none',
                  step === tab.id
                    ? 'bg-card text-foreground shadow-elevation hover:bg-card'
                    : 'text-muted-foreground hover:bg-card/70 hover:text-foreground'
                )}
                onClick={() => {
                  setStep(tab.id);
                  setError('');
                  setNotice('');
                  setNeedsVerifyPrompt(false);
                }}
                variant="ghost"
              >
                {tab.label}
              </Button>
            ))}
          </div>
        ) : null}

        {error ? (
          <div
            aria-live="polite"
            className="flex items-start gap-2 rounded-control border border-destructive/25 bg-destructive-soft p-3 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <div className="min-w-0 flex-1 space-y-2">
              <p>{error}</p>
              {needsVerifyPrompt ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={goToVerifyFromLogin}
                  disabled={loading}
                  className="min-h-[44px] rounded-control border-destructive/40 bg-card text-foreground"
                >
                  Verify email &amp; resend code
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}

        {notice ? (
          <div
            aria-live="polite"
            className="flex items-start gap-2 rounded-control border border-success-foreground/20 bg-success p-3 text-sm text-success-foreground"
          >
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        ) : null}

        {step === 'login' ? (
          <form className="grid gap-4" onSubmit={handleLogin}>
            <label className="type-label grid gap-2 text-foreground" htmlFor="auth-login-email">
              Email address
              <Input
                autoComplete="email"
                id="auth-login-email"
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@college.edu"
                type="email"
                required
                value={email}
              />
            </label>
            <label className="type-label grid gap-2 text-foreground" htmlFor="auth-login-password">
              Password
              <Input
                autoComplete="current-password"
                id="auth-login-password"
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                type="password"
                required
                value={password}
              />
            </label>
            <Button className="w-full" loading={loading} loadingText="Signing in…" type="submit">
              Sign in <ArrowRight aria-hidden="true" />
            </Button>
          </form>
        ) : null}

        {step === 'signup' ? (
          <form className="grid gap-4" onSubmit={handleRegister}>
            <label className="type-label grid gap-2 text-foreground" htmlFor="auth-signup-email">
              Email address
              <Input
                autoComplete="email"
                id="auth-signup-email"
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@college.edu"
                type="email"
                required
                value={email}
              />
            </label>
            <label className="type-label grid gap-2 text-foreground" htmlFor="auth-signup-password">
              Create password
              <Input
                autoComplete="new-password"
                id="auth-signup-password"
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                type="password"
                required
                value={password}
              />
            </label>
            <label className="type-label grid gap-2 text-foreground" htmlFor="auth-signup-confirm">
              Confirm password
              <Input
                autoComplete="new-password"
                id="auth-signup-confirm"
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                type="password"
                required
                value={confirmPassword}
              />
            </label>
            <p className="text-sm leading-5 text-muted-foreground">
              We&apos;ll send a 6-digit verification code to confirm email ownership.
            </p>
            <Button
              className="w-full"
              loading={loading}
              loadingText="Sending code…"
              type="submit"
            >
              Create account <ArrowRight aria-hidden="true" />
            </Button>
          </form>
        ) : null}

        {step === 'otp' ? (
          <form className="grid gap-4" onSubmit={handleVerifyOtp}>
            <label className="type-label grid gap-2 text-foreground" htmlFor="auth-otp-code">
              6-digit verification code
              <Input
                autoComplete="one-time-code"
                id="auth-otp-code"
                inputMode="numeric"
                maxLength={6}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="text-center text-lg font-semibold tracking-[0.35em]"
                value={otp}
              />
            </label>
            <DialogFooter className="flex-col gap-2 sm:flex-col">
              <Button className="w-full" loading={loading} loadingText="Verifying…" type="submit">
                Verify email <ShieldCheck aria-hidden="true" />
              </Button>
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-1 text-sm">
                <button
                  type="button"
                  onClick={() => {
                    setStep('login');
                    setError('');
                    setNotice('');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-control px-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                >
                  <ArrowLeft aria-hidden="true" className="size-4" />
                  Back to sign in
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleResendOtp}
                  className="inline-flex min-h-[44px] items-center rounded-control px-1 font-semibold text-primary-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:opacity-50"
                >
                  Resend code
                </button>
              </div>
            </DialogFooter>
          </form>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
