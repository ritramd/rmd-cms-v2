// Admin menu (v1 pages/subscription-management, user-package-management, client-onboarding).

/** Row of GET /machine/subscription/management. */
export interface SubscriptionMachine {
  id: number
  code: string
  name: string
  /** YYYY-MM-DD…, or null (counts as expired, as v1). */
  subscription_end_date: string | null
  /** Owner user id; null = no owner. */
  parent_id: number | null
  user_id: number | null
}

/** v1 getStatus: ended, ends within three months, or later. */
export type MachineSubscriptionStatus = 'active' | 'soon_to_expire' | 'expired'

/** Row of GET /user/package/management (dev). */
export interface PackageUser {
  id: number
  name: string
  email: string
  /** Package name, e.g. "Pro". */
  package: string
  subscription_end_date: string | null
  /** List-like string, e.g. "['main-client', 'mbr']". */
  sub_role: string | null
  created_at: string | null
  parent_id: number | null
  category?: string | null
}

/** One sub role the dev can grant (v1 allSubRoles). */
export interface SubRoleOption {
  value: string
  label: string
  description: string
}
