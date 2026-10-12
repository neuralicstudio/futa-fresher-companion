// Owner: Frontend. Faculties -> departments, read from the offline cache.
import { Link } from 'react-router-dom';
import type { Faculty } from '../api/types';
import { EmptyState, ErrorState, Loading, StaleNotice } from '../components/States';
import VerifiedMeta from '../components/VerifiedMeta';
import type { Offline } from '../lib/useCollection';
import { useCollection } from '../lib/useCollection';

const read = (offline: Offline) => offline.listFaculties();

export default function Academics() {
  const { items, state, stale, error, refresh } = useCollection<Faculty>('faculties', read);

  return (
    <>
      <h1>Academics</h1>
      <p className="muted lead">Pick your faculty to see its departments.</p>

      {state === 'loading' && <Loading label="Loading faculties…" />}
      {state === 'error' && error && <ErrorState message={error} onRetry={refresh} />}
      {stale && <StaleNotice />}

      {state === 'ready' && items.length === 0 && (
        <EmptyState title="No faculties yet">
          <p className="muted">Information is added as it is verified. Check back soon.</p>
        </EmptyState>
      )}

      <ul className="cards">
        {items.map((faculty) => (
          <li key={faculty.id}>
            <Link className="card" to={`/academics/${faculty.id}`}>
              <span className="card__title">{faculty.name}</span>
              {faculty.short_name && <span className="muted">{faculty.short_name}</span>}
              <VerifiedMeta verification={faculty.verification} updatedAt={faculty.updated_at} />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}