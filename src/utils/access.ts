// Who may open which page. subRole is a list-like string (e.g. "['main-client']"); v1 tests it with includes().
import type { User } from '@/types/user'

const hasSubRole = (user: User | null, role: string) => (user?.subRole ?? '').includes(role)

export const READ_ONLY_ROLE = 'readonly'

/** Sub accounts their owner made read-only: they see everything their role allows, and change nothing. */
export function isReadOnly(user: User | null): boolean {
  return hasSubRole(user, READ_ONLY_ROLE)
}

/** Writes the backend still takes from a read-only account (rmd-api-cms middlewares/readOnly.middleware.ts). */
const READ_ONLY_WRITES: [method: string, path: RegExp][] = [
  ['DELETE', /^\/logout$/],
  ['PUT', /^\/change-pwd$/],
  ['PUT', /^\/notifications\/([^/]+\/read|read-all)$/],
  ['PUT', /^\/tours\/(settings|[^/]+\/complete)$/],
  ['DELETE', /^\/tours$/],
  // Reads that happen to be a POST.
  ['POST', /^\/get\/permission$/],
  ['POST', /^\/membership\/logs$/],
  ['POST', /^\/analog\/report-sales\/[^/]+$/],
]

export function isWriteAllowedForReadOnly(method: string, path: string): boolean {
  if (method === 'GET' || method === 'HEAD') return true
  const pathname = path.split('?')[0]
  return READ_ONLY_WRITES.some(([m, pattern]) => m === method && pattern.test(pathname))
}

/**
 * VM & Machine Config menu (v1 utils/menuItems.ts "Configs"): main clients only. v1 also listed
 * ts/ops/dev; v2 keeps it to main clients. Hidden for the offline role, as in v1.
 */
export function canSeeVmConfig(user: User | null): boolean {
  return hasSubRole(user, 'main-client') && !hasSubRole(user, 'offline')
}

/**
 * Billing menu (v1 utils/menuItems.ts "Billing"): the dev, bvs and main-client sub roles; hidden for
 * the offline role. Only the menu: /subscription-end stays open to everyone, since an expired
 * subscription (HTTP 498) sends any user there, as in v1.
 */
export function canSeeBilling(user: User | null): boolean {
  if (hasSubRole(user, 'offline')) return false
  return ['dev', 'bvs', 'main-client'].some((role) => hasSubRole(user, role))
}

/**
 * Setting the monthly revenue target on the dashboard: main clients only, like the VM config. The
 * backend (clientRevenueTarget.controller setTarget) also refuses sub accounts.
 */
export function canEditRevenueTarget(user: User | null): boolean {
  return hasSubRole(user, 'main-client') && !hasSubRole(user, 'offline') && !isReadOnly(user)
}

/** Any subscription package (v1 packageAllList / usePageRoles ALL_CAN). */
export function hasAnyPackage(user: User | null): boolean {
  return ['Starter', 'Pro', 'Priority'].some((pkg) => (user?.package ?? '').includes(pkg))
}

/**
 * Log menu (v1 utils/menuItems.ts "Log"): any package, or the internal ts/ops/dev roles; hidden for
 * the offline role. Log Transaksi and Log Perubahan also need a package (v1 ALL_CAN); Log Error doesn't.
 */
export function canSeeLog(user: User | null): boolean {
  if (hasSubRole(user, 'offline')) return false
  return hasAnyPackage(user) || ['ts', 'ops', 'dev'].some((role) => hasSubRole(user, role))
}

/** The internal ops or dev sub role (v1 menu children such as Refill History and Tambah Vending). */
export function isOpsOrDev(user: User | null): boolean {
  return ['ops', 'dev'].some((role) => hasSubRole(user, role))
}

/**
 * Operasional › Technical Support (v1 utils/menuItems.ts "Operasional"): the ts, ops and dev sub roles.
 * v1 also shows it to the offline role, which it whitelists ("refill-vending").
 */
export function canSeeTechnicalSupport(user: User | null): boolean {
  return hasSubRole(user, 'offline') || ['ts', 'ops', 'dev'].some((role) => hasSubRole(user, role))
}

/** Membership menu (v1 utils/menuItems.ts): dev and mbr; v1 also whitelists the offline role for it. */
export function canSeeMembership(user: User | null): boolean {
  return hasSubRole(user, 'offline') || ['dev', 'mbr'].some((role) => hasSubRole(user, role))
}

/** Penjualan › Vending Sales Digital: few accounts use it, so it needs its own sdg sub role (not in v1). */
export function canSeeSalesDigital(user: User | null): boolean {
  return hasSubRole(user, 'sdg')
}

/** Penjualan › Vending Sales Membership (v1 child condition): the mbr sub role. */
export function canSeeMemberSales(user: User | null): boolean {
  return hasSubRole(user, 'mbr')
}

/** Voucher menu (v1 utils/menuItems.ts "Voucher"): the vcr and dev sub roles; hidden for the offline role. */
export function canSeeSalesVoucher(user: User | null): boolean {
  if (hasSubRole(user, 'offline')) return false
  return ['vcr', 'dev'].some((role) => hasSubRole(user, role))
}

/** Billing › Buat Voucher Subscription (v1 child condition): the bvs sub role. */
export function canCreateSubscriptionVoucher(user: User | null): boolean {
  return hasSubRole(user, 'bvs')
}

/** Freezing a draft planogram and opening it again: the cs and dev sub roles (the backend checks it too). */
export function canLockDraft(user: User | null): boolean {
  return ['cs', 'dev'].some((role) => hasSubRole(user, role)) && !isReadOnly(user)
}

/** The dev sub role (v1 pages gated with requiredRoles: ["dev"]). */
export function isDevRole(user: User | null): boolean {
  return hasSubRole(user, 'dev')
}

/** Tools › Test MID (v1 utils/menuItems.ts "Tools"): the super admin, or the dev, ops, ts and ops_sv sub roles. */
export function canSeeTools(user: User | null): boolean {
  if (hasSubRole(user, 'offline')) return false
  if (user?.id === 1 || user?.role_id === 1) return true
  return ['dev', 'ops', 'ts', 'ops_sv'].some((role) => hasSubRole(user, role))
}

/** Admin menu (v1 utils/menuItems.ts "Admin"): the ops_sv and dev sub roles; hidden for the offline role. */
export function canSeeAdmin(user: User | null): boolean {
  if (hasSubRole(user, 'offline')) return false
  return ['ops_sv', 'dev'].some((role) => hasSubRole(user, role))
}

/** Announcement Board menu (v1 utils/menuItems.ts): any package, or whoever writes them; hidden for the offline role. */
export function canSeeAnnouncement(user: User | null): boolean {
  return (hasAnyPackage(user) && !hasSubRole(user, 'offline')) || canManageAnnouncement(user)
}

/**
 * Writing announcements, which every client sees: the super admin and the dev, ops and ops_sv sub roles.
 * Same rule as the backend (announcement.controller canManage); v1 had no screen for it.
 */
export function canManageAnnouncement(user: User | null): boolean {
  if (hasSubRole(user, 'offline')) return false
  return user?.id === 1 || ['dev', 'ops', 'ops_sv'].some((role) => hasSubRole(user, role))
}

/**
 * Client Custom › Fujifilm Instax menu (v1 utils/menuItems.ts "Fujifilm Instax"): the instax sub role;
 * hidden for the offline role, which v1 doesn't whitelist for it.
 */
export function canSeeInstax(user: User | null): boolean {
  return hasSubRole(user, 'instax') && !hasSubRole(user, 'offline')
}

/** The page itself also needs a Pro or Priority package (v1 usePageRoles: vm-config → PRO_PRIORITY). */
export function hasVmConfigPackage(user: User | null): boolean {
  return ['Pro', 'Priority'].some((pkg) => (user?.package ?? '').includes(pkg))
}
