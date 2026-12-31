// User Package Management (v1 pages/user-package-management): packages, grantable sub roles, sub_role parsing.
import type { SubRoleOption } from '@/types/admin'

/** Package → role_id the backend stores (v1 allPackages). */
export const PACKAGE_ROLE_IDS = { Starter: 59, Pro: 60, Priority: 61 } as const
export type PackageName = keyof typeof PACKAGE_ROLE_IDS

/** Accurate and Game are deprecated and left out of v1's list. */
export const SUB_ROLE_OPTIONS: SubRoleOption[] = [
  { value: 'dev', label: 'Developer', description: 'Akses penuh untuk development dan debugging sistem' },
  { value: 'bvs', label: 'Buat Voucher Subscription', description: 'Membuat voucher subscription' },
  { value: 'vcr', label: 'Voucher Promo Mesin', description: 'Mengelola voucher promo mesin' },
  { value: 'ops', label: 'Operations', description: 'Akses untuk tim ops' },
  { value: 'ops_sv', label: 'Ops Supervisor', description: 'Menu Admin (subscription, onboarding, refund)' },
  { value: 'main-client', label: 'Main Client', description: 'Master account dari klien' },
  { value: 'ts', label: 'Technical Support', description: 'Tim support teknis' },
  { value: 'cs', label: 'Customer Support', description: 'Membekukan dan membuka draft planogram' },
  { value: 'mbr', label: 'Membership', description: 'Mengelola membership' },
  { value: 'sdg', label: 'Vending Sales Digital', description: 'Menu Penjualan › Vending Sales Digital' },
  { value: 'offline', label: 'Offline', description: 'Close loop environment' },
  { value: 'instax', label: 'Instax', description: 'Menu Client Custom › Fujifilm Instax' },
]

/** "['main-client', 'mbr']" → ['main-client', 'mbr']; [] when empty or unreadable (v1 parseSubRoles). */
export function parseSubRoles(value: string | null | undefined): string[] {
  if (!value) return []
  try {
    const parsed: unknown = JSON.parse(value.replace(/'/g, '"'))
    return Array.isArray(parsed) ? parsed.filter((r): r is string => typeof r === 'string' && r.trim() !== '') : []
  } catch {
    return value.trim() && !value.startsWith('[') ? [value.trim()] : []
  }
}

/** The format the backend stores: "['a', 'b']" (v1 sends JSON with single quotes). */
export const formatSubRoles = (roles: string[]) => JSON.stringify(roles).replace(/"/g, "'")
