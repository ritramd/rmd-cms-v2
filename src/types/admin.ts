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
