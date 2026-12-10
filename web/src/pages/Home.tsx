// Owner: Frontend. Home dashboard: quick actions + latest campus updates from offline cache.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiGet, hasToken } from '../api/client';
import type { Announcement, Faculty, User } from '../api/types';
import { EmptyState, ErrorState, Loading, StaleNotice } from '../components/States';
import VerifiedMeta from '../components/VerifiedMeta';
import Icon, { type IconName } from '../components/icons';
import { rankHomeUpdates } from '../lib/homeUpdates';
import { useCollection, useIsOnline, type Offline } from '../lib/useCollection';
import { useSyncView } from '../lib/syncStatus';

const readAnnouncements = (offline: Offline) => offline.listAnnouncements();
const readFaculties = (offline: Offline) => offline.listFaculties();

export const HOME_HERO_GATE = {
  srcSmall: '/images/gate-360.webp',
  srcLarge: '/images/gate-577.webp',
  width: 577,
  height: 368,
  alt: 'FUTA South Gate main entrance arch in Akure',
  caption: 'FUTA South Gate · Akure',
} as const;

const QUICK_ACTIONS: {
  to: string;
  title: string;
  subtitle: string;
  icon: IconName;
}[] = [
  {
    to: '/academics',
    title: 'Schools',
    subtitle: '10 schools · 65 departments',
    icon: 'academics',
  },
  {
    to: '/map',
    title: 'Campus Map',
    subtitle: 'Buildings & walking routes',
    icon: 'map',
  },
  {
    to: '/announcements',
    title: 'Updates',
    subtitle: 'Official circulars & notices',
    icon: 'announcements',
  },
  {
    to: '/academics?tab=timetable',
    title: 'Timetable',
    subtitle: '100L–500L lecture slots',
    icon: 'calendar',
  },
];

function formatRelative(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs)) return 'Recently';
  const mins = Math.max(1, Math.round(diffMs / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

function formatLastSync(iso: string | null): string {
  if (!iso) return 'Tap to sync';
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs)) return 'Tap to sync';
  const mins = Math.max(0, Math.round(diffMs / 60000));
  if (mins < 1) return 'Synced just now';
  if (mins < 60) return `Synced ${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `Synced ${hrs}h ago`;
  return `Synced ${Math.round(hrs / 24)}d ago`;
}

export default function Home() {
  const isOnline = useIsOnline();
  const { items, state, stale, error, refresh } = useCollection<Announcement>(
    'announcements',
    readAnnouncements,
  );
  const faculties = useCollection<Faculty>('faculties', readFaculties);
  const { progress } = useSyncView();
  const isSyncing = progress.running;
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  useEffect(() => {
    if (!hasToken()) return;
    let alive = true;
    apiGet<User>('/auth/me')
      .then((user) => {
        if (alive) setCurrentUser(user);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    const readLastSync = () => {
      void import('../lib/offline')
        .then((offline) => offline.getLastSyncTime())
        .then((iso) => {
          if (alive) setLastSync(iso);
        })
        .catch(() => {});
    };

    readLastSync();
    window.addEventListener('futa-sync-complete', readLastSync);
    return () => {
      alive = false;
      window.removeEventListener('futa-sync-complete', readLastSync);
    };
  }, []);

  async function handleSync() {
    if (!isOnline || isSyncing) return;
    try {
      const offline = await import('../lib/offline');
      await offline.syncReferenceData();
      setLastSync(await offline.getLastSyncTime());
    } catch {
      // SyncNotice explains the failure. Keep the last true timestamp.
    }
  }

  function scopeLabel(a: Announcement): { text: string; variant: 'maroon' | 'gold' } {
    if (a.scope === 'university') return { text: 'UNIVERSITY', variant: 'maroon' };
    if (a.scope === 'sug') return { text: 'SUG', variant: 'gold' };
    if (a.scope === 'faculty' && a.faculty_id) {
      const fac = faculties.items.find((f) => f.id === a.faculty_id);
      return { text: fac?.short_name ?? 'SCHOOL', variant: 'gold' };
    }
    if (a.scope === 'department') return { text: 'DEPARTMENT', variant: 'gold' };
    return { text: a.scope.toUpperCase(), variant: 'gold' };
  }

  const featuredUpdates = rankHomeUpdates(items, currentUser, 3);

  return (
    <div className="glass-page">
      <header className="home-hero home-hero--photo">
        <figure className="home-hero__media">
          <picture>
            <source media="(max-width: 560px)" srcSet={HOME_HERO_GATE.srcSmall} type="image/webp" />
            <img
              src={HOME_HERO_GATE.srcLarge}
              alt={HOME_HERO_GATE.alt}
              width={HOME_HERO_GATE.width}
              height={HOME_HERO_GATE.height}
              fetchPriority="high"
              decoding="async"
            />
          </picture>
          <figcaption className="home-hero__caption">{HOME_HERO_GATE.caption}</figcaption>
        </figure>
        <div className="home-hero__content">
          <p className="home-hero__eyebrow">FUTA · FIRST WEEK</p>
          <h1 className="home-hero__title">Welcome, Fresher.</h1>
          <div className="home-hero__actions">
            <Link className="home-map-cta" to="/map">
              <Icon name="map" />
              Open campus map
              <span className="home-map-cta__chev">
                <Icon name="chevron" />
              </span>
            </Link>
            <button
              type="button"
              className="home-sync-pill"
              onClick={handleSync}
              title={
                !isOnline
                  ? 'Saved campus data is available offline'
                  : isSyncing
                    ? 'Saving the latest campus data'
                    : 'Tap to sync the latest campus data'
              }
              aria-busy={isSyncing}
            >
              <span className={`home-sync-pill__dot${isOnline ? '' : ' is-offline'}`} />
              {!isOnline
                ? 'Offline mode'
                : isSyncing
                  ? 'Syncing…'
                  : formatLastSync(lastSync)}
            </button>
          </div>
        </div>
      </header>

      {/* Four primary shortcuts */}
      <section aria-label="Quick actions" className="quick-grid">
        {QUICK_ACTIONS.map((item) => (
          <Link key={item.title} to={item.to} className="glass-tile">
            <span className="glass-tile__icon">
              <Icon name={item.icon} />
            </span>
            <strong className="glass-tile__title">{item.title}</strong>
            <span className="glass-tile__sub">{item.subtitle}</span>
          </Link>
        ))}
      </section>

      {/* Latest updates */}
      <section className="home-updates" aria-labelledby="updates-heading">
        <div className="section-head">
          <h2 id="updates-heading">Latest updates</h2>
          <Link to="/announcements" className="section-head__link">
            See all &rarr;
          </Link>
        </div>

        {state === 'loading' && <Loading label="Loading updates…" />}
        {state === 'error' && error && <ErrorState message={error} onRetry={refresh} />}
        {stale && <StaleNotice />}

        {state === 'ready' && items.length === 0 && (
          <EmptyState title="No updates yet">
            <p className="muted">Verified announcements from the Registry and SUG appear here.</p>
          </EmptyState>
        )}

        <ul className="glass-list">
          {featuredUpdates.map((a) => {
            const badge = scopeLabel(a);
            return (
              <li key={a.id} className="glass-card">
                <div className="glass-card__top">
                  <span className={`pill-badge pill-badge--${badge.variant}`}>{badge.text}</span>
                  <span className="glass-card__time">{formatRelative(a.published_at)}</span>
                </div>
                <strong className="glass-card__title">{a.title}</strong>
                <p className="glass-card__body">{a.body}</p>
                <VerifiedMeta verification={a.verification} updatedAt={a.updated_at} />
              </li>
            );
          })}
        </ul>
      </section>

      <section className="glass-card glass-card--cta">
        <div>
          <strong className="glass-card__title">Make LUTA yours</strong>
          <p className="glass-card__body">
            Sign in with your FUTA department and level for updates that match you. Browsing stays
            open without an account.
          </p>
        </div>
        <Link className="auth-cta" to="/login">
          Log In / Create Account
        </Link>
      </section>
    </div>
  );
}