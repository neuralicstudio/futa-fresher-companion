// Owner: Frontend. Read from the offline cache, newest first.
import type { Announcement } from '../api/types';
import { EmptyState, ErrorState, Loading, StaleNotice } from '../components/States';
import VerifiedMeta from '../components/VerifiedMeta';
import type { Offline } from '../lib/useCollection';
import { useCollection } from '../lib/useCollection';

const read = (offline: Offline) => offline.listAnnouncements();

function formatWhen(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString();
}

export default function Announcements() {
  const { items, state, stale, error, refresh } = useCollection<Announcement>('announcements', read);

  return (
    <>
      <h1>Announcements</h1>
      <p className="muted lead">Newest first, from the SUG and the university.</p>

      {state === 'loading' && <Loading label="Loading announcements…" />}
      {state === 'error' && error && <ErrorState message={error} onRetry={refresh} />}
      {stale && <StaleNotice />}

      {state === 'ready' && items.length === 0 && (
        <EmptyState title="Nothing posted yet">
          <p className="muted">Pull down on a slow connection to refresh.</p>
        </EmptyState>
      )}

      <ul className="cards">
        {items.map((a) => (
          <li key={a.id} className="card">
            <span className="scope">{a.scope}</span>
            <span className="card__title card__lead">{a.title}</span>
            <span className="muted">{formatWhen(a.published_at)}</span>
            <p>{a.body}</p>
            <VerifiedMeta verification={a.verification} updatedAt={a.updated_at} />
          </li>
        ))}
      </ul>
    </>
  );
}