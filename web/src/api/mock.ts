import { announcements, buildings, departments, faculties } from '../mocks/fixtures';
import type { LoginRequest, RegisterRequest, User } from './types';
import { ApiError, type Query } from './client';

// Add a case here whenever the UI needs a new endpoint before the backend has it.
export async function mockRequest(
  method: string,
  path: string,
  query?: Query,
  body?: unknown,
): Promise<unknown> {
  await new Promise((r) => setTimeout(r, 150)); // feel like a real network
  const key = `${method} ${path}`;

  switch (key) {
    case 'GET /faculties':
      return faculties;
    case 'GET /departments':
      return query?.faculty_id
        ? departments.filter((d) => d.faculty_id === query.faculty_id)
        : departments;
    case 'GET /campus/buildings':
      return buildings;
    case 'GET /announcements':
      return announcements;
    case 'POST /auth/login': {
      const { email, password } = body as LoginRequest;
      if (!email || !password) throw new ApiError(422, 'Email and password are required.');
      if (!email.includes('@')) throw new ApiError(401, 'Email or password is wrong.');
      return { access_token: 'sample-token-not-a-real-jwt', token_type: 'bearer', expires_in: 3600 };
    }
    case 'POST /auth/register': {
      const input = body as RegisterRequest;
      if (!input.full_name || input.full_name.length < 2)
        throw new ApiError(422, 'Enter your full name.');
      if (!input.email?.includes('@')) throw new ApiError(422, 'Enter a valid email address.');
      if (!input.password || input.password.length < 8)
        throw new ApiError(422, 'Password must be at least 8 characters.');
      return sampleUser(input);
    }
    case 'GET /auth/me':
      return sampleUser({
        full_name: 'Sample Student',
        email: 'sample.student@example.edu.ng',
      });
    case 'GET /sync':
      return {
        server_time: new Date().toISOString(),
        full: true,
        faculties,
        departments,
        lecturers: [],
        courses: [],
        class_reps: [],
        buildings,
        timetable_entries: [],
        announcements,
        deleted: {},
      };
    default:
      throw new Error(`No mock for ${key}. Add it in src/api/mock.ts`);
  }
}

function sampleUser(input: { full_name: string; email: string }): User {
  return {
    id: '00000000-0000-4000-8000-000000000301',
    full_name: input.full_name,
    email: input.email,
    role: 'student',
    matric_no: null,
    department_id: null,
    faculty_id: null,
    level: null,
  };
}