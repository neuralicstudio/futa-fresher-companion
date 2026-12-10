import { describe, expect, it } from 'vitest';
import { announcements } from '../mocks/fixtures';
import { rankHomeUpdates } from './homeUpdates';

describe('rankHomeUpdates', () => {
  it('ships at least 6 relevant campus/fresher notices with distinct timestamps and honest unverified status', () => {
    expect(announcements.length).toBeGreaterThanOrEqual(6);
    const scopes = new Set(announcements.map((a) => a.scope));
    expect(scopes.has('university')).toBe(true);
    expect(scopes.has('sug')).toBe(true);
    expect(announcements.every((a) => a.verification.status === 'unverified')).toBe(true);
    expect(new Set(announcements.map((a) => a.published_at)).size).toBeGreaterThanOrEqual(4);
  });

  it('prioritizes university and SUG notices over unrelated department notices when signed out', () => {
    const top = rankHomeUpdates(announcements, null, 3);
    expect(top).toHaveLength(3);
    expect(top.every((a) => a.scope === 'university' || a.scope === 'sug')).toBe(true);
  });

  it('includes a signed-in student’s matching department notice while still excluding other departments', () => {
    const cscNotice = announcements.find((a) => a.scope === 'department')!;
    const forCsc = rankHomeUpdates(announcements, { faculty_id: null, department_id: cscNotice.department_id! }, 4);
    expect(forCsc.some((a) => a.id === cscNotice.id)).toBe(true);

    const forOther = rankHomeUpdates(announcements, { faculty_id: null, department_id: '00000000-0000-4000-8000-999999999999' }, 3);
    expect(forOther.some((a) => a.id === cscNotice.id)).toBe(false);
  });

  it('returns an empty array when given no announcements', () => {
    expect(rankHomeUpdates([], null, 3)).toEqual([]);
  });
});
