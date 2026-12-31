import { createRouter, createWebHistory, type RouteLocationNormalized } from 'vue-router'
import { getSession } from '@/services/auth'
import { isReadOnly } from '@/utils/access'
import { isSubscriptionExpired } from '@/utils/subscription'

declare module 'vue-router' {
  interface RouteMeta {
    /** Pages reachable without logging in. */
    public?: boolean
    /** Still open once the subscription has ended (the renewal pages). */
    allowExpired?: boolean
    /** Pages that only exist to change data: closed to read-only accounts. */
    blockReadOnly?: boolean
  }
}

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'dashboard', component: () => import('@/pages/DashboardPage.vue') },
    // Same path as v1's "Manage Produk"; sidebar: Produk → Atur Produk.
    { path: '/product', name: 'products', component: () => import('@/pages/ProductListPage.vue') },
    // Same path as v1; sidebar: Produk → Kategori Produk.
    {
      path: '/product/categories',
      name: 'product-categories',
      component: () => import('@/pages/ProductCategoryPage.vue'),
    },
    // Same path as v1; sidebar: Penjualan → Rekap Penjualan.
    { path: '/sales-recap', name: 'sales-recap', component: () => import('@/pages/SalesRecapPage.vue') },
    // The per-product recap is a tab of that page now; saved links keep their dates.
    {
      path: '/sales-recap-product',
      redirect: (to) => ({ path: '/sales-recap', query: { ...to.query, tab: 'product' } }),
    },
    // Same paths as v1; sidebar: Penjualan → Vending Sales / Vending Sales Digital.
    {
      path: '/vending-sales',
      name: 'vending-sales',
      component: () => import('@/pages/SalesMachinesPage.vue'),
      props: { channel: 'vending' },
    },
    {
      path: '/vending-sales/:machine',
      name: 'vending-sales-machine',
      component: () => import('@/pages/MachineSalesPage.vue'),
      props: true,
    },
    {
      path: '/sales-digital',
      name: 'sales-digital',
      component: () => import('@/pages/SalesMachinesPage.vue'),
      props: { channel: 'digital' },
    },
    // Same path as v1; sidebar: Stok → Stok Vending.
    { path: '/stok-vending', name: 'stock-vending', component: () => import('@/pages/StockVendingPage.vue') },
    // v1 Histori Stok Ulang is deprecated; old links land on Stok Vending.
    { path: '/histori-stok-ulang/:rest(.*)*', redirect: '/stok-vending' },
    // Kelola Vending group: preserves v1 paths and matches Figma (1097:20872, 1097:16416, 1097:24597)
    {
      path: '/kelola-vending',
      name: 'kelola-vending',
      component: () => import('@/pages/KelolaVendingPage.vue'),
    },
    // Same paths as v1; sidebar: Kelola Vending → Draft Planogram.
    {
      path: '/kelola-vending/draft-planogram',
      name: 'draft-planogram',
      component: () => import('@/pages/DraftPlanogramPage.vue'),
      meta: { blockReadOnly: true },
    },
    {
      path: '/kelola-vending/draft-planogram/:id(\\d+|baru)',
      name: 'draft-planogram-editor',
      component: () => import('@/pages/DraftPlanogramEditorPage.vue'),
      props: true,
      meta: { blockReadOnly: true },
    },
    {
      path: '/kelola-vending/:machine',
      redirect: (to) =>
        to.query.detail === 'true'
          ? `/kelola-vending?machine=${encodeURIComponent(String(to.params.machine))}&detail=true`
          : `/planogram/${encodeURIComponent(String(to.params.machine))}`,
    },
    {
      // v1 "Planogram" list: machines are picked from Daftar Vending now (user, 2026-12-31).
      path: '/planogram',
      redirect: (to) => ({ path: '/kelola-vending', query: to.query.search ? { search: to.query.search } : {} }),
    },
    {
      path: '/planogram/:machine',
      name: 'planogram-detail',
      component: () => import('@/pages/PlanogramDetailPage.vue'),
      props: true,
    },
    {
      path: '/ui-material',
      name: 'ui-material',
      component: () => import('@/pages/UiMaterialPage.vue'),
    },
    {
      path: '/live-preview',
      name: 'live-preview',
      component: () => import('@/pages/LivePreviewPage.vue'),
    },
    {
      path: '/kelola-vending/live-preview',
      redirect: '/live-preview',
    },
    {
      path: '/ui-editor',
      redirect: '/live-preview',
    },
    {
      path: '/editor-visual',
      name: 'editor-visual',
      component: () => import('@/pages/LivePreviewPage.vue'),
    },
    // Billing and subscription expiration: preserves v1 path (/subscription-end) and supports /billing
    {
      path: '/subscription-end',
      name: 'subscription-end',
      component: () => import('@/pages/BillingPage.vue'),
      meta: { allowExpired: true },
    },
    {
      path: '/billing-history',
      name: 'billing-history',
      component: () => import('@/pages/BillingHistoryPage.vue'),
      meta: { allowExpired: true },
    },
    {
      path: '/billing',
      name: 'billing',
      redirect: '/subscription-end',
    },
    // Same paths as v1's "Log" group (pages/log-transaksi, pages/log-error, pages/log-perubahan).
    {
      path: '/log-transaksi',
      name: 'log-transaksi',
      component: () => import('@/pages/LogMachinesPage.vue'),
      props: { kind: 'transaction' },
    },
    {
      path: '/log-transaksi/:machine',
      name: 'log-transaksi-machine',
      component: () => import('@/pages/TransactionLogPage.vue'),
      props: true,
    },
    {
      path: '/log-error',
      name: 'log-error',
      component: () => import('@/pages/LogMachinesPage.vue'),
      props: { kind: 'error' },
    },
    {
      path: '/log-error/:machine',
      name: 'log-error-machine',
      component: () => import('@/pages/ErrorLogPage.vue'),
      props: true,
    },
    { path: '/log-perubahan', name: 'log-perubahan', component: () => import('@/pages/ChangeLogPage.vue') },
    // Same path as v1's "VM & Machine Config" (pages/vm-config); sidebar: Configs.
    { path: '/vm-config', name: 'vm-config', component: () => import('@/pages/VmConfigPage.vue') },
    // Same path as v1's "Ubah Password" (pages/ganti-password/index.vue)
    {
      path: '/ganti-password',
      name: 'change-password',
      component: () => import('@/pages/ChangePasswordPage.vue'),
    },
    // Promo & Flash sale: preserves v1 paths and matches Figma (1097:35691)
    {
      // Pick a machine (v1 pages/flashsale/index.vue), then its flashsale list (kelola-[machine].vue).
      path: '/flashsale',
      name: 'flashsale',
      component: () => import('@/pages/FlashsaleMachinesPage.vue'),
    },
    {
      path: '/flashsale/:machine',
      name: 'flashsale-machine',
      component: () => import('@/pages/FlashsalePage.vue'),
    },
    {
      path: '/flashsale/kelola-:machine',
      redirect: (to) => `/flashsale/${to.params.machine}`,
    },
    {
      path: '/flashsale/tambah-:machine',
      redirect: (to) => `/flashsale/${to.params.machine}?action=add`,
    },
    {
      path: '/almost-expired',
      name: 'almost-expired',
      component: () => import('@/pages/AlmostExpiredPage.vue'),
    },
    {
      path: '/almost-expired/:machine',
      name: 'almost-expired-detail',
      component: () => import('@/pages/AlmostExpiredDetailPage.vue'),
    },
    {
      path: '/flashsale/almost-expired',
      redirect: '/almost-expired',
    },
    {
      path: '/diskon-kedaluarsa',
      redirect: '/almost-expired',
    },
    {
      path: '/diskon-kedaluarsa/:machine',
      redirect: (to) => `/almost-expired/${to.params.machine}`,
    },
    // Help & Support: preserves v1 paths (/tutorial and /faq)
    {
      path: '/tutorial',
      name: 'tutorial',
      component: () => import('@/pages/TutorialPage.vue'),
    },
    {
      path: '/faq',
      name: 'faq',
      component: () => import('@/pages/FaqPage.vue'),
    },
    // Same path as v1 (pages/tools/test-mid).
    { path: '/tools/test-mid', name: 'test-mid', component: () => import('@/pages/TestMidPage.vue') },
    // Admin: same paths as v1 (pages/subscription-management, pages/product/owner-management,
    // pages/admin/tag-transaction-refund.vue).
    {
      path: '/user-package-management',
      name: 'user-package-management',
      component: () => import('@/pages/UserPackagePage.vue'),
    },
    {
      path: '/client-onboarding',
      name: 'client-onboarding',
      component: () => import('@/pages/ClientOnboardingPage.vue'),
      meta: { blockReadOnly: true },
    },
    {
      path: '/subscription-management',
      name: 'subscription-management',
      component: () => import('@/pages/SubscriptionManagementPage.vue'),
    },
    {
      path: '/product/owner-management',
      name: 'product-owner-management',
      component: () => import('@/pages/ProductOwnerPage.vue'),
    },
    {
      path: '/admin/tag-transaction-refund',
      name: 'tag-transaction-refund',
      component: () => import('@/pages/TagRefundPage.vue'),
    },
    // Voucher and Buat Voucher Subscription: same paths as v1 (pages/sales-voucher, sales-voucher-usages,
    // billing-custom).
    { path: '/sales-voucher', name: 'sales-voucher', component: () => import('@/pages/SalesVoucherPage.vue') },
    {
      path: '/sales-voucher-usages',
      name: 'sales-voucher-usages',
      component: () => import('@/pages/VoucherUsagePage.vue'),
    },
    {
      path: '/billing-custom',
      name: 'billing-custom',
      component: () => import('@/pages/CustomVoucherPage.vue'),
      meta: { blockReadOnly: true },
    },
    // Membership: same paths as v1 (pages/membership, membership-redeem, vending-sales-membership).
    { path: '/membership', name: 'membership', component: () => import('@/pages/MembershipPage.vue') },
    { path: '/membership-redeem', name: 'membership-redeem', component: () => import('@/pages/MemberRedeemPage.vue') },
    {
      path: '/vending-sales-membership',
      name: 'vending-sales-membership',
      component: () => import('@/pages/SalesMachinesPage.vue'),
      props: { channel: 'membership' },
    },
    {
      path: '/vending-sales-membership/:machine',
      name: 'vending-sales-membership-machine',
      component: () => import('@/pages/MemberSalesPage.vue'),
      props: true,
    },
    // Same paths as v1 (pages/refill-history, pages/tambah-vending, pages/technical-support).
    { path: '/refill-history', name: 'refill-history', component: () => import('@/pages/RefillMachinesPage.vue') },
    {
      path: '/refill-history/:machine',
      name: 'refill-history-machine',
      component: () => import('@/pages/RefillHistoryPage.vue'),
      props: true,
    },
    {
      path: '/tambah-vending',
      name: 'tambah-vending',
      component: () => import('@/pages/AddVendingPage.vue'),
      meta: { blockReadOnly: true },
    },
    {
      path: '/technical-support',
      name: 'technical-support',
      component: () => import('@/pages/TechnicalSupportPage.vue'),
    },
    // Client Custom › Fujifilm Instax: same paths as v1 (pages/custom-instax, instax-otp-number, instax-sales-otp).
    { path: '/custom-instax', name: 'custom-instax', component: () => import('@/pages/CustomInstaxPage.vue') },
    { path: '/instax-otp-number', name: 'instax-otp-number', component: () => import('@/pages/InstaxOtpPage.vue') },
    {
      path: '/instax-sales-otp',
      name: 'instax-sales-otp',
      component: () => import('@/pages/SalesMachinesPage.vue'),
      props: { channel: 'instax-otp' },
    },
    {
      path: '/instax-sales-otp/:machine',
      name: 'instax-sales-otp-machine',
      component: () => import('@/pages/MachineSalesPage.vue'),
      props: (route) => ({ machine: route.params.machine, withOtp: true }),
    },
    // Same paths as v1 (pages/kontak, pages/announcement/index.vue and [...slug].vue).
    { path: '/kontak', name: 'contact', component: () => import('@/pages/ContactPage.vue') },
    {
      path: '/announcement/:permalink?',
      name: 'announcement',
      component: () => import('@/pages/AnnouncementBoardPage.vue'),
      props: true,
    },
    // User Management: preserves legacy path (/users) and matches Figma (1097:28128)
    {
      path: '/users',
      name: 'users',
      component: () => import('@/pages/UserManagementPage.vue'),
      meta: { blockReadOnly: true },
    },
    {
      path: '/user-management',
      redirect: '/users',
    },
    { path: '/login', name: 'login', component: () => import('@/pages/LoginPage.vue'), meta: { public: true } },
    // Same path as v1 so existing links keep working.
    {
      path: '/lupa-password',
      name: 'forgot-password',
      component: () => import('@/pages/ForgotPasswordPage.vue'),
      meta: { public: true },
    },
    { path: '/403', name: 'forbidden', component: () => import('@/pages/ForbiddenPage.vue') },
    // Dev-only UI kit preview.
    { path: '/components', name: 'components', component: () => import('@/pages/ComponentGallery.vue'), meta: { public: true } },
    { path: '/:pathMatch(.*)*', name: 'not-migrated', component: () => import('@/pages/NotMigratedPage.vue') },
  ],
})

router.beforeEach((to) => {
  const session = getSession()
  if (!to.meta.public && !session) return { name: 'login', query: { redirect: to.fullPath } }
  if (to.name === 'login' && session) return { path: '/' }
  // v1 checkLogin(): an ended subscription sends the account to the renewal page. v1 only checked on
  // the dashboard; here every page but the billing ones is closed until it is renewed.
  if (session && !to.meta.public && !to.meta.allowExpired && isSubscriptionExpired(session)) {
    return { name: 'subscription-end' }
  }
  if (to.meta.blockReadOnly && isReadOnly(session)) return { name: 'forbidden' }
})

/** The other page being opened, while its code downloads; the current page stays up until then. */
let opening: RouteLocationNormalized | null = null
router.beforeEach((to, from) => {
  opening = to.path === from.path ? null : to
})
router.afterEach((to) => {
  if (opening === to) opening = null
})

// Lists keep their filters in the URL, often after a pause in typing or an answer from the API. Starting that
// update while another page is opening would cancel going there: the click on the menu seemed to do nothing.
const replace = router.replace
router.replace = (to) => {
  const filtersOnly = typeof to === 'object' && !('path' in to) && !('name' in to)
  return opening && filtersOnly ? Promise.resolve() : replace(to)
}

// After a new version is deployed, a tab opened before it asks for page files that no longer exist, and clicking a
// menu did nothing. Load the page afresh instead; once per half minute, so a page that really is broken can't loop.
const RELOADED_AT = 'smartven.reloaded-at'
router.onError((error: unknown, to) => {
  if (opening === to) opening = null
  const missingFile = /dynamically imported module|importing a module script|preload CSS/i.test(String(error))
  if (!missingFile || !navigator.onLine) return
  if (Date.now() - Number(sessionStorage.getItem(RELOADED_AT) ?? 0) < 30_000) return
  sessionStorage.setItem(RELOADED_AT, String(Date.now()))
  window.location.assign(to.fullPath)
})
