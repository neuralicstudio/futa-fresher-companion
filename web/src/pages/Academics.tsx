// Owner: Frontend. Faculties -> departments with instant offline search & filter chips.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Department, Faculty } from '../api/types';
import { EmptyState, ErrorState, Loading, StaleNotice } from '../components/States';
import VerifiedMeta from '../components/VerifiedMeta';
import Icon from '../components/icons';
import { useCollection, type Offline } from '../lib/useCollection';

const readFaculties = (offline: Offline) => offline.listFaculties();
const readDepartments = (offline: Offline) => offline.listDepartments();

// Only the school photos that have been supplied are used. Other schools keep a
// typographic code tile so the list never pretends to have a building photo.
const FACULTY_PHOTOS: Record<string, { src: string; alt: string }> = {
  SOC: {
    src: '/images/faculty/soc.webp',
    alt: 'School of Computing building',
  },
  SESE: {
    src: '/images/faculty/sese.webp',
    alt: 'School of Electrical and Systems Engineering building',
  },
  SIMME: {
    src: '/images/faculty/simme.webp',
    alt: 'School of Infrastructural, Minerals and Manufacturing Engineering building',
  },
  SET: {
    src: '/images/faculty/set.webp',
    alt: 'School of Environmental Technology building',
  },
  SPS: {
    src: '/images/faculty/sps.webp',
    alt: 'School of Physical Sciences building',
  },
};

function initials(name: string): string {
  const words = name.replace(/^Sample\s+/i, '').split(/\s+/).filter(Boolean);
  const picked = words.filter((w) => !/of|the|and/i.test(w)).slice(0, 3);
  return (picked.length ? picked : words.slice(0, 2)).map((w) => w[0]).join('').toUpperCase();
}

export default function Academics() {
  const {
    items: faculties,
    state,
    stale,
    error,
    refresh,
  } = useCollection<Faculty>('faculties', readFaculties);
  const { items: departments } = useCollection<Department>('departments', readDepartments);

  const [query, setQuery] = useState('');
  const [selectedFacultyId, setSelectedFacultyId] = useState<string>('all');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  function isExpanded(facultyId: string, index: number): boolean {
    if (query.trim().length > 0 || selectedFacultyId !== 'all') return true;
    if (expandedIds[facultyId] !== undefined) return expandedIds[facultyId];
    return index === 0; // Expand the first faculty by default just like the mockup
  }

  function toggleFaculty(facultyId: string, currentlyOpen: boolean) {
    setExpandedIds((prev) => ({ ...prev, [facultyId]: !currentlyOpen }));
  }

  const filteredFaculties = useMemo(() => {
    const q = query.trim().toLowerCase();
    return faculties.filter((fac) => {
      if (selectedFacultyId !== 'all' && fac.id !== selectedFacultyId) return false;
      if (!q) return true;
      const facMatch =
        fac.name.toLowerCase().includes(q) ||
        (fac.short_name?.toLowerCase().includes(q) ?? false);
      if (facMatch) return true;
      return departments.some(
        (d) =>
          d.faculty_id === fac.id &&
          (d.name.toLowerCase().includes(q) ||
            (d.short_name?.toLowerCase().includes(q) ?? false) ||
            (d.hod_name?.toLowerCase().includes(q) ?? false)),
      );
    });
  }, [faculties, departments, query, selectedFacultyId]);

  return (
    <div className="glass-page">
      <header className="page-head">
        <p className="page-head__kicker">Academics</p>
        <h1 className="page-head__title">
          10 schools.
          <br />
          <em>65 departments.</em>
        </h1>
        <p className="page-head__sub">
          Find your school, department and the people who can help.
        </p>
      </header>

      <div className="glass-search">
        <Icon name="search" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search a school, department or HOD…"
          aria-label="Search schools, departments, or HODs"
        />
      </div>

      {/* Horizontal Faculty Filter Chips */}
      <div className="chip-row" role="tablist" aria-label="Filter by school">
        <button
          type="button"
          role="tab"
          aria-selected={selectedFacultyId === 'all'}
          className={`chip-pill${selectedFacultyId === 'all' ? ' is-active' : ''}`}
          onClick={() => setSelectedFacultyId('all')}
        >
          All schools
        </button>
        {faculties.map((fac) => {
          const code = fac.short_name ?? initials(fac.name);
          const active = selectedFacultyId === fac.id;
          return (
            <button
              key={fac.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`chip-pill${active ? ' is-active' : ''}`}
              onClick={() => setSelectedFacultyId(active ? 'all' : fac.id)}
            >
              {code}
            </button>
          );
        })}
      </div>

      {state === 'loading' && <Loading label="Loading faculties…" />}
      {state === 'error' && error && <ErrorState message={error} onRetry={refresh} />}
      {stale && <StaleNotice />}

      {state === 'ready' && filteredFaculties.length === 0 && (
        <EmptyState title="No matching schools or departments">
          <p className="muted">Try another search term or switch back to All schools.</p>
        </EmptyState>
      )}

      <ul className="glass-list">
        {filteredFaculties.map((faculty, idx) => {
          const code = faculty.short_name ?? initials(faculty.name);
          const q = query.trim().toLowerCase();
          const facDepts = departments.filter((d) => {
            if (d.faculty_id !== faculty.id) return false;
            if (!q) return true;
            return (
              d.name.toLowerCase().includes(q) ||
              (d.short_name?.toLowerCase().includes(q) ?? false) ||
              (d.hod_name?.toLowerCase().includes(q) ?? false) ||
              faculty.name.toLowerCase().includes(q) ||
              (faculty.short_name?.toLowerCase().includes(q) ?? false)
            );
          });
          const open = isExpanded(faculty.id, idx);
          const photo = FACULTY_PHOTOS[code];

          return (
            <li key={faculty.id} className="glass-card glass-card--faculty">
              {photo ? (
                <div className="school-photo">
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    width={780}
                    height={400}
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="school-code">{code}</span>
                  <span className="school-status">
                    <span className={`badge badge--${faculty.verification.status}`}>
                      {faculty.verification.status}
                    </span>
                  </span>
                </div>
              ) : (
                <div className="school-photo school-photo--plain">
                  <strong aria-hidden="true">{code}</strong>
                  <span className="school-status">
                    <span className={`badge badge--${faculty.verification.status}`}>
                      {faculty.verification.status}
                    </span>
                  </span>
                </div>
              )}

              <div className="faculty-accordion__head">
                <button
                  type="button"
                  className="faculty-accordion__trigger"
                  aria-expanded={open}
                  onClick={() => toggleFaculty(faculty.id, open)}
                >
                  <div className="faculty-accordion__main">
                    {!photo && <div className="faculty-badge-icon">{code}</div>}
                    <div>
                      <strong className="faculty-accordion__name">{faculty.name}</strong>
                      <p className="faculty-accordion__sub">
                        {facDepts.length} {facDepts.length === 1 ? 'department' : 'departments'}
                      </p>
                    </div>
                  </div>
                  <span className="faculty-accordion__meta">
                    <span className={`chevron-rot${open ? ' is-open' : ''}`}>
                      <Icon name="chevron" />
                    </span>
                  </span>
                </button>
              </div>

              {open && (
                <div className="faculty-accordion__body">
                  {facDepts.length === 0 ? (
                    <p className="muted" style={{ padding: '6px 4px' }}>
                      No departments listed yet for this school.
                    </p>
                  ) : (
                    <ul className="dept-sublist">
                      {facDepts.map((dept) => (
                        <li key={dept.id}>
                          <Link
                            to={`/academics/${faculty.id}?dept=${dept.id}`}
                            className="dept-item"
                          >
                            <span>
                              {dept.name}
                              {dept.short_name ? ` (${dept.short_name})` : ''}
                            </span>
                            <span>&rarr;</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="faculty-accordion__foot">
                    <VerifiedMeta
                      verification={faculty.verification}
                      updatedAt={faculty.updated_at}
                    />
                    <Link to={`/academics/${faculty.id}`} className="section-head__link">
                      Open school hub →
                    </Link>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}