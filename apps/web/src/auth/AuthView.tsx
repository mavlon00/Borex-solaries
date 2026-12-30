import { FormEvent, useEffect, useState } from 'react';
import { Eye, EyeOff, Sun } from 'lucide-react';

import { apiBaseUrl, apiClient, ApiError } from '../api/client';
import { useAuth } from './AuthContext';

export default function AuthView() {
  const { register, login, status } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [screen, setScreen] = useState<'auth' | 'forgot' | 'reset' | 'verify'>(
    () => {
      const params = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.slice(1));
      return params.has('verifyEmailToken') || hashParams.has('verifyEmailToken')
        ? 'verify'
        : params.has('token') || hashParams.has('token')
          ? 'reset'
          : 'auth';
    },
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetToken] = useState(() => {
    const queryToken = new URLSearchParams(window.location.search).get('token');
    const hashToken = new URLSearchParams(
      window.location.hash.slice(1),
    ).get('token');
    return queryToken ?? hashToken ?? '';
  });
  const [verificationToken] = useState(
    () => {
      const queryToken = new URLSearchParams(window.location.search).get(
        'verifyEmailToken',
      );
      const hashToken = new URLSearchParams(
        window.location.hash.replace(/^#/, ''),
      ).get('verifyEmailToken');
      return queryToken ?? hashToken ?? '';
    },
  );
  const googleError = new URLSearchParams(window.location.search).get('error');
  const googleErrorMessage =
    googleError === 'google_account_conflict'
      ? 'This email already belongs to an account. Sign in with email to continue.'
      : googleError === 'google_sign_in_cancelled'
        ? 'Google sign-in was cancelled.'
        : googleError
          ? 'Google sign-in could not be completed. Try again.'
          : '';
  const isLoginPresentation = mode === 'login' && screen !== 'verify';
  const heading =
    screen === 'verify'
      ? 'Verify your email address.'
      : screen === 'forgot'
        ? 'Recover your account.'
        : screen === 'reset'
          ? 'Choose a new password.'
          : mode === 'login'
            ? 'Welcome back.'
            : 'Create your workspace.';

  useEffect(() => {
    if (verificationToken || resetToken) {
      const url = new URL(window.location.href);
      url.searchParams.delete('token');
      url.searchParams.delete('verifyEmailToken');
      url.hash = '';
      window.history.replaceState(
        {},
        '',
        `${url.pathname}${url.search}`,
      );
    }
  }, [resetToken, verificationToken]);

  const startGoogleLogin = () => {
    window.location.assign(`${apiBaseUrl.replace(/\/$/, '')}/auth/google/start`);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (screen === 'forgot') {
        await apiClient.requestPasswordReset(email);
        setMessage(
          'If that account exists, password reset instructions have been sent.',
        );
      } else if (screen === 'reset') {
        await apiClient.resetPassword(resetToken, password);
        setMessage('Password updated. You can now continue with email.');
        setScreen('auth');
        setPassword('');
      } else if (mode === 'register') {
        await register(name, email, password);
      } else {
        await login(email, password);
      }
    } catch (caught) {
      if (!(caught instanceof ApiError)) {
        console.error('Authentication request failed', caught);
      }
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'The authentication service is unavailable. Check your connection and try again.',
      );
    } finally {
      setBusy(false);
    }
  };

  const verifyEmail = async () => {
    setBusy(true);
    setError('');
    try {
      await apiClient.verifyEmail(verificationToken);
      setMessage('Email verified. You can now sign in.');
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'Email verification could not be completed. Try again later.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className={`appShell authScreen${isLoginPresentation ? ' authScreen--login' : ''}`}>
      <header className="topbar">
        <div className="brand" aria-label="Borex">
          <img className="brandLogo" src="/borex-Asset1.png" alt="Borex" />
        </div>
        {isLoginPresentation && (
          <p className="authBrandTagline">
            <Sun size={15} aria-hidden="true" />
            <span>Lighting the world, one ray at a time</span>
          </p>
        )}
      </header>
      <div className="authLayout">
        {!isLoginPresentation && (
          <section className="authIntro">
            <div className="eyebrow">BOREX · SECURE WORKSPACE</div>
            <h1>{heading}</h1>
            <p>Use your Borex account to keep appliances, projects and calculation history synchronized.</p>
          </section>
        )}
        <section className={`panel authCard${isLoginPresentation ? ' authCard--login' : ''}`}>
          {screen === 'auth' && <div className="authToggle" role="tablist">
            <button
              className={mode === 'login' ? 'authActive' : ''}
              onClick={() => setMode('login')}
              type="button"
            >
              {mode === 'login' ? 'Sign In' : 'Continue with email'}
            </button>
            <button
              className={mode === 'register' ? 'authActive' : ''}
              onClick={() => setMode('register')}
              type="button"
            >
              {mode === 'login' ? 'Create Account' : 'Register'}
            </button>
          </div>}
          {isLoginPresentation && (
            <section className="authIntro authLoginIntro">
              <div className="eyebrow">BOREX · SECURE WORKSPACE</div>
              <h1>{heading}</h1>
              <p>Use your Borex account to keep appliances, projects and calculation history synchronized.</p>
            </section>
          )}
          {screen !== 'verify' && <form className="authForm" onSubmit={submit}>
            {screen === 'auth' && mode === 'register' && (
              <label className="fieldLabel">
                NAME
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  minLength={2}
                  maxLength={80}
                  required
                />
              </label>
            )}
            {(screen === 'auth' || screen === 'forgot') && (
              <label className="fieldLabel">
                EMAIL
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder={isLoginPresentation ? 'you@example.com' : undefined}
                  maxLength={254}
                  required
                />
              </label>
            )}
            {screen === 'forgot' && <p className="authHint">Enter your registered email address. We will send a secure reset link if the account exists.</p>}
            {screen === 'reset' && <p className="authHint">This link is single-use and expires after 30 minutes.</p>}
            {screen !== 'forgot' && (
              <label className="fieldLabel">
                PASSWORD
                <span className="passwordField">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder={isLoginPresentation ? 'Enter your password' : undefined}
                    minLength={12}
                    maxLength={128}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </span>
              </label>
            )}
            {screen === 'auth' && mode === 'login' && (
              <button className="forgotLink" type="button" onClick={() => { setScreen('forgot'); setError(''); setMessage(''); }}>
                Forgot password?
              </button>
            )}
            {error && <div className="authError">{error}</div>}
            {message && <div className="authMessage">{message}</div>}
            <button className="primaryButton authSubmit" disabled={busy}>
              {busy ? 'Please wait…' : screen === 'forgot' ? 'Send reset link' : screen === 'reset' ? 'Reset password' : mode === 'login' ? 'Sign In' : 'Create account'}
            </button>
            {screen !== 'auth' && <button className="forgotLink" type="button" onClick={() => { setScreen('auth'); setError(''); setMessage(''); }}>Back to email login</button>}
          </form>}
          {screen === 'verify' && (
            <div className="authForm" role="status" aria-live="polite">
              {message ? (
                <div className="authMessage">{message}</div>
              ) : error ? (
                <div className="authError">{error}</div>
              ) : (
                <div className="authHint">Confirm this address to finish verifying your Borex account.</div>
              )}
              {!message && (
                <button
                  className="primaryButton authSubmit"
                  type="button"
                  disabled={busy}
                  onClick={() => void verifyEmail()}
                >
                  {busy ? 'Please wait…' : 'Verify email address'}
                </button>
              )}
              <button
                className="forgotLink"
                type="button"
                onClick={() => {
                  if (status === 'authenticated') {
                    window.location.reload();
                  } else {
                    setScreen('auth');
                    setError('');
                    setMessage('');
                  }
                }}
              >
                {status === 'authenticated' ? 'Return to Borex' : 'Continue to sign in'}
              </button>
            </div>
          )}
            {screen === 'auth' && (
              <>
                <div className="authDivider">or</div>
                <button
                  className="googleButton"
                  type="button"
                  onClick={startGoogleLogin}
                >
                  Continue with Google
                </button>
              </>
            )}
            {googleErrorMessage && (
              <div className="authError">{googleErrorMessage}</div>
            )}
        </section>
      </div>
    </main>
  );
}
