// Owner: Frontend. Read from the offline cache, newest first, with scope filter chips.
import { useState } from 'react';
import type { Announcement, AnnouncementScope, Faculty } from '../api/types';
import { EmptyState, ErrorState, Loading, StaleNotice } from '../components/States';
import VerifiedMeta from '../components/VerifiedMeta';
import { useCollection, type Offline } from '../lib/useCollection';

const readAnnouncements = (offline: Offline) => offline.listAnnouncements();
const readFaculties = (offline: Offline) => offline.listFaculties();

function formatWhen(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export default function Announcements() {
  const { items, state, stale, error, refresh } = useCollection<Announcement>(
    'announcements',
    readAnnouncements,
  );
  const faculties = useCollection<Faculty>('faculties', readFaculties);
  const [scopeFilter, setScopeFilter] = useState<'all' | AnnouncementScope>('all');

  const visible =
    scopeFilter === 'all' ? items : items.filter((a) => a.scope === scopeFilter);

  function badgeInfo(a: Announcement): { label: string; variant: 'maroon' | 'gold' } {
    if (a.scope === 'university') return { label: 'UNIVERSITY', variant: 'maroon' };
    if (a.scope === 'faculty' && a.faculty_id) {
      const f = faculties.items.find((fac) => fac.id === a.faculty_id);
      return { label: f?.short_name ?? 'FACULTY', variant: 'gold' };
    }
    return { label: a.scope.toUpperCase(), variant: 'gold' };
  }

  return (
    <div className="glass-page">
      <header className="page-head">
        <p className="page-head__kicker">Updates</p>
        <h1 className="page-head__title">Campus updates</h1>
        <p className="page-head__sub">
          Official circulars and notices. Every card carries its status, source and date.
        </p>
      </header>

      <div className="chip-row" role="tablist" aria-label="Filter announcements by scope">
        {(
          [
            ['all', 'All'],
            ['university', 'University'],
            ['sug', 'SUG'],
            ['faculty', 'Faculty'],
            ['department', 'Dept'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={scopeFilter === key}
            className={`chip-pill${scopeFilter === key ? ' is-active' : ''}`}
            onClick={() => setScopeFilter(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {state === 'loading' && <Loading label="Loading announcements…" />}
      {state === 'error' && error && <ErrorState message={error} onRetry={refresh} />}
      {stale && <StaleNotice />}

      {state === 'ready' && visible.length === 0 && (
        <EmptyState title="Nothing posted for this filter">
          <p className="muted">Switch back to All Updates or pull down to refresh.</p>
        </EmptyState>
      )}

      <ul className="glass-list">
        {visible.map((a) => {
          const badge = badgeInfo(a);
          return (
            <li key={a.id} className="glass-card">
              <div className="glass-card__top">
                <span className={`pill-badge pill-badge--${badge.variant}`}>{badge.label}</span>
                <span className="glass-card__time">{formatWhen(a.published_at)}</span>
              </div>
              <strong className="glass-card__title">{a.title}</strong>
              <p className="glass-card__body">{a.body}</p>
              <VerifiedMeta verification={a.verification} updatedAt={a.updated_at} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}