// Owner: Frontend. Faculties -> departments, read from the offline cache.
import { Link } from 'react-router-dom';
import type { Faculty } from '../api/types';
import { EmptyState, ErrorState, Loading, StaleNotice } from '../components/States';
import VerifiedMeta from '../components/VerifiedMeta';
import Icon from '../components/icons';
import type { Offline } from '../lib/useCollection';
import { useCollection } from '../lib/useCollection';

const read = (offline: Offline) => offline.listFaculties();

/** Fall back to the first letters of the significant words when there is no short name. */
function initials(name: string): string {
  const words = name.replace(/^Sample\s+/i, '').split(/\s+/).filter(Boolean);
  const picked = words.filter((w) => !/of|the|and/i.test(w)).slice(0, 2);
  return (picked.length ? picked : words.slice(0, 2)).map((w) => w[0]).join('').toUpperCase();
}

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
            <Link className="card card--row" to={`/academics/${faculty.id}`}>
              <span className="tile">{faculty.short_name ?? initials(faculty.name)}</span>
              <span className="card__body">
                <span className="card__title card__lead">{faculty.name}</span>
                <VerifiedMeta
                  verification={faculty.verification}
                  updatedAt={faculty.updated_at}
                />
              </span>
              <Icon name="chevron" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}