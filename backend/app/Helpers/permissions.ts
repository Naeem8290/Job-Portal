/**
 * Central role → permission map.
 *
 * Future: enable Recruiters to manage hiring feed posts by adding
 * 'hiring_feed.manage' to the `recruiter` array below.
 * Do not hardcode role checks in controllers — use `userHasPermission`.
 *
 * Distinction:
 * - Hiring Feed posts = third-party announcements (not company-owned listings).
 * - Recruiter listings = official jobs for the recruiter's own company.
 * Granting `hiring_feed.manage` to recruiters does NOT grant company listing APIs.
 */

export type Permission = 'hiring_feed.manage' | 'hiring_feed.moderate'

export type AppRole = 'candidate' | 'recruiter' | 'admin' | 'hiring_feed_editor'

/** Toggle Recruiter access here when ready. */
export const ROLE_PERMISSIONS: Record<AppRole, Permission[]> = {
  candidate: [],
  recruiter: [
    // 'hiring_feed.manage', // ← uncomment to enable Recruiter hiring-feed management
  ],
  hiring_feed_editor: ['hiring_feed.manage'],
  admin: ['hiring_feed.moderate'],
}

export function permissionsForRole(role: string): Permission[] {
  return ROLE_PERMISSIONS[role as AppRole] ?? []
}

export function userHasPermission(
  user: { role: string } | null | undefined,
  permission: Permission
): boolean {
  if (!user) return false
  return permissionsForRole(user.role).includes(permission)
}
