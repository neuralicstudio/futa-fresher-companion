import type { Building } from '../api/types';

export type CampusDirectoryCategory =
  | 'all'
  | 'lecture'
  | 'faculty'
  | 'hostel'
  | 'facilities'
  | 'landmark';

export function normalizeQuery(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchesBuildingCategory(
  building: Building,
  category: CampusDirectoryCategory,
): boolean {
  switch (category) {
    case 'all':
      return true;
    case 'lecture':
      return building.type === 'lecture_hall';
    case 'faculty':
      return building.type === 'faculty' || building.type === 'department';
    case 'hostel':
      return building.type === 'hostel';
    case 'facilities':
      return (
        building.type === 'library' ||
        building.type === 'health' ||
        building.type === 'admin' ||
        building.type === 'sports' ||
        building.type === 'food' ||
        building.type === 'worship'
      );
    case 'landmark':
      return (
        building.type === 'gate' ||
        building.type === 'admin' ||
        building.type === 'other'
      );
  }
}

export function matchesNormalizedQuery(haystackText: string, query: string): boolean {
  const nq = normalizeQuery(query);
  if (!nq) return true;
  const normalized = normalizeQuery(haystackText);
  if (normalized.includes(nq)) return true;
  const cq = nq.replace(/\s+/g, '');
  const compact = normalized.replace(/\s+/g, '');
  if (compact.includes(cq)) return true;
  const tokens = nq.split(' ');
  return (
    tokens.length > 1 &&
    tokens.every((tok) => normalized.includes(tok) || compact.includes(tok))
  );
}

function buildSearchHaystack(building: Building): string {
  const parts: string[] = [
    building.name,
    building.type.replace(/_/g, ' '),
    building.description ?? '',
  ];

  if (building.type === 'health') {
    parts.push('clinic hospital health centre');
  }
  if (building.type === 'library') {
    parts.push('library study');
  }
  if (building.type === 'hostel') {
    parts.push('hostel hall accommodation');
  }
  if (/1[,\s]?000|1k/i.test(building.name)) {
    parts.push('1000 1k cap');
  }
  if (/students?'?\s*union/i.test(building.name)) {
    parts.push('sub');
  }

  return parts.join(' ');
}

export function filterCampusBuildings(
  buildings: Building[],
  query: string,
  category: CampusDirectoryCategory,
): Building[] {
  const byCategory = buildings.filter((b) => matchesBuildingCategory(b, category));
  if (!normalizeQuery(query)) return byCategory;
  return byCategory.filter((b) => matchesNormalizedQuery(buildSearchHaystack(b), query));
}
