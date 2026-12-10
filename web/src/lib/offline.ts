// Offline cache (IndexedDB via Dexie). Loaded lazily from App.tsx to keep the first load small.
import Dexie, { type Table } from 'dexie';
import { apiGet } from '../api/client';
import type {
  Announcement,
  Building,
  ClassRep,
  Course,
  Department,
  Faculty,
  Lecturer,
  SyncResponse,
  TimetableEntry,
} from '../api/types';
import { COLLECTIONS, CURSOR_KEY, LAST_SYNC_KEY, runSync, type PageStore } from './sync';
import { setSyncProgress } from './syncStatus';
import { notExpired } from './visibility';

type Row = { id: string };
type Meta = { key: string; value: string };

class CompanionDB extends Dexie {
  faculties!: Table<Faculty, string>;
  departments!: Table<Department, string>;
  lecturers!: Table<Lecturer, string>;
  courses!: Table<Course, string>;
  class_reps!: Table<ClassRep, string>;
  buildings!: Table<Building, string>;
  timetable_entries!: Table<TimetableEntry, string>;
  announcements!: Table<Announcement, string>;
  meta!: Table<Meta, string>;

  constructor() {
    super('futa-companion');
    this.version(1).stores({
      faculties: 'id',
      departments: 'id, faculty_id',
      lecturers: 'id, department_id, full_name',
      courses: 'id, department_id, level',
      class_reps: 'id, department_id, level',
      buildings: 'id, name, type',
      timetable_entries: 'id, department_id, level',
      announcements: 'id, scope, published_at',
      meta: 'key',
    });
  }
}

export const db = new CompanionDB();

// Bump this when the fixture seed or the shape of a cached record changes, so
// existing installs drop their stale cache and re-seed from scratch.
const SEED_VERSION = '2026-10-13-futa-unverified-mocks';

/**
 * Force the next sync to be a full one when the seed version has moved on.
 *
 * Deliberately does NOT clear the tables: an offline user must keep the copy
 * they already have. Dropping the saved `last_sync` and any cursor makes the
 * next /sync start again from the first page with `full: true`, and the sync
 * transaction is what actually replaces the rows.
 */
export async function ensureSeedFresh(): Promise<void> {
  const current = await db.meta.get('seed_version');
  if (current?.value === SEED_VERSION) return;

  await db.transaction('rw', db.meta, async () => {
    await db.meta.delete(LAST_SYNC_KEY);
    await db.meta.delete(CURSOR_KEY);
    await db.meta.put({ key: 'seed_version', value: SEED_VERSION });
  });
}

// Each page is one transaction: its clears, rows, tombstones and cursor commit together,
// so a crash mid-page leaves the cache as it was before that page.
const dexieStore: PageStore = {
  async getMeta(key) {
    return (await db.meta.get(key))?.value;
  },

  async deleteMeta(key) {
    await db.meta.delete(key);
  },

  async applyPage({ page, clear, cursor, lastSync }) {
    await db.transaction('rw', [...COLLECTIONS.map((c) => db[c]), db.meta], async () => {
      for (const name of COLLECTIONS) {
        const table = db[name] as Table<Row, string>;
        if (clear) await table.clear();
        await table.bulkPut(page[name] as Row[]);
        const gone = page.deleted[name];
        if (gone?.length) await table.bulkDelete(gone);
      }
      if (cursor) await db.meta.put({ key: CURSOR_KEY, value: cursor });
      else await db.meta.delete(CURSOR_KEY);
      if (lastSync) await db.meta.put({ key: LAST_SYNC_KEY, value: lastSync });
    });
  },
};

// Only one sync runs at a time. A retry while one is running joins that run.
let inFlight: Promise<void> | null = null;

/** Pull everything changed since the last sync, page by page, into IndexedDB. */
export function syncReferenceData(): Promise<void> {
  inFlight ??= ensureSeedFresh()
    .then(() =>
      runSync({
        store: dexieStore,
        fetchPage: (query, signal) => apiGet<SyncResponse>('/sync', query, signal),
        onProgress: setSyncProgress,
      }),
    )
    .then(() => {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('futa-sync-complete'));
      }
    })
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}

/** Screens and the shell often need the cache at the same time; this joins the same run. */
export const syncOnce = (): Promise<void> => syncReferenceData();

// Reads. Screens always come through here so they work offline.

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);

export async function listFaculties(): Promise<Faculty[]> {
  return (await db.faculties.toArray()).sort(byName);
}

export async function listDepartments(facultyId?: string): Promise<Department[]> {
  const rows = facultyId
    ? await db.departments.where('faculty_id').equals(facultyId).toArray()
    : await db.departments.toArray();
  return rows.sort(byName);
}

/** Cached announcements that have not expired on this device. Expired rows stay stored. */
export async function listAnnouncements(): Promise<Announcement[]> {
  const rows = (await db.announcements.toArray()) as Announcement[];
  return notExpired(rows, Date.now()).sort((a, b) =>
    b.published_at.localeCompare(a.published_at),
  );
}

export async function listCourses(departmentId?: string, level?: number): Promise<Course[]> {
  const rows = departmentId
    ? await db.courses.where('department_id').equals(departmentId).toArray()
    : await db.courses.toArray();
  return rows
    .filter((c) => !level || c.level === level)
    .sort((a, b) => a.code.localeCompare(b.code));
}

export async function listLecturers(departmentId?: string): Promise<Lecturer[]> {
  const rows = departmentId
    ? await db.lecturers.where('department_id').equals(departmentId).toArray()
    : await db.lecturers.toArray();
  return rows.sort((a, b) => a.full_name.localeCompare(b.full_name));
}

export async function listClassReps(departmentId?: string, level?: number): Promise<ClassRep[]> {
  const rows = departmentId
    ? await db.class_reps.where('department_id').equals(departmentId).toArray()
    : await db.class_reps.toArray();
  return rows
    .filter((r) => !level || r.level === level)
    .sort((a, b) => a.level - b.level || a.full_name.localeCompare(b.full_name));
}

export async function listTimetable(
  departmentId?: string,
  level?: number,
): Promise<TimetableEntry[]> {
  const rows = departmentId
    ? await db.timetable_entries.where('department_id').equals(departmentId).toArray()
    : await db.timetable_entries.toArray();
  return rows
    .filter((t) => !level || t.level === level)
    .sort((a, b) => a.day_of_week - b.day_of_week || a.start_time.localeCompare(b.start_time));
}

export async function listBuildings(): Promise<Building[]> {
  return (await db.buildings.toArray()).sort(byName);
}

export async function getLastSyncTime(): Promise<string | null> {
  const row = await db.meta.get(LAST_SYNC_KEY);
  return row?.value ?? null;
}

export async function getFaculty(id: string): Promise<Faculty | undefined> {
  return db.faculties.get(id);
}

export type CollectionName = (typeof COLLECTIONS)[number];

/** True when we have nothing cached for this collection yet (empty-state vs stale-data). */
export async function isCollectionEmpty(name: CollectionName): Promise<boolean> {
  return (await db[name].count()) === 0;
}
