import { describe, expect, it } from 'vitest';
import { buildings } from '../mocks/fixtures';
import { filterCampusBuildings } from './campusSearch';

describe('campus directory buildings & search', () => {
  it('ships at least 40 real FUTA campus places covering gates, lecture halls, schools, library, health, and hostels', () => {
    expect(buildings.length).toBeGreaterThanOrEqual(40);
    const types = new Set(buildings.map((b) => b.type));
    for (const required of ['gate', 'faculty', 'lecture_hall', 'library', 'health', 'hostel', 'admin', 'sports', 'worship']) {
      expect(types.has(required as never), `Missing building type: ${required}`).toBe(true);
    }
    expect(buildings.every((b) => b.verification.status === 'unverified')).toBe(true);
    const ids = buildings.map((b) => b.id);
    expect(new Set(ids).size).toBe(buildings.length);
    for (const preserved of [
      '00000000-0000-4000-8000-000000000101',
      '00000000-0000-4000-8000-000000000102',
      '00000000-0000-4000-8000-000000000103',
      '00000000-0000-4000-8000-000000000104',
      '00000000-0000-4000-8000-000000000105',
    ]) {
      expect(ids).toContain(preserved);
    }
  });

  it('finds key campus spots with natural student queries and punctuation variations', () => {
    expect(filterCampusBuildings(buildings, 'south gate', 'all').some((b) => /south\s*gate/i.test(b.name))).toBe(true);
    expect(filterCampusBuildings(buildings, 'library', 'all').some((b) => /ilemobade/i.test(b.name))).toBe(true);
    expect(filterCampusBuildings(buildings, '3 in 1', 'all').length).toBeGreaterThanOrEqual(2);
    expect(filterCampusBuildings(buildings, 'lt1', 'all').some((b) => /lt\s*1/i.test(b.name))).toBe(true);
    expect(filterCampusBuildings(buildings, 'clinic', 'all').some((b) => b.type === 'health')).toBe(true);
    expect(filterCampusBuildings(buildings, 'hostel', 'all').length).toBeGreaterThanOrEqual(5);
    expect(filterCampusBuildings(buildings, 'sub', 'all').some((b) => /sub|students'?\s*union/i.test(b.name))).toBe(true);
    expect(filterCampusBuildings(buildings, 'nonexistent-place-xyz', 'all')).toEqual([]);
  });

  it('filters directory buildings by category tab', () => {
    const halls = filterCampusBuildings(buildings, '', 'lecture');
    expect(halls.length).toBeGreaterThanOrEqual(10);
    expect(halls.every((b) => b.type === 'lecture_hall')).toBe(true);

    const hostels = filterCampusBuildings(buildings, '', 'hostel');
    expect(hostels.length).toBeGreaterThanOrEqual(5);
    expect(hostels.every((b) => b.type === 'hostel')).toBe(true);
  });
});
