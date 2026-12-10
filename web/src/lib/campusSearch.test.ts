import { describe, expect, it } from 'vitest';
import { buildings } from '../mocks/fixtures';
import { filterCampusBuildings, matchesNormalizedQuery } from './campusSearch';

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

  it('matches normalized single-word, compact, and multi-word token queries', () => {
    expect(matchesNormalizedQuery('Abiola Hall hostel accommodation', '')).toBe(true);
    expect(matchesNormalizedQuery('Abiola Hall hostel accommodation', '   ')).toBe(true);
    expect(matchesNormalizedQuery('Abiola Hall hostel accommodation', 'Abiola Hostel')).toBe(true);
    expect(matchesNormalizedQuery('LT 1 (Lecture Theatre 1)', 'lt1')).toBe(true);
    expect(matchesNormalizedQuery('FUTA Senate Building Clearance', 'Senate Clearance')).toBe(true);
    expect(matchesNormalizedQuery('New Auditorium 1000 1k cap', 'New 1000')).toBe(true);
    expect(matchesNormalizedQuery('Abiola Hall hostel accommodation', 'Abiola Clinic')).toBe(false);
  });

  it('finds key campus spots with natural student queries and punctuation variations', () => {
    expect(filterCampusBuildings(buildings, 'south gate', 'all').some((b) => /south\s*gate/i.test(b.name))).toBe(true);
    expect(filterCampusBuildings(buildings, 'library', 'all').some((b) => /ilemobade/i.test(b.name))).toBe(true);
    expect(filterCampusBuildings(buildings, '3 in 1', 'all').length).toBeGreaterThanOrEqual(2);
    expect(filterCampusBuildings(buildings, 'lt1', 'all').some((b) => /lt\s*1/i.test(b.name))).toBe(true);
    expect(filterCampusBuildings(buildings, 'clinic', 'all').some((b) => b.type === 'health')).toBe(true);
    expect(filterCampusBuildings(buildings, 'hostel', 'all').length).toBeGreaterThanOrEqual(5);
    expect(filterCampusBuildings(buildings, 'Abiola Hostel', 'all').some((b) => /abiola/i.test(b.name))).toBe(true);
    expect(filterCampusBuildings(buildings, 'Jibowu Hostel', 'all').some((b) => /jibowu/i.test(b.name))).toBe(true);
    expect(filterCampusBuildings(buildings, 'Senate Clearance', 'all').some((b) => /senate/i.test(b.name))).toBe(true);
    expect(filterCampusBuildings(buildings, 'New 1000', 'all').some((b) => /1[,\s]?000|1k/i.test(b.name))).toBe(true);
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

    const schools = filterCampusBuildings(buildings, '', 'faculty');
    expect(schools.length).toBeGreaterThanOrEqual(10);
    expect(schools.every((b) => b.type === 'faculty' || b.type === 'department')).toBe(true);

    const facilities = filterCampusBuildings(buildings, '', 'facilities');
    const facilityTypes = new Set(facilities.map((b) => b.type));
    for (const expectedType of ['library', 'health', 'admin', 'sports', 'food', 'worship']) {
      expect(facilityTypes.has(expectedType as never), `Missing facility type: ${expectedType}`).toBe(true);
    }

    const landmarks = filterCampusBuildings(buildings, '', 'landmark');
    expect(landmarks.some((b) => /main gate/i.test(b.name))).toBe(true);
    expect(landmarks.some((b) => /south gate/i.test(b.name))).toBe(true);
    expect(landmarks.some((b) => /senate/i.test(b.name))).toBe(true);
  });
});
