// Owner: Admin/Data + Frontend. Lazy-loaded verification queue & announcement publisher.
import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { apiPost, isAdmin } from '../api/client';
import type {
  AnnouncementCreate,
  AnnouncementScope,
  Building,
  ClassRep,
  Department,
  Lecturer,
  VerificationStatus,
  VerifyRequest,
} from '../api/types';
import { EmptyState, ErrorState, Loading, StaleNotice } from '../components/States';
import VerifiedMeta from '../components/VerifiedMeta';
import { useCollection, type Offline } from '../lib/useCollection';

const readDepartments = (offline: Offline) => offline.listDepartments();
const readLecturers = (offline: Offline) => offline.listLecturers();
const readClassReps = (offline: Offline) => offline.listClassReps();
const readBuildings = (offline: Offline) => offline.listBuildings();

type QueueItem = {
  entityType: VerifyRequest['entity_type'];
  id: string;
  title: string;
  subtitle: string;
  status: VerificationStatus;
  source?: string | null;
  updatedAt: string;
};

export default function Admin() {
  // Client-side only. The server re-checks the role on every /admin/* call.
  return isAdmin() ? <AdminWorkspace /> : <AdminGate />;
}

/** Shown to a signed-out visitor or a student who typed the URL. */
function AdminGate() {
  return (
    <div className="glass-page">
      <header className="page-head">
        <p className="page-head__kicker">Verification</p>
        <h1 className="page-head__title">Admin workspace</h1>
        <p className="page-head__sub">This area is for staff accounts.</p>
      </header>
      <div className="glass-card">
        <EmptyState title="This area is for staff only.">
          <p className="muted">
            Verification and announcements are limited to department admins, faculty admins,
            SUG officers and super admins.
          </p>
          <Link className="btn btn--ghost" to="/login">
            Sign in with a staff account
          </Link>
        </EmptyState>
      </div>
    </div>
  );
}

function AdminWorkspace() {
  const depts = useCollection<Department>('departments', readDepartments);
  const lecturers = useCollection<Lecturer>('lecturers', readLecturers);
  const reps = useCollection<ClassRep>('class_reps', readClassReps);
  const buildings = useCollection<Building>('buildings', readBuildings);

  const [tab, setTab] = useState<'queue' | 'announce'>('queue');
  const [filter, setFilter] = useState<'unverified' | 'all'>('unverified');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Post Announcement form state
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [scope, setScope] = useState<AnnouncementScope>('university');
  const [posting, setPosting] = useState(false);

  const queueItems = useMemo<QueueItem[]>(() => {
    const list: QueueItem[] = [];
    for (const r of reps.items) {
      list.push({
        entityType: 'class_reps',
        id: r.id,
        title: `${r.full_name} (${r.level}L Class Rep)`,
        subtitle: r.contact ? `Contact: ${r.contact}` : 'Contact hidden (NDPR consent pending)',
        status: r.verification.status,
        source: r.verification.source,
        updatedAt: r.updated_at,
      });
    }
    for (const l of lecturers.items) {
      list.push({
        entityType: 'lecturers',
        id: l.id,
        title: `${l.title ? `${l.title} ` : ''}${l.full_name}`,
        subtitle: l.office_location ?? 'Office location not set',
        status: l.verification.status,
        source: l.verification.source,
        updatedAt: l.updated_at,
      });
    }
    for (const b of buildings.items) {
      list.push({
        entityType: 'buildings',
        id: b.id,
        title: b.name,
        subtitle: b.description ?? b.type,
        status: b.verification.status,
        source: b.verification.source,
        updatedAt: b.updated_at,
      });
    }
    for (const d of depts.items) {
      list.push({
        entityType: 'departments',
        id: d.id,
        title: `${d.short_name ?? 'DEPT'} · ${d.name}`,
        subtitle: d.hod_name ? `HOD: ${d.hod_name}` : 'Department record',
        status: d.verification.status,
        source: d.verification.source,
        updatedAt: d.updated_at,
      });
    }
    return filter === 'unverified'
      ? list.filter((item) => item.status !== 'verified')
      : list;
  }, [reps.items, lecturers.items, buildings.items, depts.items, filter]);

  async function handleVerify(
    item: QueueItem,
    nextStatus: VerificationStatus,
  ) {
    setBusyId(item.id);
    setToast(null);
    try {
      const payload: VerifyRequest = {
        entity_type: item.entityType,
        entity_id: item.id,
        status: nextStatus,
        source: item.source ?? 'Admin verification check',
      };
      await apiPost('/admin/verify', payload);
      await Promise.all([
        reps.refresh(),
        lecturers.refresh(),
        buildings.refresh(),
        depts.refresh(),
      ]);
      setToast(`Marked "${item.title}" as ${nextStatus}.`);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  async function handlePostAnnouncement(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setPosting(true);
    setToast(null);
    try {
      const payload: AnnouncementCreate = {
        title: title.trim(),
        body: body.trim(),
        scope,
      };
      await apiPost('/announcements', payload);
      setTitle('');
      setBody('');
      setToast('Announcement published and verified.');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setPosting(false);
    }
  }

  const isLoading =
    depts.state === 'loading' ||
    lecturers.state === 'loading' ||
    reps.state === 'loading';

  return (
    <div className="glass-page">
      <header className="page-head">
        <div className="glass-card__top">
          <span className="pill-badge pill-badge--gold">STAFF ONLY</span>
          <span className="pill-badge pill-badge--maroon">YOUR SCOPE</span>
        </div>
        <p className="page-head__kicker">Verification</p>
        <h1 className="page-head__title">Admin workspace</h1>
        <p className="page-head__sub">
          Review records and publish updates for the school or department assigned to your account.
        </p>
      </header>

      <div className="hub-tabs" role="tablist" aria-label="Admin workspace">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'queue'}
          className={`hub-tabs__btn${tab === 'queue' ? ' is-active' : ''}`}
          onClick={() => setTab('queue')}
        >
          Verify Queue ({queueItems.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'announce'}
          className={`hub-tabs__btn${tab === 'announce' ? ' is-active' : ''}`}
          onClick={() => setTab('announce')}
        >
          Post Update
        </button>
      </div>

      {toast && (
        <div className="admin-toast" role="status">
          {toast}
        </div>
      )}

      {(depts.stale || reps.stale) && <StaleNotice />}

      {tab === 'queue' && (
        <>
          <div className="chip-row" role="tablist" aria-label="Queue filter">
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'unverified'}
              className={`chip-pill${filter === 'unverified' ? ' is-active' : ''}`}
              onClick={() => setFilter('unverified')}
            >
              Needs Verification
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'all'}
              className={`chip-pill${filter === 'all' ? ' is-active' : ''}`}
              onClick={() => setFilter('all')}
            >
              All Records
            </button>
          </div>

          {isLoading && <Loading label="Loading verification queue…" />}
          {depts.state === 'error' && depts.error && (
            <ErrorState message={depts.error} onRetry={depts.refresh} />
          )}

          {!isLoading && queueItems.length === 0 && (
            <EmptyState title="All records verified!">
              <p className="muted">
                Switch to &ldquo;All Records&rdquo; to review or mark outdated entries.
              </p>
            </EmptyState>
          )}

          <ul className="glass-list">
            {queueItems.map((item) => (
              <li key={`${item.entityType}-${item.id}`} className="glass-card">
                <div className="glass-card__top">
                  <span className="pill-badge pill-badge--maroon">
                    {item.entityType.replace('_', ' ')}
                  </span>
                  <span className="pill-badge pill-badge--gold">PENDING REVIEW</span>
                </div>
                <strong className="glass-card__title">{item.title}</strong>
                <p className="glass-card__body">{item.subtitle}</p>
                <VerifiedMeta
                  verification={{
                    status: item.status,
                    source: item.source ?? null,
                  }}
                  updatedAt={item.updatedAt}
                />
                <div className="admin-actions">
                  <button
                    type="button"
                    className="admin-btn admin-btn--outdated"
                    disabled={busyId === item.id}
                    onClick={() => handleVerify(item, 'outdated')}
                  >
                    ✕ Flag / Reject
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn--verify"
                    disabled={busyId === item.id}
                    onClick={() => handleVerify(item, 'verified')}
                  >
                    ✓ Verify &amp; Publish
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {tab === 'announce' && (
        <form className="glass-card auth-form" onSubmit={handlePostAnnouncement}>
          <div className="auth-field">
            <label className="auth-field__label" htmlFor="ann-title">
              Headline
            </label>
            <div className="auth-input-shell">
              <input
                id="ann-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. 100L Biometric Capture Extended"
              />
            </div>
          </div>

          <div className="auth-field">
            <span className="auth-field__label">Scope</span>
            <div className="chip-row">
              {(['university', 'faculty', 'department', 'sug'] as AnnouncementScope[]).map(
                (s) => (
                  <button
                    key={s}
                    type="button"
                    className={`chip-pill${scope === s ? ' is-active' : ''}`}
                    onClick={() => setScope(s)}
                  >
                    {s.toUpperCase()}
                  </button>
                ),
              )}
            </div>
          </div>

          <div className="auth-field">
            <label className="auth-field__label" htmlFor="ann-body">
              Verified Details &amp; Venue
            </label>
            <textarea
              id="ann-body"
              rows={4}
              required
              className="admin-textarea"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Include exact venue, date, and official source…"
            />
          </div>

          <button type="submit" className="auth-cta" disabled={posting}>
            {posting ? 'Publishing…' : 'Publish Verified Update'}
          </button>
        </form>
      )}
    </div>
  );
}
