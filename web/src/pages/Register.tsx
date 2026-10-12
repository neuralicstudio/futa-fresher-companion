// Owner: Frontend. POST /auth/register. The contract returns the User, not a token,
// so a new student signs in afterwards on the Login screen.
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, apiPost } from '../api/client';
import type { RegisterRequest, User } from '../api/types';
import { useIsOnline } from '../lib/useCollection';

const LEVELS = [100, 200, 300, 400, 500];

export default function Register() {
  const navigate = useNavigate();
  const isOnline = useIsOnline();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [matricNo, setMatricNo] = useState('');
  const [level, setLevel] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError(null);

    if (fullName.trim().length < 2) return setError('Enter your full name.');
    if (!email.includes('@')) return setError('Enter a valid email address.');
    if (password.length < 8) return setError('Password must be at least 8 characters.');

    const body: RegisterRequest = {
      full_name: fullName.trim(),
      email: email.trim(),
      password,
      matric_no: matricNo.trim() || null,
      level: level ? Number(level) : null,
      department_id: null,
    };

    setBusy(true);
    try {
      await apiPost<User>('/auth/register', body);
      navigate('/login', { state: { registered: true } });
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        setError('An account with that email already exists. Try logging in.');
      } else {
        setError(e instanceof Error ? e.message : 'Could not create the account. Try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Create an account</h1>
      <p className="muted lead">
        Your email and matric number are personal. We never show your number to other students.
      </p>

      {!isOnline && (
        <p className="notice">You&rsquo;re offline. You need a connection to create an account.</p>
      )}

      <form className="form" onSubmit={onSubmit} noValidate>
        <label className="field">
          <span>Full name</span>
          <input
            type="text"
            name="full_name"
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
        </label>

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
            autoComplete="new-password"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <small className="muted">At least 8 characters.</small>
        </label>

        <label className="field">
          <span>
            Matric number <span className="muted">(optional)</span>
          </span>
          <input
            type="text"
            name="matric_no"
            inputMode="numeric"
            value={matricNo}
            onChange={(e) => setMatricNo(e.target.value)}
          />
        </label>

        <label className="field">
          <span>
            Level <span className="muted">(optional)</span>
          </span>
          <select
            name="level"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
          >
            <option value="">Select your level</option>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {l} level
              </option>
            ))}
          </select>
        </label>

        {error && (
          <p className="form__error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="btn" disabled={busy || !isOnline}>
          {busy ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <p className="muted">
        Already have an account? <Link to="/login">Log in</Link>.
      </p>
    </>
  );
}