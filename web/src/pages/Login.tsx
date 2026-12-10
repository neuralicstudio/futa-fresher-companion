// Owner: Frontend. Blended FUTA Gate + smoked-glass Auth screen (POST /auth/login, POST /auth/register, GET /auth/me).
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ApiError, apiGet, apiPost, hasToken, setSession, setToken } from '../api/client';
import type { Department, RegisterRequest, TokenResponse, User } from '../api/types';
import Icon from '../components/icons';
import { type Offline, useCollection } from '../lib/useCollection';

export type AuthMode = 'login' | 'register';
const LEVELS = [100, 200, 300, 400, 500] as const;

const readAllDepartments = (o: Offline) => o.listDepartments();

export default function Login({ initialMode }: { initialMode?: AuthMode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const routeDefaultMode: AuthMode =
    initialMode ?? (location.pathname === '/register' ? 'register' : 'login');

  const [mode, setMode] = useState<AuthMode>(routeDefaultMode);
  const justRegistered = (location.state as { registered?: boolean } | null)?.registered === true;

  // Read departments through the Dexie offline layer for the searchable bottom sheet picker.
  const { items: departments, isOnline } = useCollection('departments', readAllDepartments);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedDeptId, setSelectedDeptId] = useState<string>('');
  const [level, setLevel] = useState<number>(100);
  const [matricNo, setMatricNo] = useState('');

  const [deptSheetOpen, setDeptSheetOpen] = useState(false);
  const [deptQuery, setDeptQuery] = useState('');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(
    justRegistered ? 'Account created. Log in below.' : null,
  );
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    setMode(initialMode ?? (location.pathname === '/register' ? 'register' : 'login'));
  }, [initialMode, location.pathname]);

  // Select first available department as default when departments load
  useEffect(() => {
    if (!selectedDeptId && departments.length > 0) {
      setSelectedDeptId(departments[0].id);
    }
  }, [departments, selectedDeptId]);

  const selectedDept: Department | undefined = useMemo(
    () => departments.find((d) => d.id === selectedDeptId),
    [departments, selectedDeptId],
  );

  const filteredDepartments = useMemo(() => {
    const q = deptQuery.trim().toLowerCase();
    if (!q) return departments;
    return departments.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        (d.short_name ?? '').toLowerCase().includes(q) ||
        (d.office_location ?? '').toLowerCase().includes(q),
    );
  }, [departments, deptQuery]);

  // Already holding a token? Show who is signed in.
  useEffect(() => {
    if (!hasToken()) return;
    apiGet<User>('/auth/me')
      .then((profile) => {
        setUser(profile);
        setSession(profile);
      })
      .catch(() => setUser(null));
  }, []);

  const switchMode = useCallback(
    (nextMode: AuthMode) => {
      if (busy) return;
      setError(null);
      setNotice(null);
      setMode(nextMode);
      const targetPath = nextMode === 'register' ? '/register' : '/login';
      if (location.pathname !== targetPath) {
        navigate(targetPath, { replace: true });
      }
    },
    [busy, location.pathname, navigate],
  );

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setNotice(null);

    const trimmedEmail = email.trim();
    if (mode === 'register') {
      if (fullName.trim().length < 2) {
        setError('Enter your full name (at least 2 characters).');
        return;
      }
      if (!trimmedEmail || !trimmedEmail.includes('@')) {
        setError('Enter a valid email address.');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters.');
        return;
      }

      const body: RegisterRequest = {
        full_name: fullName.trim(),
        email: trimmedEmail,
        password,
        department_id: selectedDeptId || null,
        level,
        matric_no: matricNo.trim() ? matricNo.trim().toUpperCase() : null,
      };

      setBusy(true);
      try {
        await apiPost<User>('/auth/register', body);
        setMode('login');
        setNotice('Account created! Enter your password to log in.');
        if (location.pathname !== '/login') {
          navigate('/login', { replace: true, state: { registered: true } });
        }
      } catch (e) {
        if (e instanceof ApiError && e.status === 409) {
          setError('An account with that email already exists. Try logging in.');
        } else {
          setError(e instanceof Error ? e.message : 'Could not create the account. Try again.');
        }
      } finally {
        setBusy(false);
      }
      return;
    }

    // Login flow
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }

    setBusy(true);
    try {
      const res = await apiPost<TokenResponse>('/auth/login', {
        email: trimmedEmail,
        password,
      });
      setToken(res.access_token);
      const profile = await apiGet<User>('/auth/me').catch(() => null);
      if (profile) {
        setUser(profile);
        setSession(profile);
      } else {
        navigate('/');
      }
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
    setSession(null);
    setUser(null);
  }

  return (
    <section className="auth-stage" aria-label={mode === 'login' ? 'Log in' : 'Create account'}>
      <Link className="auth-back" to="/">
        &larr; Home
      </Link>

      {/* Full-screen blended FUTA Main Gate background */}
      <div className="auth-stage__bg" aria-hidden="true">
        <picture>
          <source srcSet="/images/gate-360.webp" type="image/webp" media="(max-width: 560px)" />
          <img
            src="/images/gate-577.webp"
            alt=""
            width={577}
            height={368}
            decoding="async"
          />
        </picture>
        <div className="auth-stage__wash" />
        <div className="auth-stage__vignette" />
      </div>

      <div className="auth-stage__content">
        {/* Hero heading floating over the gate crest */}
        <header className="auth-hero">
          <p className="auth-hero__eyebrow">LUTA · FUTA CAMPUS</p>
          <h1 className="auth-hero__title">
            {user
              ? `Welcome, ${user.full_name.split(' ')[0]}.`
              : mode === 'login'
                ? 'Welcome back.'
                : 'Join the FUTA family.'}
          </h1>
          <p className="auth-hero__subtitle">
            {user
              ? 'Your student profile is active on this device.'
              : mode === 'login'
                ? 'Log in to keep your department and saved campus data together.'
                : 'Create an account to personalise department updates. Browsing needs no account.'}
          </p>
        </header>

        {/* See-through Smoked-Glass Bottom Sheet */}
        {user ? (
          <div className="auth-glass">
            <div className="auth-glass__handle" aria-hidden="true" />
            <div className="auth-profile">
              <div className="auth-profile__row">
                <span className="auth-profile__label">Full Name</span>
                <strong className="auth-profile__value">{user.full_name}</strong>
              </div>
              <div className="auth-profile__row">
                <span className="auth-profile__label">Email</span>
                <span className="auth-profile__value">{user.email}</span>
              </div>
              <div className="auth-profile__row">
                <span className="auth-profile__label">Role &amp; Level</span>
                <span className="auth-profile__value">
                  {user.role}
                  {user.level ? ` · ${user.level}L` : ''}
                </span>
              </div>
              {user.matric_no && (
                <div className="auth-profile__row">
                  <span className="auth-profile__label">Matric Number</span>
                  <span className="auth-profile__value">{user.matric_no}</span>
                </div>
              )}
              {user.department_id && (
                <div className="auth-profile__row">
                  <span className="auth-profile__label">Department</span>
                  <span className="auth-profile__value">
                    {departments.find((d) => d.id === user.department_id)?.name ??
                      'Not listed in the saved directory'}
                  </span>
                </div>
              )}
            </div>

            <button type="button" className="auth-cta" onClick={signOut}>
              SIGN OUT
            </button>
          </div>
        ) : (
          <div className="auth-glass">
            <div className="auth-glass__handle" aria-hidden="true" />

            {/* Segmented Toggle: Log In / Create Account */}
            <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                className={`auth-tabs__btn${mode === 'login' ? ' is-active' : ''}`}
                onClick={() => switchMode('login')}
              >
                Log In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                className={`auth-tabs__btn${mode === 'register' ? ' is-active' : ''}`}
                onClick={() => switchMode('register')}
              >
                Create Account
              </button>
            </div>

            {notice && (
              <p className="auth-alert auth-alert--good" role="status">
                {notice}
              </p>
            )}

            {!isOnline && (
              <p className="auth-alert auth-alert--offline" role="status">
                You&rsquo;re offline. Saved campus info still works, but signing in requires a
                connection.
              </p>
            )}

            {error && (
              <p className="auth-alert auth-alert--error" role="alert">
                {error}
              </p>
            )}

            <form className="auth-form" onSubmit={onSubmit} noValidate>
              {mode === 'register' && (
                <label className="auth-field">
                  <span className="auth-field__label">Full Name</span>
                  <div className="auth-input-shell">
                    <input
                      type="text"
                      name="full_name"
                      autoComplete="name"
                      placeholder="Full Name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      disabled={busy}
                      required
                    />
                  </div>
                </label>
              )}

              <label className="auth-field">
                <span className="auth-field__label">Email Address</span>
                <div className="auth-input-shell">
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    inputMode="email"
                    placeholder="Email Address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={busy}
                    required
                  />
                </div>
              </label>

              <label className="auth-field">
                <span className="auth-field__label">
                  {mode === 'register' ? 'Password (min. 8 characters)' : 'Password'}
                </span>
                <div className="auth-input-shell">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    placeholder="Password"
                    minLength={mode === 'register' ? 8 : undefined}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={busy}
                    required
                  />
                  <button
                    type="button"
                    className="auth-pw-toggle"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </label>

              {mode === 'register' && (
                <>
                  {/* Searchable Department Picker Trigger */}
                  <div className="auth-field">
                    <span className="auth-field__label">Department</span>
                    <button
                      type="button"
                      className="auth-input-shell auth-dept-trigger"
                      onClick={() => setDeptSheetOpen(true)}
                      disabled={busy}
                    >
                      <span className="auth-dept-trigger__text">
                        {selectedDept
                          ? `${selectedDept.name}${selectedDept.short_name ? ` (${selectedDept.short_name})` : ''}`
                          : 'Select your department'}
                      </span>
                      <span className="auth-dept-trigger__chevron" aria-hidden="true">
                        ▾
                      </span>
                    </button>
                  </div>

                  {/* Level Chips (100L - 500L) */}
                  <div className="auth-field">
                    <span className="auth-field__label">Level</span>
                    <div className="auth-levels" role="radiogroup" aria-label="Academic level">
                      {LEVELS.map((lvl) => {
                        const active = level === lvl;
                        return (
                          <button
                            key={lvl}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            className={`auth-level-chip${active ? ' is-selected' : ''}`}
                            onClick={() => setLevel(lvl)}
                            disabled={busy}
                          >
                            {lvl}L
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Optional Matriculation Number */}
                  <label className="auth-field">
                    <span className="auth-field__label">
                      Matriculation Number <span className="auth-field__optional">(optional)</span>
                    </span>
                    <div className="auth-input-shell">
                      <input
                        type="text"
                        name="matric_no"
                        placeholder="Matriculation Number (e.g. CSC/26/0001)"
                        value={matricNo}
                        onChange={(e) => setMatricNo(e.target.value)}
                        disabled={busy}
                      />
                    </div>
                  </label>
                </>
              )}

              <button type="submit" className="auth-cta" disabled={busy || !isOnline}>
                {busy
                  ? mode === 'login'
                    ? 'LOGGING IN…'
                    : 'CREATING ACCOUNT…'
                  : mode === 'login'
                    ? 'LOG IN'
                    : 'CREATE ACCOUNT'}
              </button>
            </form>

            {mode === 'login' ? (
              <button
                type="button"
                className="auth-secondary-link"
                onClick={() =>
                  setNotice(
                    'Contact your department admin or visit the ICT centre to reset your password.',
                  )
                }
              >
                Forgot Password?
              </button>
            ) : (
              <button
                type="button"
                className="auth-secondary-link"
                onClick={() => switchMode('login')}
              >
                Already have an account? <strong>Log In</strong>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Searchable Department Bottom Sheet Modal */}
      {deptSheetOpen && (
        <div
          className="auth-sheet-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Select Department"
          onClick={() => setDeptSheetOpen(false)}
        >
          <div className="auth-dept-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="auth-glass__handle" aria-hidden="true" />
            <div className="auth-dept-sheet__header">
              <strong>Select Department</strong>
              <button
                type="button"
                className="auth-dept-sheet__done"
                onClick={() => setDeptSheetOpen(false)}
              >
                Done
              </button>
            </div>

            <div className="auth-input-shell auth-dept-sheet__search">
              <Icon name="search" />
              <input
                type="search"
                placeholder="Search department or code (e.g. CSC, EEE)…"
                aria-label="Search department or code"
                value={deptQuery}
                onChange={(e) => setDeptQuery(e.target.value)}
                autoFocus
              />
            </div>

            <ul className="auth-dept-list">
              {filteredDepartments.length === 0 ? (
                <li className="auth-dept-list__empty">
                  No department matches &ldquo;{deptQuery}&rdquo;.
                </li>
              ) : (
                filteredDepartments.map((dept) => {
                  const isSelected = dept.id === selectedDeptId;
                  return (
                    <li key={dept.id}>
                      <button
                        type="button"
                        className={`auth-dept-item${isSelected ? ' is-selected' : ''}`}
                        onClick={() => {
                          setSelectedDeptId(dept.id);
                          setDeptSheetOpen(false);
                        }}
                      >
                        <span className="auth-dept-item__info">
                          <strong>{dept.name}</strong>
                          <small>
                            {dept.short_name ?? 'FUTA'}
                            {dept.office_location ? ` · ${dept.office_location}` : ''}
                          </small>
                        </span>
                        {isSelected && <span className="auth-dept-item__badge">Selected</span>}
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}