import { FormEvent, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

import { apiClient, ApiError } from '../api/client';
import { useAuth } from './AuthContext';

export default function AuthView() {
  const { register, login } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [screen, setScreen] = useState<'auth' | 'forgot' | 'reset'>(
    () => (new URLSearchParams(window.location.search).get('token') ? 'reset' : 'auth'),
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetToken] = useState(
    () => new URLSearchParams(window.location.search).get('token') ?? '',
  );
  const googleError = new URLSearchParams(window.location.search).get('error');

  const startGoogleLogin = () => {
    const apiBaseUrl =
      import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3001/api/v1';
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

  return (
    <main className="appShell authScreen">
      <header className="topbar">
        <div className="brand" aria-label="Borex">
          <img className="brandLogo" src="/borex-Asset1.png" alt="Borex" />
        </div>
      </header>
      <div className="authLayout">
        <section className="authIntro">
          <div className="eyebrow">BOREX · SECURE WORKSPACE</div>
          <h1>{screen === 'forgot' ? 'Recover your account.' : screen === 'reset' ? 'Choose a new password.' : mode === 'login' ? 'Welcome back.' : 'Create your workspace.'}</h1>
          <p>Use your Borex account to keep appliances, projects and calculation history synchronized.</p>
        </section>
        <section className="panel authCard">
          {screen === 'auth' && <div className="authToggle" role="tablist">
            <button
              className={mode === 'login' ? 'authActive' : ''}
              onClick={() => setMode('login')}
              type="button"
            >
              Continue with email
            </button>
            <button
              className={mode === 'register' ? 'authActive' : ''}
              onClick={() => setMode('register')}
              type="button"
            >
              Register
            </button>
          </div>}
          <form className="authForm" onSubmit={submit}>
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
            {screen !== 'reset' && (
              <label className="fieldLabel">
                EMAIL
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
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
              {busy ? 'Please wait…' : screen === 'forgot' ? 'Send reset link' : screen === 'reset' ? 'Reset password' : mode === 'login' ? 'Continue' : 'Create account'}
            </button>
            {screen !== 'auth' && <button className="forgotLink" type="button" onClick={() => { setScreen('auth'); setError(''); setMessage(''); }}>Back to email login</button>}
          </form>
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
            {googleError && (
              <div className="authError">
                Google sign-in could not be completed. {googleError}
              </div>
            )}
        </section>
      </div>
    </main>
  );
}
