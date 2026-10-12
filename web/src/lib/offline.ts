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

const COLLECTIONS = [
  'faculties',
  'departments',
  'lecturers',
  'courses',
  'class_reps',
  'buildings',
  'timetable_entries',
  'announcements',
] as const;

/** Pull everything changed since the last sync and merge it into IndexedDB. */
export async function syncReferenceData(): Promise<void> {
  const last = await db.meta.get('last_sync');
  const data = await apiGet<SyncResponse>('/sync', { since: last?.value });

  await db.transaction('rw', [...COLLECTIONS.map((c) => db[c]), db.meta], async () => {
    for (const name of COLLECTIONS) {
      // The tables differ in shape but all are keyed by id, so one narrow type is enough.
      const table = db[name] as Table<{ id: string }, string>;
      if (data.full) await table.clear();
      await table.bulkPut(data[name] as { id: string }[]);
      const gone = data.deleted[name];
      if (gone?.length) await table.bulkDelete(gone);
    }
    await db.meta.put({ key: 'last_sync', value: data.server_time });
  });
}

// Reads. Screens always come through here so they work offline.

let inflight: Promise<void> | null = null;

/** Sync, but only one request at a time: the shell and the screens often need it together. */
export function syncOnce(): Promise<void> {
  inflight ??= syncReferenceData().finally(() => {
    inflight = null;
  });
  return inflight;
}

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

export async function listAnnouncements(): Promise<Announcement[]> {
  const rows = await db.announcements.toArray();
  return rows.sort((a, b) => b.published_at.localeCompare(a.published_at));
}

export async function getFaculty(id: string): Promise<Faculty | undefined> {
  return db.faculties.get(id);
}

export type CollectionName = (typeof COLLECTIONS)[number];

/** True when we have nothing cached for this collection yet (empty-state vs stale-data). */
export async function isCollectionEmpty(name: CollectionName): Promise<boolean> {
  return (await db[name].count()) === 0;
}