import type { IconName, NavIconName } from '@/assets/icons'
import type { User } from '@/types/user'
import {
  canCreateSubscriptionVoucher,
  canSeeAdmin,
  canSeeAnnouncement,
  canSeeBilling,
  canSeeInstax,
  canSeeLog,
  canSeeMemberSales,
  canSeeMembership,
  canSeeSalesDigital,
  canSeeSalesVoucher,
  canSeeTechnicalSupport,
  canSeeTools,
  isDevRole,
  isOpsOrDev,
  isReadOnly,
} from '@/utils/access'
import { subscriptionBadge, type SubscriptionBadge } from '@/utils/subscription'

// Sidebar from the dashboard design (1097:42249). Paths reuse rmd-cms v1 routes (utils/menuItems.ts).

export interface NavLink {
  label: string
  icon: NavIconName
  to: string
  /** Shown only when this returns true (v1 menu `condition`); always shown when absent. */
  visible?: (user: User | null) => boolean
}

export interface NavGroup {
  label: string
  icon: IconName
  to?: string
  children: (NavChild | NavSubGroup)[]
  /** Shown only when this returns true (v1 menu `condition`); always shown when absent. */
  visible?: (user: User | null) => boolean
}

export interface NavChild {
  label: string
  to: string
  /** Optional status pill after the label, e.g. an ended subscription. */
  badge?: (user: User | null) => SubscriptionBadge | null
  /** Shown only when this returns true (v1 child `condition`); always shown when absent. */
  visible?: (user: User | null) => boolean
}

/** A collapsible second level inside a group, e.g. Client Custom › Fujifilm Instax. */
export interface NavSubGroup {
  label: string
  children: NavChild[]
}

/** Pages that only exist to change data; the router closes them too (meta.blockReadOnly). */
const canWrite = (user: User | null) => !isReadOnly(user)

export type NavEntry = NavLink | NavGroup | 'divider'

export const navigation: NavEntry[] = [
  // Order agreed in the UAT of 2026-12-29: daily work first, rarely used menus last. Konfigurasi Mesin (/vm-config)
  // has no entry; it opens from a machine in Daftar Vending.
  { label: 'Dashboard', icon: 'dashboard', to: '/' },
  // v1 "Announcement Board", right after Dashboard as in v1; named like the bell panel's tab so it fits. Not in Figma.
  { label: 'Pengumuman', icon: 'notifications', to: '/announcement', visible: canSeeAnnouncement },
  {
    label: 'Kelola Vending',
    icon: 'storefront',
    to: '/kelola-vending',
    children: [
      { label: 'Daftar vending', to: '/kelola-vending' },
      // v1 "Tambah Vending": ops and dev only (the backend allows the super admin only).
      { label: 'Tambah Vending', to: '/tambah-vending', visible: (user) => isOpsOrDev(user) && canWrite(user) },
      { label: 'Planogram', to: '/planogram' },
      // v1 "Draft Planogram": templates only exist to change machines.
      { label: 'Draft Planogram', to: '/kelola-vending/draft-planogram', visible: canWrite },
      { label: 'UI Material', to: '/ui-material' },
      { label: 'Vending Preview', to: '/live-preview' },
    ],
  },
  // Figma: Penjualan group (1097:20207). v1 has these pages under the same paths; the recap isn't in Figma and
  // comes first, as in v1's menu.
  {
    label: 'Penjualan',
    icon: 'receipt',
    to: '/vending-sales',
    children: [
      { label: 'Rekap Penjualan', to: '/sales-recap' },
      { label: 'Vending Sales', to: '/vending-sales' },
      { label: 'Vending Sales Digital', to: '/sales-digital', visible: canSeeSalesDigital },
      { label: 'Vending Sales Membership', to: '/vending-sales-membership', visible: canSeeMemberSales },
    ],
  },
  // Figma: Produk group (1097:21992). v1's "Manage Produk" lives at /product (page title: "Daftar Produk").
  {
    label: 'Produk',
    icon: 'inventory',
    to: '/product',
    children: [
      { label: 'Daftar Produk', to: '/product' },
      // Not in Figma yet; same path as v1's "Kategori Produk".
      { label: 'Kategori Produk', to: '/product/categories' },
    ],
  },
  {
    label: 'Atur Promo',
    icon: 'sell',
    to: '/flashsale',
    children: [
      { label: 'Flashsale', to: '/flashsale' },
      { label: 'Almost Expired Item', to: '/almost-expired' },
    ],
  },
  // v1 "Voucher" group (same paths). Not in Figma.
  {
    label: 'Voucher',
    icon: 'qr-code',
    to: '/sales-voucher',
    visible: canSeeSalesVoucher,
    children: [
      { label: 'Voucher Promo Mesin', to: '/sales-voucher' },
      { label: 'Riwayat Penggunaan Voucher', to: '/sales-voucher-usages' },
    ],
  },
  // v1 "Membership" group (same paths). Not in Figma.
  {
    label: 'Membership',
    icon: 'line-users',
    to: '/membership',
    visible: canSeeMembership,
    children: [
      { label: 'Data Membership', to: '/membership' },
      { label: 'Membership Redeem', to: '/membership-redeem' },
    ],
  },
  // Per-client features; v1's "Fujifilm Instax" group (same paths).
  // Not in Figma. Visible while Instax is its only client.
  {
    label: 'Client Custom',
    icon: 'line-cube',
    visible: canSeeInstax,
    children: [
      {
        label: 'Fujifilm Instax',
        children: [
          { label: 'Custom Instax', to: '/custom-instax' },
          { label: 'OTP Number', to: '/instax-otp-number' },
          { label: 'Sales with OTP Number', to: '/instax-sales-otp' },
        ],
      },
    ],
  },
  // Figma: Stok group (1097:34077). Same paths as v1.
  {
    label: 'Stok',
    icon: 'assignment',
    to: '/stok-vending',
    children: [
      { label: 'Stok Vending', to: '/stok-vending' },
    ],
  },
  // v1 "Billing" → "Pembayaran Tagihan" (/subscription-end); the history was v1's dev-only
  // "Dashboard Billing History", here scoped to the client's own renewals.
  {
    label: 'Billing',
    icon: 'receipt-long',
    to: '/subscription-end',
    visible: canSeeBilling,
    children: [
      { label: 'Perpanjang Subscription', to: '/subscription-end', badge: subscriptionBadge },
      { label: 'Riwayat Perpanjangan', to: '/billing-history' },
      // v1 "Buat Voucher Subscription" (/billing-custom): the bvs sub role.
      {
        label: 'Buat Voucher Subscription',
        to: '/billing-custom',
        visible: (user) => canCreateSubscriptionVoucher(user) && canWrite(user),
      },
    ],
  },
  {
    label: 'User Management',
    icon: 'manage-accounts',
    to: '/users',
    visible: canWrite,
    children: [
      { label: 'Manage User', to: '/users' },
    ],
  },
  // v1 "Operasional" group (same path). Not in Figma.
  {
    label: 'Operasional',
    icon: 'robot',
    to: '/technical-support',
    visible: canSeeTechnicalSupport,
    children: [{ label: 'Technical Support', to: '/technical-support' }],
  },
  // v1 "Admin" group (same paths). Not in Figma; placed with the internal tools instead of at the top as in v1.
  {
    label: 'Admin',
    icon: 'dns',
    visible: canSeeAdmin,
    children: [
      // v1's menu shows these two to ops_sv too, but the pages themselves are dev only.
      { label: 'User Package Management', to: '/user-package-management', visible: isDevRole },
      { label: 'Vending Subs + Ownership', to: '/subscription-management', visible: isDevRole },
      { label: 'Product Owner Management', to: '/product/owner-management' },
      { label: 'On Boarding Client', to: '/client-onboarding', visible: canWrite },
      { label: 'Tag Transaction Refund', to: '/admin/tag-transaction-refund' },
    ],
  },
  // v1 "Tools" group (same path). Not in Figma.
  {
    label: 'Tools',
    icon: 'devices',
    to: '/tools/test-mid',
    visible: canSeeTools,
    children: [{ label: 'Test MID', to: '/tools/test-mid' }],
  },
  // Same paths as v1's "Log" group (utils/menuItems.ts).
  {
    label: 'Log',
    icon: 'history',
    to: '/log-transaksi',
    visible: canSeeLog,
    children: [
      { label: 'Log Transaksi', to: '/log-transaksi' },
      { label: 'Log Error', to: '/log-error' },
      { label: 'Log Perubahan', to: '/log-perubahan' },
      // v1 "Refill History": slot stock synced from the machine; ops and dev only. Moved here from Stok (UAT 2026-12-30).
      { label: 'Refill History', to: '/refill-history', visible: isOpsOrDev },
    ],
  },
  'divider',
  // Help & Support: mirrors Figma (1097:27450) and v1 (rmd-cms/utils/menuItems.ts)
  {
    label: 'Bantuan',
    icon: 'help',
    to: '/tutorial',
    children: [
      { label: 'Tutorial & Troubleshoot', to: '/tutorial' },
      { label: 'FAQ', to: '/faq' },
      { label: 'Hubungi Kami', to: '/kontak' },
    ],
  },
]

export function isNavGroup(entry: NavEntry): entry is NavGroup {
  return typeof entry === 'object' && 'children' in entry
}

export function isNavSubGroup(child: NavChild | NavSubGroup): child is NavSubGroup {
  return 'children' in child
}

const allows = (rule: ((user: User | null) => boolean) | undefined, user: User | null) => !rule || rule(user)

/**
 * The menu as `user` sees it: entries, groups and links whose `visible` rule fails are left out, and so
 * are groups (and sub groups) left with no links.
 */
export function visibleNavigation(user: User | null): NavEntry[] {
  return navigation.flatMap((entry): NavEntry[] => {
    if (entry === 'divider') return [entry]
    if (!allows(entry.visible, user)) return []
    if (!isNavGroup(entry)) return [entry]
    const children = entry.children.flatMap((child): (NavChild | NavSubGroup)[] => {
      if (!isNavSubGroup(child)) return allows(child.visible, user) ? [child] : []
      const links = child.children.filter((link) => allows(link.visible, user))
      return links.length ? [{ ...child, children: links }] : []
    })
    return children.length ? [{ ...entry, children }] : []
  })
}

/** Every link in a group, including those inside its sub groups. */
export function navGroupLinks(group: NavGroup): NavChild[] {
  return group.children.flatMap((child) => (isNavSubGroup(child) ? child.children : [child]))
}
