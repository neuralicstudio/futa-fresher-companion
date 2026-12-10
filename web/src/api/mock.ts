import {
  announcements,
  buildings,
  classReps,
  courses,
  departments,
  faculties,
  lecturers,
  timetableEntries,
} from '../mocks/fixtures';
import type { LoginRequest, RegisterRequest, User } from './types';
import { ApiError, type Query } from './client';

// Rows per /sync page in mock mode. 0 (the default) returns everything in one page.
// Set VITE_MOCK_SYNC_PAGE_SIZE to a small number to test paging without the backend.
const MOCK_SYNC_PAGE_SIZE = Number(import.meta.env.VITE_MOCK_SYNC_PAGE_SIZE ?? 0);
const SYNC_COLLECTIONS = [
  'faculties',
  'departments',
  'lecturers',
  'courses',
  'class_reps',
  'buildings',
  'timetable_entries',
  'announcements',
] as const;

// Add a case here whenever the UI needs a new endpoint before the backend has it.
export async function mockRequest(
  method: string,
  path: string,
  query?: Query,
  body?: unknown,
): Promise<unknown> {
  // Sync pages are requested in a loop; a delay there would make a large first sync crawl.
  if (path !== '/sync') await new Promise((r) => setTimeout(r, 150)); // feel like a real network
  const key = `${method} ${path}`;

  switch (key) {
    case 'GET /faculties':
      return faculties;
    case 'GET /departments':
      return query?.faculty_id
        ? departments.filter((d) => d.faculty_id === query.faculty_id)
        : departments;
    case 'GET /lecturers': {
      let result = lecturers;
      if (query?.department_id) {
        result = result.filter((l) => l.department_id === query.department_id);
      }
      if (query?.q) {
        const needle = String(query.q).toLowerCase();
        result = result.filter(
          (l) =>
            l.full_name.toLowerCase().includes(needle) ||
            l.specialization?.toLowerCase().includes(needle) ||
            l.office_location?.toLowerCase().includes(needle),
        );
      }
      return result;
    }
    case 'GET /courses':
      return courses.filter(
        (c) =>
          (!query?.department_id || c.department_id === query.department_id) &&
          (!query?.level || c.level === Number(query.level)),
      );
    case 'GET /class-reps':
      return classReps.filter(
        (r) =>
          (!query?.department_id || r.department_id === query.department_id) &&
          (!query?.level || r.level === Number(query.level)),
      );
    case 'GET /timetable':
      return timetableEntries.filter(
        (t) =>
          (!query?.department_id || t.department_id === query.department_id) &&
          (!query?.level || t.level === Number(query.level)),
      );
    case 'GET /campus/buildings': {
      let result = buildings;
      if (query?.type) {
        result = result.filter((b) => b.type === query.type);
      }
      if (query?.q) {
        const needle = String(query.q).toLowerCase();
        result = result.filter(
          (b) =>
            b.name.toLowerCase().includes(needle) ||
            b.description?.toLowerCase().includes(needle),
        );
      }
      return result;
    }
    case 'GET /campus/route': {
      const toBldg = buildings.find((b) => b.id === query?.to_building_id);
      const fromLat = Number(query?.from_lat ?? 7.3011);
      const fromLng = Number(query?.from_lng ?? 5.1366);
      const toLat = toBldg ? toBldg.lat : 7.3028;
      const toLng = toBldg ? toBldg.lng : 5.1374;
      const dLat = (toLat - fromLat) * 111000;
      const dLng = (toLng - fromLng) * 110000;
      const dist = Math.max(50, Math.round(Math.sqrt(dLat * dLat + dLng * dLng)));
      const duration = Math.max(60, Math.round(dist / 1.3));
      return {
        distance_m: dist,
        duration_s: duration,
        geometry: {
          type: 'LineString',
          coordinates: [
            [fromLng, fromLat],
            [(fromLng + toLng) / 2, (fromLat + toLat) / 2],
            [toLng, toLat],
          ],
        },
      };
    }
    case 'GET /announcements':
      return announcements;
    case 'POST /announcements': {
      const input = body as {
        title: string;
        body: string;
        scope: 'university' | 'faculty' | 'department';
        faculty_id?: string | null;
        department_id?: string | null;
      };
      if (!input.title || !input.body) {
        throw new ApiError(422, 'Title and message body are required.');
      }
      const created = {
        id: `00000000-0000-4000-8000-${String(Date.now()).slice(-12)}`,
        title: input.title,
        body: input.body,
        scope: input.scope ?? 'department',
        faculty_id: input.faculty_id ?? null,
        department_id: input.department_id ?? null,
        author_id: '00000000-0000-4000-8000-000000000301',
        published_at: new Date().toISOString(),
        verification: { status: 'verified' as const, source: 'Admin Portal' },
        updated_at: new Date().toISOString(),
      };
      announcements.unshift(created);
      return created;
    }
    case 'POST /admin/verify': {
      const req = body as {
        entity_type: string;
        entity_id: string;
        status: 'unverified' | 'verified' | 'outdated';
        source?: string | null;
      };
      const collections: Record<string, Array<{ id: string; verification: unknown; updated_at: string }>> = {
        faculties,
        departments,
        lecturers,
        courses,
        class_reps: classReps,
        buildings,
        timetable_entries: timetableEntries,
        announcements,
      };
      const list = collections[req.entity_type];
      const item = list?.find((x) => x.id === req.entity_id);
      if (item) {
        item.verification = {
          status: req.status,
          source: req.source ?? 'Admin Verified',
          verified_at: new Date().toISOString(),
        };
        item.updated_at = new Date().toISOString();
      }
      return { ok: true };
    }
    case 'POST /auth/login': {
      const { email, password } = body as LoginRequest;
      if (!email || !password) throw new ApiError(422, 'Email and password are required.');
      if (!email.includes('@')) throw new ApiError(401, 'Email or password is wrong.');
      if (!currentMockUser || currentMockUser.email !== email) {
        currentMockUser = sampleUser({ full_name: email.split('@')[0] || 'Student', email });
      }
      return { access_token: 'sample-token-not-a-real-jwt', token_type: 'bearer', expires_in: 3600 };
    }
    case 'POST /auth/register': {
      const input = body as RegisterRequest;
      if (!input.full_name || input.full_name.length < 2)
        throw new ApiError(422, 'Enter your full name.');
      if (!input.email?.includes('@')) throw new ApiError(422, 'Enter a valid email address.');
      if (!input.password || input.password.length < 8)
        throw new ApiError(422, 'Password must be at least 8 characters.');
      currentMockUser = sampleUser(input);
      return currentMockUser;
    }
    case 'GET /auth/me':
      return (
        currentMockUser ??
        sampleUser({
          full_name: 'Sample Student',
          email: 'sample.student@example.edu.ng',
        })
      );
    case 'GET /sync':
      return mockSync(query);
    default:
      throw new Error(`No mock for ${key}. Add it in src/api/mock.ts`);
  }
}

let currentMockUser: User | null = null;

// Mock-only: lets you open the staff screens while VITE_USE_MOCKS=true.
// Sign in as "admin@..." (or "admin.something@...") for a staff role; anything else is a student.
function mockRole(email: string): User['role'] {
  const local = email.split('@')[0]?.toLowerCase() ?? '';
  return local === 'admin' || local.startsWith('admin.') ? 'department_admin' : 'student';
}

function sampleUser(input: {
  full_name: string;
  email: string;
  matric_no?: string | null;
  department_id?: string | null;
  level?: number | null;
}): User {
  const dept = input.department_id
    ? departments.find((d) => d.id === input.department_id)
    : undefined;
  return {
    id: '00000000-0000-4000-8000-000000000301',
    full_name: input.full_name,
    email: input.email,
    role: mockRole(input.email),
    matric_no: input.matric_no ?? null,
    department_id: input.department_id ?? null,
    faculty_id: dept?.faculty_id ?? null,
    level: input.level ?? null,
  };
}
// Same rules as the API: rows in collection order, then in list order, cut into pages.
// The cursor is only an offset here, which is enough for mock data.
function mockSync(query: Query | undefined) {
  const data: Record<string, unknown[]> = {
    faculties,
    departments,
    lecturers,
    courses,
    class_reps: classReps,
    buildings,
    timetable_entries: timetableEntries,
    announcements,
  };
  const items = SYNC_COLLECTIONS.flatMap((name) => data[name].map((row) => [name, row] as const));
  const start = query?.cursor ? Number(String(query.cursor).replace('mock:', '')) : 0;
  const size = MOCK_SYNC_PAGE_SIZE > 0 ? MOCK_SYNC_PAGE_SIZE : items.length;
  const end = start + size;

  const page: Record<string, unknown[]> = Object.fromEntries(
    SYNC_COLLECTIONS.map((name) => [name, []]),
  );
  for (const [name, row] of items.slice(start, end)) page[name].push(row);

  return {
    server_time: new Date().toISOString(),
    full: !query?.since && !query?.cursor,
    next_cursor: end < items.length ? `mock:${end}` : null,
    ...page,
    deleted: {},
  };
}
