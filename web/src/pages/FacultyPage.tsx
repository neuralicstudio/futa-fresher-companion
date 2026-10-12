// Owner: Frontend. Departments of one faculty. Lecturer/course/timetable screens come later.
import { useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Department, Faculty } from '../api/types';
import { EmptyState, ErrorState, Loading, StaleNotice } from '../components/States';
import VerifiedMeta from '../components/VerifiedMeta';
import Icon from '../components/icons';
import { useCollection } from '../lib/useCollection';
import type { Offline } from '../lib/useCollection';

const readAllFaculties = (offline: Offline) => offline.listFaculties();

/** Fall back to the first letters of the significant words when there is no short name. */
function initials(name: string): string {
  const words = name.replace(/^Sample\s+/i, '').split(/\s+/).filter(Boolean);
  const picked = words.filter((w) => !/of|the|and/i.test(w)).slice(0, 2);
  return (picked.length ? picked : words.slice(0, 2)).map((w) => w[0]).join('').toUpperCase();
}

export default function FacultyPage() {
  const { facultyId = '' } = useParams();

  const readDepartments = useCallback(
    (offline: Offline) => offline.listDepartments(facultyId),
    [facultyId],
  );

  const faculties = useCollection<Faculty>('faculties', readAllFaculties);
  const { items, state, stale, error, refresh } = useCollection<Department>(
    'departments',
    readDepartments,
  );

  const faculty = faculties.items.find((f) => f.id === facultyId);

  return (
    <>
      <Link className="back" to="/academics">
        <Icon name="chevron" />
        All faculties
      </Link>
      <h1>{faculty?.name ?? 'Faculty'}</h1>
      {faculty && (
        <p className="muted lead">Departments you can study in this faculty.</p>
      )}

      {state === 'loading' && <Loading label="Loading departments…" />}
      {state === 'error' && error && <ErrorState message={error} onRetry={refresh} />}
      {stale && <StaleNotice />}

      {state === 'ready' && items.length === 0 && (
        <EmptyState title="No departments listed yet">
          <p className="muted">This faculty is here, but its departments are not added yet.</p>
        </EmptyState>
      )}

      <ul className="cards">
        {items.map((dept) => (
          <li key={dept.id} className="card card--row card--static">
            <span className="tile tile--gold">{dept.short_name ?? initials(dept.name)}</span>
            <span className="card__body">
              <span className="card__title card__lead">{dept.name}</span>
              {dept.hod_name && <span className="muted">HOD: {dept.hod_name}</span>}
              {dept.office_location && <span className="muted">{dept.office_location}</span>}
              <VerifiedMeta verification={dept.verification} updatedAt={dept.updated_at} />
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}