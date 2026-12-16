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
    phoneDescription: 'Ketik nama atau kode mesin untuk menyaring daftarnya.',
  },
  {
    target: 'sales-period',
    title: 'Periode',
    description: 'Pilih tanggal awal dan akhir. Penjualan di tabel dan file unduhan mengikuti periode ini.',
    phoneDescription: 'Pilih tanggal awal dan akhir. Penjualan di daftar dan file unduhan mengikuti periode ini.',
  },
  {
    target: 'sales-download',
    title: 'Unduh laporan',
    description: 'Centang beberapa mesin di tabel untuk mengunduh laporannya sekaligus, atau unduh semuanya.',
    phoneDescription: 'Ketuk Pilih untuk memilih beberapa mesin, lalu unduh laporannya sekaligus.',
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

/*
 * Markers most pages share (a step whose marker isn't on screen is left out, e.g. a button the user's role
 * doesn't get):
 *   page-search   search box of PageHeader      page-filters  filter row under PageHeader
 *   page-download Download button (log pages)   page-action   the page's main button
 *   page-content  the page's main table, list or form
 */
const step = (
  target: string,
  title: string,
  description: string,
  placement?: TourStep['placement'],
  phoneDescription?: string,
): TourStep => ({ target, title, description, placement, phoneDescription })
const content = (title: string, description: string, phoneDescription?: string): TourStep =>
  step('page-content', title, description, 'top', phoneDescription)
const download = (description = 'Simpan data sesuai filter yang dipakai sebagai file Excel.'): TourStep =>
  step('page-download', 'Unduh Excel', description)

/** Machine pickers that lead to a machine's own page (logs, planogram, refill history). */
const machinePickerSteps = (what: string): TourStep[] => [
  step('page-filters', 'Cari mesin', 'Ketik kode atau nama mesin untuk menyaring daftar.'),
  content('Pilih mesin', `Klik mesin untuk membuka ${what}-nya.`),
]

/** Detail pages of one machine: filters, download, table. */
const machineDetailSteps = (filters: string, table: string): TourStep[] => [
  step('page-filters', 'Filter', filters),
  download(),
  content('Hasil', table),
]

/** Live Preview (also /editor-visual). */
const LIVE_PREVIEW_STEPS: TourStep[] = [
  step('live-machine', 'Pilih mesin', 'Ganti mesin yang tampilannya ingin dilihat.'),
  step('live-preview-area', 'Pratinjau', 'Tampilan layar mesin dan model 3D-nya, sesuai pengaturan di editor.', 'right'),
  step('live-editor', 'Editor', 'Atur tampilan fisik mesin, antarmuka layar, dan metode pembayaran. Hasilnya langsung terlihat di pratinjau, lalu Simpan Perubahan.', 'left',
    'Buka tab ini untuk mengatur tampilan fisik mesin, antarmuka layar, dan metode pembayaran. Lihat hasilnya di tab Pratinjau, lalu Simpan Perubahan.'),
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
      phoneDescription: 'Jumlah mesin online dan offline. Ketuk salah satu status untuk menyaring daftar mesin.',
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
      target: 'recap-period',
      title: 'Rentang tanggal',
      description: 'Pakai pilihan cepat atau isi sendiri tanggalnya. Rentang ini berlaku untuk ketiga tab.',
    },
    {
      target: 'recap-tabs',
      title: 'Tiga cara melihat',
      description: 'Lihat penjualan per periode, per produk, atau per mesin. Dari Per Mesin, buka produk yang laku di satu mesin.',
    },
    {
      target: 'recap-group',
      title: 'Kelompokkan',
      description: 'Jumlahkan penjualan per hari, bulan, atau tahun.',
    },
    {
      target: 'recap-chart',
      title: 'Baca grafik',
      description: 'Arahkan kursor atau ketuk batang, irisan, atau nama untuk melihat nilainya.',
    },
    {
      target: 'recap-table',
      title: 'Hasil rekap',
      description: 'Rincian angka dari semua mesin pada rentang ini.',
      placement: 'top',
    },
    {
      target: 'page-download',
      title: 'Unduh Excel',
      description: 'Simpan semua baris tabel ini sebagai Excel, sesuai pencarian dan filternya.',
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
      phoneDescription: 'Ketuk Pilih untuk memilih beberapa mesin, lalu unduh laporan stoknya sekaligus.',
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

  // ── Produk ──
  'product-categories': [
    step('page-action', 'Tambah kategori', 'Buat kategori baru untuk mengelompokkan produk.'),
    step('page-search', 'Cari kategori', 'Cari kategori berdasarkan nama.'),
    content('Daftar kategori', 'Ubah atau hapus kategori milikmu. Kategori umum dari sistem tidak bisa diubah.'),
  ],
  'product-owner-management': [
    step('page-search', 'Cari produk', 'Cari berdasarkan nama produk atau SKU.'),
    step('page-filters', 'Filter client', 'Tampilkan produk milik client tertentu saja.'),
    content('Pemilik produk', 'Klik ubah untuk memindahkan kepemilikan produk ke client lain.'),
  ],

  // ── Penjualan ──
  'vending-sales-machine': [
    step('page-filters', 'Filter', 'Cari transaksi per produk, SKU, atau slot dan pilih periodenya. Klik Reset untuk kembali ke awal.'),
    step('page-download', 'Unduh laporan', 'Simpan transaksi mesin ini sesuai filter sebagai file Excel.'),
    content('Transaksi', 'Setiap penjualan di mesin ini, lengkap dengan produk, harga, dan metode bayarnya.'),
  ],
  'vending-sales-membership': SALES_MACHINE_STEPS,
  'vending-sales-membership-machine': machineDetailSteps(
    'Saring per produk, metode bayar, dan periode. Klik Reset untuk kembali ke awal.',
    'Transaksi member di mesin ini.',
  ),
  'instax-sales-otp': SALES_MACHINE_STEPS,
  'instax-sales-otp-machine': [
    step('page-filters', 'Filter', 'Cari transaksi per produk, SKU, atau slot dan pilih periodenya.'),
    step('page-download', 'Unduh laporan', 'Simpan transaksi mesin ini sesuai filter sebagai file Excel.'),
    content('Transaksi dengan OTP', 'Penjualan mesin ini yang memakai nomor OTP.'),
  ],

  // ── Stok ──
  'refill-history': [
    step('page-filters', 'Cari & periode', 'Cari mesin dan pilih periode isi ulang yang ingin dilihat.'),
    content('Pilih mesin', 'Klik mesin untuk melihat riwayat isi ulangnya.'),
  ],
  'refill-history-machine': machineDetailSteps(
    'Pilih periode dan urutan, lalu cari berdasarkan produk atau SKU.',
    'Setiap isi ulang di mesin ini: produk, jumlah, dan waktunya.',
  ),

  // ── Kelola Vending ──
  planogram: machinePickerSteps('planogram'),
  'planogram-detail': [
    step('page-info', 'Info mesin', 'Suhu mesin, cek suhu terakhir, dan kapan mesin terakhir online.'),
    step('page-action', 'Tambah produk', 'Pasang produk ke slot mesin, lengkap dengan harga dan kapasitasnya.'),
    content(
      'Isi slot',
      'Susunan slot seperti di dalam mesin. Klik slot untuk melihat detail, mengubah, atau menghapus isinya.',
      'Susunan slot seperti di dalam mesin. Ketuk slot untuk melihat detail, mengubah, atau menghapus isinya.',
    ),
    step(
      'planogram-template',
      'Template planogram',
      'Simpan susunan slot mesin ini sebagai template, atau ganti isinya dengan template yang sudah ada.',
    ),
  ],
  'draft-planogram': [
    step(
      'page-action',
      'Buat template',
      'Mulai dari susunan mesin acuan, dari kosong, atau dari Excel. Planogram mesin juga bisa disimpan sebagai template dari halaman Planogram.',
    ),
    content(
      'Template per tipe mesin',
      'Pilih tipe mesin untuk melihat template dan susunan raknya. Untuk memakainya, buka Planogram sebuah mesin lalu pilih Terapkan Template.',
    ),
  ],
  'draft-planogram-editor': [
    step('template-name', 'Nama template', 'Beri nama yang mudah dikenali saat memilih template untuk mesin.'),
    step('template-machine', 'Mesin acuan', 'Rak dimulai dari susunan slot mesin ini. Yang berbeda darinya ditandai oranye.'),
    step('template-excel', 'Isi lewat Excel', 'Download susunan slot ini, ubah di Excel, lalu upload lagi.'),
    step('template-products', 'Produk', 'Seret produk dari sini ke slot di rak.'),
    content(
      'Susun rak',
      'Seret slot ke slot lain untuk bertukar isi. Klik slot untuk mengubah kapasitas dan harga promonya.',
      'Ketuk slot untuk memilih produk, mengubah kapasitas, atau memindahkan isinya.',
    ),
    step('page-action', 'Simpan', 'Template yang disimpan tidak mengubah mesin sampai diterapkan.', 'top'),
  ],
  'ui-material': [
    step(
      'page-filters',
      'Filter & tambah materi',
      'Saring materi per tanggal tayang, tambah materi baru, atau buka editor UI.',
      undefined,
      'Cari materi atau kode mesin. Saring per pengiklan dan posisi dari ikon filter di atas, dan tambah materi dari tombol Tambah.',
    ),
    content(
      'Daftar materi',
      'Centang materi untuk menerapkannya ke mesin. Klik materi untuk melihat atau mengubahnya.',
      'Ketuk gambar untuk melihat materi. Ketuk titik tiga untuk menerapkannya ke mesin atau menghapusnya.',
    ),
  ],
  'live-preview': LIVE_PREVIEW_STEPS,
  'editor-visual': LIVE_PREVIEW_STEPS,
  'tambah-vending': [
    content('Data mesin', 'Isi kode, nama, tipe, pemilik, dan lokasi mesin baru. Di bawahnya: konfigurasi awalnya.'),
    step('page-action', 'Simpan', 'Simpan mesin beserta konfigurasi awalnya.'),
  ],

  // ── Konfigurasi Mesin ──
  'vm-config': [
    step('page-filters', 'Pilih mesin', 'Pilih mesin yang konfigurasinya ingin diubah.'),
    content('Konfigurasi', 'Atur metode pembayaran dan pengaturan mesin lainnya.'),
    step('page-action', 'Simpan', 'Simpan perubahan. Mesin memakainya sekitar 15 menit setelah disimpan.'),
  ],

  // ── Atur Promo ──
  'almost-expired': [
    step('page-search', 'Cari mesin', 'Cari mesin berdasarkan nama atau kode.'),
    content('Pilih mesin', 'Klik mesin untuk mengatur diskon produk yang hampir kedaluwarsa.'),
  ],
  'almost-expired-detail': [
    step(
      'page-action',
      'Atur diskon',
      'Centang beberapa produk lalu atur diskonnya sekaligus. Tanpa centang, semua produk ikut diatur.',
      undefined,
      'Ketuk Pilih untuk memilih beberapa produk, lalu atur diskonnya sekaligus.',
    ),
    content('Produk hampir kedaluwarsa', 'Atur diskon per hari menjelang kedaluwarsa, dan aktifkan atau matikan per produk.'),
  ],

  // ── Membership ──
  membership: [
    step('page-action', 'Tambah member', 'Daftarkan kartu member baru. Banyak sekaligus? Pakai Template lalu Mass Insert.'),
    step('page-search', 'Cari member', 'Cari berdasarkan nomor NFC.'),
    content('Data member', 'Ubah atau hapus member langsung dari tabel ini.'),
  ],
  'membership-redeem': [
    step('page-filters', 'Cari kartu', 'Masukkan identifier kartu member untuk melihat pembeliannya.'),
    content('Riwayat pembelian', 'Pembelian yang memakai kartu ini muncul di sini.'),
  ],

  // ── Log ──
  'log-transaksi': machinePickerSteps('log transaksi'),
  'log-transaksi-machine': machineDetailSteps(
    'Saring per status dan periode. Klik Reset untuk kembali ke awal.',
    'Setiap transaksi di mesin ini beserta statusnya.',
  ),
  'log-error': machinePickerSteps('log error'),
  'log-error-machine': machineDetailSteps(
    'Saring per status dan periode. Klik Reset untuk kembali ke awal.',
    'Error yang dilaporkan mesin ini, lengkap dengan waktunya.',
  ),
  'log-perubahan': machineDetailSteps(
    'Saring per periode, tipe data, dan aksi. Klik Reset untuk kembali ke awal.',
    'Siapa mengubah apa dan kapan, di semua mesinmu.',
  ),

  // ── Billing ──
  'subscription-end': [
    step('page-info', 'Status langganan', 'Masa aktif langganan mesinmu.'),
    step('billing-tabs', 'Cara bayar', 'Bayar sendiri tagihan mesin, atau tukarkan voucher langganan.'),
    content('Tagihan', 'Pilih mesin yang ingin diperpanjang, lalu lanjutkan pembayaran.'),
  ],
  'billing-history': [
    step('page-filters', 'Filter', 'Saring pembayaran per periode dan status.'),
    download('Simpan riwayat pembayaran sesuai filter sebagai file Excel.'),
    content('Riwayat pembayaran', 'Setiap pembayaran langganan beserta statusnya.'),
  ],
  'billing-custom': [
    step('page-action', 'Buat voucher', 'Isi client, mesin, dan harga yang disepakati. Voucher ditukarkan client di halaman Billing.'),
    content('Voucher dibuat', 'Voucher langganan yang sudah dibuat dan statusnya.'),
  ],

  // ── Voucher ──
  'sales-voucher': [
    step('page-action', 'Buat voucher', 'Buat satu voucher, atau pakai Upload Massal untuk banyak sekaligus.'),
    step('page-search', 'Cari voucher', 'Cari berdasarkan kode atau nama owner.'),
    step('page-filters', 'Filter', 'Saring per status dan owner, atau unduh daftarnya ke Excel.'),
    content('Daftar voucher', 'Klik voucher untuk melihat detail dan mengubahnya.'),
  ],
  'sales-voucher-usages': [
    step('page-search', 'Cari voucher', 'Cari berdasarkan kode voucher.'),
    step('page-filters', 'Filter', 'Tampilkan pemakaian voucher milik owner tertentu.'),
    content('Riwayat pemakaian', 'Kapan dan di mesin mana tiap voucher dipakai.'),
  ],

  // ── Client Custom (Instax) ──
  'custom-instax': [
    content('Pengaturan umum', 'Aktifkan persetujuan data dan OTP, serta batas pembelian.'),
    step('instax-products', 'Produk dengan OTP', 'Pilih produk yang butuh OTP dan atur batasnya masing-masing.'),
    step('page-action', 'Simpan', 'Simpan pengaturan Instax.'),
  ],
  'instax-otp-number': [
    step('page-search', 'Cari nomor', 'Cari berdasarkan nomor HP.'),
    step('page-filters', 'Filter', 'Saring per periode dan status penukaran.'),
    download(),
    content('Nomor OTP', 'Nomor HP yang meminta OTP dan apakah sudah dipakai.'),
  ],

  // ── Operasional & Bantuan ──
  'technical-support': [content('Laporan kendala', 'Catat masalah mesin dan penanganannya.')],
  tutorial: [
    step('page-filters', 'Cari panduan', 'Cari panduan atau pilih kategorinya.'),
    content(
      'Daftar panduan',
      'Panduan penggunaan CMS dan troubleshoot mesin. Unduh PDF-nya dari tabel ini.',
      'Panduan penggunaan CMS dan troubleshoot mesin. Ketuk Unduh untuk menyimpan PDF-nya.',
    ),
  ],
  faq: [
    step('page-search', 'Cari FAQ', 'Ketik kata kunci untuk menyaring pertanyaan.'),
    step('page-action', 'Tambah FAQ', 'Tambahkan pertanyaan dan jawaban baru.'),
    content('Pertanyaan umum', 'Klik pertanyaan untuk membaca jawabannya.'),
  ],
  contact: [
    step('contact-category', 'Jenis pesan', 'Pilih kritik dan saran, atau laporkan masalah di sistem.'),
    content('Tulis pesan', 'Isi pesanmu lalu kirim. Tim Smartven akan menindaklanjutinya.'),
  ],
  announcement: [
    step('page-action', 'Buat pengumuman', 'Tulis pengumuman untuk semua client, atau simpan dulu sebagai draft.'),
    step('page-filters', 'Kategori', 'Tampilkan pengumuman per kategori.'),
    content('Pengumuman', 'Pengumuman terbaru dari tim Smartven.'),
  ],

  // ── Akun ──
  users: [
    step('page-action', 'Tambah user', 'Buat sub-akun dan pilih mesin yang boleh diaksesnya.'),
    content(
      'Daftar user',
      'Ubah akses mesin, lihat mesin yang dipegang, atau hapus user.',
      'Ketuk titik tiga untuk mengubah akses mesin, melihat mesin yang dipegang, atau menghapus user.',
    ),
  ],
  'change-password': [
    step('page-content', 'Ganti password', 'Masukkan password lama, lalu password baru dan konfirmasinya.', 'left'),
    step('page-action', 'Buka lagi', 'Dialognya tertutup? Buka lagi dari tombol ini.'),
  ],

  // ── Admin & Tools ──
  'user-package-management': [
    step('page-search', 'Cari user', 'Cari berdasarkan nama, email, paket, atau role.'),
    step('page-filters', 'Sub role', 'Tampilkan user dengan sub role tertentu.'),
    content('Paket user', 'Klik ubah untuk mengganti paket atau role user.'),
  ],
  'subscription-management': [
    step('page-search', 'Cari mesin', 'Cari berdasarkan kode atau nama mesin.'),
    step('page-filters', 'Filter', 'Saring per status langganan dan owner. Angka di tiap status adalah jumlah mesinnya.'),
    content('Langganan mesin', 'Ubah masa langganan dan pemilik tiap mesin.'),
  ],
  'client-onboarding': [
    content('Data user', 'Isi data client baru dan paketnya. Di bawahnya: mesin pertama dan konfigurasinya.'),
    step('page-action', 'Proses onboarding', 'Buat user, mesin, dan konfigurasinya sekaligus.'),
  ],
  'tag-transaction-refund': [content('Tandai refund', 'Masukkan order ID transaksi yang sudah dikembalikan dananya.')],
  'test-mid': [content('Test MID', 'Isi MID/TID merchant lalu buat QRIS kecil, bayar, dan cek settlement-nya.')],
}

export function pageTourKey(routeName: string): string {
  return `page:${routeName}`
}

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
