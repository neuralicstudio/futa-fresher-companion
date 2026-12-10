// Owner: Frontend. Faculty & Department Hub: Courses, Lecturers, Class Reps, and Timetable from offline cache.
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import type {
  ClassRep,
  Course,
  Department,
  Faculty,
  Lecturer,
  TimetableEntry,
} from '../api/types';
import { EmptyState, ErrorState, Loading, StaleNotice } from '../components/States';
import VerifiedMeta from '../components/VerifiedMeta';
import Icon from '../components/icons';
import { FACULTY_PHOTO_SIZE, getFacultyPhoto } from '../lib/facultyPhotos';
import { useCollection, type Offline } from '../lib/useCollection';

const readAllFaculties = (offline: Offline) => offline.listFaculties();
const LEVELS = [100, 200, 300, 400, 500] as const;
const DAYS = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

type HubTab = 'all' | 'courses' | 'lecturers' | 'reps' | 'timetable';

export default function FacultyPage() {
  const { facultyId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const deptParam = searchParams.get('dept') ?? '';
  const tabParam = (searchParams.get('tab') as HubTab | null) ?? 'all';

  const [selectedLevel, setSelectedLevel] = useState<number>(100);
  const [activeTab, setActiveTab] = useState<HubTab>(
    ['all', 'courses', 'lecturers', 'reps', 'timetable'].includes(tabParam) ? tabParam : 'all',
  );
  const [revealedRepId, setRevealedRepId] = useState<string | null>(null);

  const readDepartments = useCallback(
    (offline: Offline) => offline.listDepartments(facultyId),
    [facultyId],
  );

  const faculties = useCollection<Faculty>('faculties', readAllFaculties);
  const {
    items: departments,
    state,
    stale,
    error,
    refresh,
  } = useCollection<Department>('departments', readDepartments);

  const faculty = faculties.items.find((f) => f.id === facultyId);
  const activeDept =
    departments.find((d) => d.id === deptParam) ?? departments[0] ?? undefined;
  const activeDeptId = activeDept?.id ?? '';

  useEffect(() => {
    if (tabParam && ['all', 'courses', 'lecturers', 'reps', 'timetable'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  const readCourses = useCallback(
    (offline: Offline) =>
      activeDeptId ? offline.listCourses(activeDeptId) : Promise.resolve([]),
    [activeDeptId],
  );
  const readLecturers = useCallback(
    (offline: Offline) =>
      activeDeptId ? offline.listLecturers(activeDeptId) : Promise.resolve([]),
    [activeDeptId],
  );
  const readReps = useCallback(
    (offline: Offline) =>
      activeDeptId ? offline.listClassReps(activeDeptId) : Promise.resolve([]),
    [activeDeptId],
  );
  const readTimetable = useCallback(
    (offline: Offline) =>
      activeDeptId ? offline.listTimetable(activeDeptId) : Promise.resolve([]),
    [activeDeptId],
  );

  const coursesCol = useCollection<Course>('courses', readCourses);
  const lecturersCol = useCollection<Lecturer>('lecturers', readLecturers);
  const repsCol = useCollection<ClassRep>('class_reps', readReps);
  const timetableCol = useCollection<TimetableEntry>('timetable_entries', readTimetable);

  const levelCourses = coursesCol.items.filter((c) => c.level === selectedLevel);
  const visibleCourses = levelCourses.length > 0 ? levelCourses : coursesCol.items;

  const levelReps = repsCol.items.filter((r) => r.level === selectedLevel);
  const visibleReps = levelReps.length > 0 ? levelReps : repsCol.items;

  const levelTimetable = timetableCol.items.filter((t) => t.level === selectedLevel);
  const visibleTimetable = levelTimetable.length > 0 ? levelTimetable : timetableCol.items;

  function selectDepartment(id: string) {
    const next = new URLSearchParams(searchParams);
    next.set('dept', id);
    setSearchParams(next, { replace: true });
  }

  function selectTab(tab: HubTab) {
    setActiveTab(tab);
    const next = new URLSearchParams(searchParams);
    if (tab === 'all') next.delete('tab');
    else next.set('tab', tab);
    setSearchParams(next, { replace: true });
  }

  const showCourses = activeTab === 'all' || activeTab === 'courses';
  const showLecturers = activeTab === 'all' || activeTab === 'lecturers';
  const showReps = activeTab === 'all' || activeTab === 'reps';
  const showTimetable = activeTab === 'all' || activeTab === 'timetable';
  const facultyPhoto = getFacultyPhoto(faculty?.short_name);

  return (
    <div className="glass-page">
      <Link className="glass-back" to="/academics">
        <Icon name="chevron" />
        <span>All schools</span>
      </Link>

      {facultyPhoto && (
        <div
          className="school-photo"
          style={{ borderRadius: 'var(--radius)', border: '1px solid var(--line)' }}
        >
          <img
            src={facultyPhoto.src}
            alt={facultyPhoto.alt}
            width={FACULTY_PHOTO_SIZE.width}
            height={FACULTY_PHOTO_SIZE.height}
            decoding="async"
          />
          {faculty?.short_name && <span className="school-code">{faculty.short_name}</span>}
        </div>
      )}

      <header className="page-head">
        <p className="page-head__kicker">
          {faculty?.short_name ?? 'School hub'} · department hub
        </p>
        <h1 className="page-head__title page-head__title--compact">
          {activeDept
            ? `${activeDept.name}${activeDept.short_name ? ` (${activeDept.short_name})` : ''}`
            : (faculty?.name ?? 'School hub')}
        </h1>
        {activeDept && (
          <p className="page-head__sub">
            {activeDept.hod_name ? `HOD: ${activeDept.hod_name}` : ''}
            {activeDept.hod_name && activeDept.office_location ? ' · ' : ''}
            {activeDept.office_location ?? ''}
          </p>
        )}
        {activeDept && (
          <VerifiedMeta
            verification={activeDept.verification}
            updatedAt={activeDept.updated_at}
          />
        )}
        {faculty && (
          <div style={{ marginTop: 10 }}>
            <Link
              className="chip-pill"
              to={`/map?to=${encodeURIComponent(faculty.short_name ?? faculty.name)}`}
            >
              Show road on Map →
            </Link>
          </div>
        )}
      </header>

      {/* Department switcher chips within this school */}
      {departments.length > 1 && (
        <div className="chip-row" role="tablist" aria-label="Departments in this school">
          {departments.map((d) => {
            const isSelected = d.id === activeDept?.id;
            return (
              <button
                key={d.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                className={`chip-pill${isSelected ? ' is-active' : ''}`}
                onClick={() => selectDepartment(d.id)}
              >
                {d.short_name ?? d.name}
              </button>
            );
          })}
        </div>
      )}

      {/* 100L - 500L Level Chips */}
      <div className="auth-levels" role="radiogroup" aria-label="Academic level">
        {LEVELS.map((lvl) => {
          const selected = selectedLevel === lvl;
          return (
            <button
              key={lvl}
              type="button"
              role="radio"
              aria-checked={selected}
              className={`auth-level-chip${selected ? ' is-selected' : ''}`}
              onClick={() => setSelectedLevel(lvl)}
            >
              {lvl}L
            </button>
          );
        })}
      </div>

      {/* Segmented Smoked-Glass Sub-Navigation Bar */}
      <div className="hub-tabs" role="tablist" aria-label="Department sections">
        {(
          [
            ['all', 'All'],
            ['courses', 'Courses'],
            ['lecturers', 'Lecturers'],
            ['reps', 'Reps'],
            ['timetable', 'Timetable'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={activeTab === key}
            className={`hub-tabs__btn${activeTab === key ? ' is-active' : ''}`}
            onClick={() => selectTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {state === 'loading' && <Loading label="Loading department details…" />}
      {state === 'error' && error && <ErrorState message={error} onRetry={refresh} />}
      {stale && <StaleNotice />}

      {state === 'ready' && !activeDept && (
        <EmptyState title="No departments listed yet">
          <p className="muted">This school is registered, but its departments are not added yet.</p>
        </EmptyState>
      )}

      {activeDept && (
        <div className="glass-list">
          {/* COURSES */}
          {showCourses &&
            (visibleCourses.length === 0 ? (
              activeTab === 'courses' && (
                <EmptyState title={`No ${selectedLevel}L courses yet`}>
                  <p className="muted">Verified course outlines for this level will appear here.</p>
                </EmptyState>
              )
            ) : (
              visibleCourses.map((course) => (
                <article key={course.id} className="glass-card">
                  <strong className="glass-card__title">
                    {course.code} · {course.title}
                  </strong>
                  <div className="course-meta-row">
                    <span className="course-spec-pill">
                      {course.units} Units · Core · {course.semester === 1 ? '1st' : '2nd'} Sem
                    </span>
                  </div>
                  <VerifiedMeta
                    verification={course.verification}
                    updatedAt={course.updated_at}
                  />
                </article>
              ))
            ))}

          {/* LECTURERS */}
          {showLecturers &&
            (lecturersCol.items.length === 0 ? (
              activeTab === 'lecturers' && (
                <EmptyState title="No lecturers listed yet">
                  <p className="muted">Verified staff directory entries will appear here.</p>
                </EmptyState>
              )
            ) : (
              lecturersCol.items.map((lec) => (
                <article key={lec.id} className="glass-card">
                  <strong className="glass-card__title">
                    {lec.title ? `${lec.title} ` : ''}
                    {lec.full_name}
                    {lec.rank ? ` · ${lec.rank}` : ''}
                  </strong>
                  {lec.email && (
                    <span className="glass-card__detail">Official email: {lec.email}</span>
                  )}
                  {lec.office_location && (
                    <span className="glass-card__detail">Office: {lec.office_location}</span>
                  )}
                  {lec.specialization && (
                    <span className="glass-card__detail">Area: {lec.specialization}</span>
                  )}
                  <VerifiedMeta verification={lec.verification} updatedAt={lec.updated_at} />
                </article>
              ))
            ))}

          {/* CLASS REPS (NDPR rule #7: contact shown only when consent_given) */}
          {showReps &&
            (visibleReps.length === 0 ? (
              activeTab === 'reps' && (
                <EmptyState title="No class reps listed yet">
                  <p className="muted">Verified level representatives will appear here.</p>
                </EmptyState>
              )
            ) : (
              visibleReps.map((rep) => {
                const revealed = revealedRepId === rep.id;
                return (
                  <article key={rep.id} className="glass-card">
                    <strong className="glass-card__title">
                      {rep.full_name} · {rep.level}L Class Rep
                    </strong>
                    {rep.contact ? (
                      <button
                        type="button"
                        className="rep-contact-btn"
                        onClick={() => setRevealedRepId(revealed ? null : rep.id)}
                      >
                        {revealed ? rep.contact : 'Contact (Consent Verified)'}
                      </button>
                    ) : (
                      <span className="rep-contact-hidden">
                        Contact hidden (awaiting rep consent · NDPR)
                      </span>
                    )}
                    <VerifiedMeta verification={rep.verification} updatedAt={rep.updated_at} />
                  </article>
                );
              })
            ))}

          {/* TIMETABLE */}
          {showTimetable &&
            (visibleTimetable.length === 0 ? (
              activeTab === 'timetable' && (
                <EmptyState title={`No ${selectedLevel}L timetable entries yet`}>
                  <p className="muted">Verified lecture slots and venues will appear here.</p>
                </EmptyState>
              )
            ) : (
              visibleTimetable.map((slot) => {
                const matchedCourse = coursesCol.items.find((c) => c.id === slot.course_id);
                const mapQuery = slot.venue_note ?? faculty?.short_name ?? 'etf';
                return (
                  <Link
                    key={slot.id}
                    to={`/map?to=${encodeURIComponent(mapQuery)}`}
                    className="glass-card glass-card--slot"
                  >
                    <div className="slot-row">
                      <span className="slot-day">{DAYS[slot.day_of_week] ?? 'Day'}</span>
                      <div className="slot-main">
                        <strong className="glass-card__title">
                          {slot.start_time}–{slot.end_time}
                        </strong>
                        <span className="glass-card__detail">
                          {matchedCourse ? `${matchedCourse.code} · ` : ''}
                          {slot.venue_note ?? 'Campus Lecture Venue'}
                        </span>
                        <span className="slot-map-hint">(Tap for photo road on Map →)</span>
                      </div>
                    </div>
                    <VerifiedMeta verification={slot.verification} updatedAt={slot.updated_at} />
                  </Link>
                );
              })
            ))}
        </div>
      )}
    </div>
  );
}