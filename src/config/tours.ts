// Product tour content. Not in Figma (only the Flashsale onboarding is); the tooltip reuses its style.
// The sidebar tour is mandatory on a user's first visit to v2; page tours start the first time a page opens.
import { visibleNavigation } from '@/config/navigation'
import type { TourDefinition, TourStep } from '@/types/tour'
import type { User } from '@/types/user'

export const SIDEBAR_TOUR_KEY = 'sidebar'

/** `data-tour` id of a top-level sidebar entry. */
export function navTourId(label: string): string {
  return `nav-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`
}

/** What each top-level menu holds; keyed by its label in config/navigation.ts. */
const NAV_DESCRIPTIONS: Record<string, string> = {
  Dashboard: 'Ringkasan bisnis: omzet bulan ini, status mesin, dan mesin yang perlu perhatian.',
  Pengumuman: 'Pengumuman resmi dari tim Smartven.',
  Produk: 'Kelola daftar produk dan kategorinya. Mulai dari sini sebelum mengisi mesin.',
  Penjualan: 'Rekap penjualan dan transaksi per mesin. Semua laporan bisa diunduh ke Excel.',
  'Konfigurasi Mesin': 'Pengaturan VM dan mesin, misalnya metode pembayaran yang aktif.',
  'Client Custom': 'Fitur khusus klien, seperti Fujifilm Instax.',
  Stok: 'Pantau sisa stok tiap mesin dan riwayat isi ulang.',
  'Kelola Vending': 'Daftar mesin, planogram, materi tampilan, dan live preview layar mesin.',
  'Atur Promo': 'Buat flashsale dan diskon untuk produk yang hampir kedaluwarsa.',
  Membership: 'Data member dan riwayat penukaran poin.',
  Log: 'Riwayat transaksi, error, dan perubahan data di mesin.',
  Operasional: 'Laporan kendala ke tim technical support.',
  Billing: 'Perpanjang langganan dan lihat riwayat pembayarannya.',
  Voucher: 'Buat voucher promo mesin dan pantau pemakaiannya.',
  'User Management': 'Tambah sub-akun dan atur mesin yang boleh mereka akses.',
  Admin: 'Alat internal: paket user, langganan mesin, dan onboarding klien.',
  Tools: 'Alat uji, misalnya Test MID pembayaran.',
  Bantuan: 'Tutorial, FAQ, dan kontak tim Smartven kalau ada kendala.',
}

/** The menu tour, built from the entries this user can see. */
export function sidebarTour(user: User | null): TourDefinition {
  const menuSteps = visibleNavigation(user).flatMap((entry): TourStep[] =>
    entry === 'divider'
      ? []
      : [
          {
            target: navTourId(entry.label),
            title: entry.label,
            description: NAV_DESCRIPTIONS[entry.label] ?? `Buka menu ${entry.label}.`,
            placement: 'right',
          },
        ],
  )
  return {
    key: SIDEBAR_TOUR_KEY,
    mandatory: true,
    // Below the lg breakpoint the sidebar is hidden: the menu tour waits for a screen that shows it.
    needs: visibleNavigation(user).flatMap((entry) => (entry === 'divider' ? [] : [navTourId(entry.label)])),
    steps: [
      {
        title: 'Selamat datang di Smartven CMS v2',
        description:
          'Tampilannya baru, fiturnya tetap sama. Kami tunjukkan isi tiap menu dulu, tidak sampai satu menit.',
      },
      ...menuSteps,
      {
        target: 'tour-help',
        title: 'Butuh panduan lagi?',
        description:
          'Klik tombol ini untuk memutar panduan halaman yang sedang dibuka. Panduan bisa dimatikan atau diulang dari menu profil.',
        placement: 'left',
      },
    ],
  }
}

const SALES_MACHINE_STEPS: TourStep[] = [
  {
    target: 'sales-machine-search',
    title: 'Cari mesin',
    description: 'Ketik nama atau kode mesin untuk menyaring tabel.',
  },
  {
    target: 'sales-period',
    title: 'Periode',
    description: 'Pilih tanggal awal dan akhir. Penjualan di tabel dan file unduhan mengikuti periode ini.',
  },
  {
    target: 'sales-download',
    title: 'Unduh laporan',
    description: 'Centang beberapa mesin di tabel untuk mengunduh laporannya sekaligus, atau unduh semuanya.',
  },
  {
    target: 'sales-table',
    title: 'Penjualan per mesin',
    description: 'Klik nama mesin untuk melihat detail transaksinya.',
    placement: 'top',
  },
]

/**
 * Flashsale walkthrough (Figma 9.5–9.8). /flashsale first asks for a machine; on /flashsale/:machine the
 * `before` actions registered by FlashsalePage open the two modals (the item step uses the first flashsale) so each step shows the real screen
 * (nothing is saved).
 */
/** FlashsalePage action that closes what the tour opened. */
const FLASHSALE_TOUR_END = 'flashsale:end'

const FLASHSALE_PICK_MACHINE_STEP: TourStep = {
  target: 'flashsale-machines',
  title: 'Pilih Mesin',
  description: 'Flashsale diatur per mesin. Klik mesin yang produknya ingin kamu diskon.',
  placement: 'top',
}

const FLASHSALE_STEPS: TourStep[] = [
  {
    target: 'flashsale-add',
    title: 'Tambahkan Flashsale',
    description: 'Flashsale mesin ini ada di daftar di bawah. Buat yang baru lewat tombol ini.',
    placement: 'bottom',
    before: 'flashsale:list',
  },
  {
    target: 'flashsale-info-modal',
    title: 'Atur Jadwal & Diskon',
    description: 'Beri nama, isi tanggal, jam, hari, dan besar diskonnya, lalu lanjut tambah item.',
    placement: 'left',
    before: 'flashsale:add-modal',
  },
  {
    target: 'flashsale-item-modal',
    title: 'Tambah Item Flashsale',
    description: 'Tambah produk mesin lewat Tambah Item Lainnya. Harga flashsale dihitung dari diskonnya.',
    placement: 'left',
    before: 'flashsale:item-modal',
  },
  {
    target: 'flashsale-items',
    title: 'Item Flashsale',
    description: 'Flashsale tampil di mesin sesuai jadwalnya. Aktifkan, ubah, tambah item, atau hapus dari sini.',
    placement: 'top',
    before: 'flashsale:items',
  },
]

/** Page tours, keyed by route name (src/router/index.ts). */
const PAGE_TOURS: Record<string, TourStep[]> = {
  dashboard: [
    {
      target: 'dashboard-revenue',
      title: 'Omzet bulan ini',
      description: 'Total penjualan bulan berjalan dan pertumbuhannya dibanding bulan lalu, lengkap dengan target omzet.',
    },
    {
      target: 'dashboard-status',
      title: 'Status mesin',
      description: 'Jumlah mesin online dan offline. Klik salah satu status untuk menyaring tabel di bawah.',
    },
    {
      target: 'dashboard-attention',
      title: 'Perlu perhatian',
      description: 'Mesin yang stoknya menipis, error, atau offline. Klik untuk langsung melihat mesinnya.',
    },
    {
      target: 'dashboard-machines',
      title: 'Daftar mesin',
      description: 'Performa tiap mesin hari ini. Gunakan filter untuk menyaring dan tombol unduh untuk ekspor ke Excel.',
      placement: 'top',
    },
    {
      target: 'notifications',
      title: 'Notifikasi',
      description: 'Peringatan stok menipis, mesin offline, dan pengumuman muncul di sini.',
    },
  ],
  products: [
    {
      target: 'product-add',
      title: 'Tambah produk',
      description: 'Tambahkan produk baru lengkap dengan harga, foto, dan kategori.',
    },
    {
      target: 'page-search',
      title: 'Cari produk',
      description: 'Cari produk berdasarkan nama.',
    },
    {
      target: 'product-list',
      title: 'Daftar produk',
      description: 'Saring per kategori, lalu ubah atau hapus produk langsung dari tabel ini.',
      placement: 'top',
    },
  ],
  'sales-recap': [
    {
      target: 'recap-group',
      title: 'Jenis rekap',
      description: 'Jumlahkan penjualan per hari, bulan, atau tahun.',
    },
    {
      target: 'recap-period',
      title: 'Periode',
      description: 'Pilih rentang tanggal yang ingin direkap.',
    },
    {
      target: 'recap-download',
      title: 'Unduh Excel',
      description: 'Simpan rekap periode ini sebagai file Excel.',
    },
    {
      target: 'recap-table',
      title: 'Hasil rekap',
      description: 'Penjualan, transaksi, dan qty per periode dari semua mesin.',
      placement: 'top',
    },
  ],
  'vending-sales': SALES_MACHINE_STEPS,
  'sales-digital': SALES_MACHINE_STEPS,
  'stock-vending': [
    {
      target: 'page-search',
      title: 'Cari mesin',
      description: 'Cari mesin berdasarkan nama atau kode.',
    },
    {
      target: 'stock-download',
      title: 'Unduh laporan stok',
      description: 'Centang beberapa mesin di tabel untuk mengunduh laporan stoknya sekaligus.',
    },
    {
      target: 'stock-table',
      title: 'Stok per mesin',
      description: 'Sisa stok tiap mesin. Urutkan untuk menemukan mesin yang paling perlu diisi ulang.',
      placement: 'top',
    },
  ],
  'kelola-vending': [
    {
      target: 'vending-filter',
      title: 'Cari mesin',
      description: 'Cari berdasarkan nama atau pilih mesin tertentu.',
    },
    {
      target: 'vending-card',
      title: 'Kartu mesin',
      description: 'Klik kartu untuk melihat detail mesin, mengganti nama, membuka planogram, atau live preview.',
    },
  ],
  flashsale: [FLASHSALE_PICK_MACHINE_STEP],
  'flashsale-machine': FLASHSALE_STEPS,
}

export function pageTourKey(routeName: string): string {
  return `page:${routeName}`
}

/** The tour of a page, or null when the page has none yet. */
/** Tour actions run when a page's tour ends (registered by that page). */
const PAGE_TOUR_AFTER: Record<string, string> = {
  'flashsale-machine': FLASHSALE_TOUR_END,
}

export function pageTour(routeName: string): TourDefinition | null {
  const steps = PAGE_TOURS[routeName]
  return steps ? { key: pageTourKey(routeName), steps, after: PAGE_TOUR_AFTER[routeName] } : null
}

/**
 * After the first product is saved: where it goes next (Kelola Vending), then how to promote it with a
 * flashsale: the menu, then the machine picker; the machine page's own tour covers the two modals.
 * Replaces the Figma "Flashsale Onboarding" flow (9.3–9.8: 1097:22194, 1097:22306, 1097:35691, 1097:39795,
 * 1097:40947, 1097:30083).
 */
export const PRODUCT_FLASHSALE_TOUR: TourDefinition = {
  key: 'flow:product-flashsale',
  alsoCompletes: [pageTourKey('flashsale')],
  steps: [
    {
      target: navTourId('Kelola Vending'),
      title: 'Setelah ini: Kelola Vending',
      description: 'Produk yang sudah dibuat dipasang ke slot mesin lewat Planogram di menu Kelola Vending.',
      placement: 'right',
    },
    {
      target: navTourId('Atur Promo'),
      title: 'Atur Flashsale di sini!',
      description: 'Mau produknya cepat laku? Buat flashsale dari menu Atur Promo. Kami tunjukkan caranya.',
      placement: 'right',
    },
    // The rest is shown on the machine's page the first time it's opened (page tour 'flashsale-machine').
    { ...FLASHSALE_PICK_MACHINE_STEP, route: '/flashsale' },
  ],
}
