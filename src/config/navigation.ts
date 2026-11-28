import type { IconName, NavIconName } from '@/assets/icons'
import type { User } from '@/types/user'
import { canSeeBilling, canSeeLog, canSeeVmConfig } from '@/utils/access'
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
  children: NavChild[]
  /** Shown only when this returns true (v1 menu `condition`); always shown when absent. */
  visible?: (user: User | null) => boolean
}

export interface NavChild {
  label: string
  to: string
  /** Optional status pill after the label, e.g. an ended subscription. */
  badge?: (user: User | null) => SubscriptionBadge | null
}

export type NavEntry = NavLink | NavGroup | 'divider'

export const navigation: NavEntry[] = [
  { label: 'Dashboard', icon: 'dashboard', to: '/' },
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
  // Figma: Penjualan group (1097:20207). v1 has these pages under the same paths; the two recaps aren't in
  // Figma and come first, as in v1's menu.
  {
    label: 'Penjualan',
    icon: 'receipt',
    to: '/vending-sales',
    children: [
      { label: 'Rekap Penjualan', to: '/sales-recap' },
      { label: 'Rekap Penjualan per Produk', to: '/sales-recap-product' },
      { label: 'Vending Sales', to: '/vending-sales' },
      { label: 'Vending Sales Digital', to: '/sales-digital' },
    ],
  },
  { label: 'Konfigurasi Mesin', icon: 'tune', to: '/vm-config', visible: canSeeVmConfig },
  // Figma: Stok group (1097:34077). Same paths as v1.
  {
    label: 'Stok',
    icon: 'assignment',
    to: '/stok-vending',
    children: [
      { label: 'Stok Vending', to: '/stok-vending' },
      { label: 'Riwayat Stok Ulang', to: '/histori-stok-ulang' },
    ],
  },
  {
    label: 'Kelola Vending',
    icon: 'storefront',
    to: '/kelola-vending',
    children: [
      { label: 'Live Preview', to: '/live-preview' },
      { label: 'Daftar vending', to: '/kelola-vending' },
      { label: 'Planogram', to: '/planogram' },
      { label: 'UI Material', to: '/ui-material' },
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
    ],
  },
  {
    label: 'User Management',
    icon: 'manage-accounts',
    to: '/users',
    children: [
      { label: 'Manage User', to: '/users' },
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
    ],
  },
]

export function isNavGroup(entry: NavEntry): entry is NavGroup {
  return typeof entry === 'object' && 'children' in entry
}
