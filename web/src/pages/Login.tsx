// Owner: Frontend. POST /auth/login, token kept by src/api/client.ts.
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ApiError, apiGet, apiPost, hasToken, setToken } from '../api/client';
import type { TokenResponse, User } from '../api/types';
import { useIsOnline } from '../lib/useCollection';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const justRegistered = (location.state as { registered?: boolean } | null)?.registered === true;
  const isOnline = useIsOnline();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);

  // Already holding a token? Show who is signed in. Otherwise stay on the form.
  useEffect(() => {
    if (!hasToken()) return;
    apiGet<User>('/auth/me')
      .then(setUser)
      .catch(() => setUser(null));
  }, []);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await apiPost<TokenResponse>('/auth/login', { email, password });
      setToken(res.access_token);
      navigate('/');
    } catch (e) {
      setError(
        e instanceof ApiError && e.status === 401
          ? 'Email or password is wrong.'
          : e instanceof Error
            ? e.message
            : 'Could not sign in. Try again.',
      );
    } finally {
      setBusy(false);
    }
  }

  function signOut() {
    setToken(null);
    setUser(null);
  }

  if (user) {
    return (
      <>
        <h1>Your account</h1>
        <div className="card card--static">
          <span className="card__title">{user.full_name}</span>
          <span className="muted">{user.email}</span>
          <span className="muted">Role: {user.role}</span>
          {user.matric_no && <span className="muted">Matric number: {user.matric_no}</span>}
        </div>
        <button type="button" className="btn btn--ghost" onClick={signOut}>
          Sign out
        </button>
      </>
    );
  }

  return (
    <>
      <h1>Log in</h1>
      <p className="muted lead">Use your FUTA email to see your department and announcements.</p>

      {justRegistered && (
        <p className="notice notice--good" role="status">
          Account created. Log in below.
        </p>
      )}

      {!isOnline && (
        <p className="notice">You&rsquo;re offline. Saved information still works, but signing in does not.</p>
      )}

      <form className="form" onSubmit={onSubmit} noValidate>
        <label className="field">
          <span>Email</span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>

        <label className="field">
          <span>Password</span>
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>

        {error && (
          <p className="form__error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="btn" disabled={busy || !isOnline}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <p className="muted">
        New here? <Link to="/register">Create an account</Link>.
      </p>
    </>
  );
}