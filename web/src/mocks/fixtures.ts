// Sample data ONLY for building the UI before the backend exists. Not real FUTA data.
import type { Announcement, Building, Department, Faculty } from '../api/types';

const now = new Date().toISOString();
const unverified = { status: 'unverified' as const, source: 'sample data' };

export const faculties: Faculty[] = [
  {
    id: '00000000-0000-4000-8000-000000000001',
    name: 'Sample Faculty of Science',
    short_name: 'SOS',
    verification: unverified,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000002',
    name: 'Sample Faculty of Engineering',
    short_name: 'SEET',
    verification: unverified,
    updated_at: now,
  },
];

const SOD = '00000000-0000-4000-8000-000000000001';
const SEET = '00000000-0000-4000-8000-000000000002';

export const departments: Department[] = [
  {
    id: '00000000-0000-4000-8000-000000000011',
    faculty_id: SOD,
    name: 'Sample Department of Mathematics',
    short_name: 'MATH',
    hod_name: 'Sample Dr. A. Tester',
    office_location: 'Science Block, Room 12',
    verification: unverified,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000012',
    faculty_id: SOD,
    name: 'Sample Department of Computer Science',
    short_name: 'CSC',
    hod_name: 'Sample Dr. B. Checker',
    office_location: 'Science Block, Room 14',
    verification: unverified,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000021',
    faculty_id: SEET,
    name: 'Sample Department of Electrical Engineering',
    short_name: 'EEE',
    hod_name: 'Sample Engr. C. Verifier',
    office_location: 'Engineering Block, Room 3',
    verification: unverified,
    updated_at: now,
  },
];

export const buildings: Building[] = [
  {
    id: '00000000-0000-4000-8000-000000000101',
    name: 'Sample Main Gate',
    type: 'gate',
    description: null,
    lat: 7.3011,
    lng: 5.1366,
    verification: unverified,
    updated_at: now,
  },
];

export const announcements: Announcement[] = [
  {
    id: '00000000-0000-4000-8000-000000000201',
    title: 'Welcome, freshers (sample)',
    body: 'This is placeholder content from src/mocks/fixtures.ts.',
    scope: 'university',
    author_id: '00000000-0000-4000-8000-000000000301',
    published_at: now,
    verification: { status: 'verified', source: 'sample data' },
    updated_at: now,
  },
];
