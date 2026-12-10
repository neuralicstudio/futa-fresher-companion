import type { Announcement, User } from '../api/types';

function relevanceTier(
  a: Announcement,
  user: Pick<User, 'faculty_id' | 'department_id'> | null,
): number {
  if (a.scope === 'university' || a.scope === 'sug') return 0;
  if (
    a.scope === 'department' &&
    Boolean(user?.department_id) &&
    a.department_id === user?.department_id
  ) {
    return 0;
  }
  if (
    a.scope === 'faculty' &&
    Boolean(user?.faculty_id) &&
    a.faculty_id === user?.faculty_id
  ) {
    return 0;
  }
  return 1;
}

/** Rank announcements for the Home "Latest updates" feed without mutating the input array. */
export function rankHomeUpdates(
  items: Announcement[],
  user: Pick<User, 'faculty_id' | 'department_id'> | null,
  limit = 3,
): Announcement[] {
  return [...items]
    .sort((a, b) => {
      const tierDiff = relevanceTier(a, user) - relevanceTier(b, user);
      if (tierDiff !== 0) return tierDiff;
      return b.published_at.localeCompare(a.published_at);
    })
    .slice(0, limit);
}
