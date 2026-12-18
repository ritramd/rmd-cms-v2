# Mobile version — design

Figma: file `KLQU1XbYUiUaQTNY6XqGhH`, canvas `1097:56290` "CMS - FINAL HANDOFF v.1.0 - Mobile" (phone width 390).
Screenshots and node ids are cached in the workspace at `../.figma-cache/KLQU1XbYUiUaQTNY6XqGhH/mobile/`
(`frames.md`, `nodes/<id>.png`).

## Why
Below 1024px the sidebar disappears with nothing in its place, so a phone user can't leave the page they landed
on, and wide tables have to be dragged sideways. The design team has handed off mobile screens; this builds them.

## Goals
- Every signed-in page can be reached and used on a phone.
- The pages with a mobile design follow its **layout**: cards instead of tables, bottom sheets instead of
  centred modals, a floating add button.
- Desktop (≥ 1024px) looks and behaves exactly as today.
- Update 2026-12-18 (part 4): tablets (768–1023px) get the phone layout too (`isMobile` < 1024px), since the
  tables scrolled sideways there; every signed-in page has a card layout or a form that fits a phone.

## Non-goals
- Card layouts for pages without a mobile design (Daftar Produk, Rekap Penjualan, Log, Voucher, Membership,
  Instax, Admin, …). They get the shell, sheets and tighter spacing; their tables still scroll inside their card.
- Backend changes, new routes, new npm packages.
- An installable app (PWA), offline use, push notifications, swipe gestures.

## Anti-goals
- A second copy of any page's logic. One page, one set of services, one URL state.
- Showing invented numbers because the design has a slot for them.

## Decided with the project owner
- **Approach 1** below.
- **Colours and font as on desktop** (`#6495ED`, Plus Jakarta Sans, the tokens in `main.css`), not the mobile
  canvas's purple `#5B47E0` and Inter. Figma mobile is followed for layout only. Where a desktop component already
  uses `font-inter` or `brand`, its mobile view keeps that.
- **The sidebar opens from the hamburger** at the top left, with today's menus and access rules. "Peta Lokasi",
  "Kesehatan Mesin" and the renamed groups in the Figma drawer are not added.
- Scope and build order as in "Build order".
- The dashboard shows the daily chart and transactions per machine, and Stok Vending gets level tabs using the
  desktop's colour bands with wording that fits them. Stok Vending has no date filter.

## Approaches considered
1. **One page, two views (chosen).** Pages keep their state and services. Table components show cards on phones;
   the shared `AppModal` turns into a bottom sheet. Cost: each designed table needs a card component.
2. **Separate mobile pages.** Freest to match Figma, but the logic of ~14 pages exists twice and every later
   change has to be made twice.
3. **CSS only.** Fastest, but tables still scroll sideways and the result doesn't look like the design.

## Breakpoints
| Width | Navigation | Lists and modals |
|---|---|---|
| < 768 (`md`) | hamburger drawer | cards, bottom sheets, floating add button |
| 768–1023 | hamburger drawer | cards, floating add button, centred modals (cards since part 4; before: desktop tables) |
| ≥ 1024 (`lg`) | sidebar, as today | as today |

`useBreakpoint().isMobile` (matchMedia, < 1024px since part 4, reactive) decides card vs. table, so only one of them is in the DOM.
Pure spacing changes use Tailwind prefixes; base classes become the phone value and the current value moves to `md:`.

## Shared pieces

### Navigation drawer (Figma 1097:77447, 1097:76976)
- A native `<dialog>` (focus kept inside, Esc closes) sliding in from the left, about 320px wide, rest of the page
  dimmed. Closes on ✕, a tap outside, Esc, and after navigating.
- Holds the existing `AppSidebar` menu, so groups, badges, `visible` rules and the remembered open groups are shared.
- Footer: user name and role, "Panduan halaman ini" (replaces the floating "?" on phones), and "Keluar". Tapping the
  user row opens the profile menu's content (ganti password, panduan switch, paket, keluar) as a bottom sheet;
  that content is shared with the desktop popover, not copied.
- The Online/Offline/Alerts chips in the drawer are left out: they'd cost an extra request on every page.

### Header
- `AppHeader` and `PageHeader` become one compact sticky bar below `lg`: ☰, title (one line, truncated), page
  actions, bell. The avatar moves into the drawer.
- Detail pages (`/vending-sales/:machine`, `/planogram/:machine`, `/flashsale/:machine`, `/almost-expired/:machine`,
  and the other detail routes) show ← to their list instead of ☰.
- A page's search is always visible as a full-width field under the bar, as most Figma frames draw it, so the bar
  has no separate search icon.
- The notification panel opens as a sheet on phones.

### Bottom sheet (e.g. 1097:57955, 1097:62427, 1097:73564)
- `AppModal` becomes a bottom sheet below `md`: full width, rounded top, grab bar (decorative), max 90% of the
  visible height, scrolling body. All 30+ modals and `ConfirmDialog` get this without changes of their own.
- `EditAlmostExpiredModal`, `PlanogramDetailModal` and `DownloadConfirmModal` have their own shells; they move onto
  `AppModal` or get the same phone styling, with their desktop look unchanged.
- Long forms (Tambah/Ubah User, Tambah Konten, Planogram, Flashsale) use a full-height version with Batal/Simpan
  pinned at the bottom.
- `ActionSheet`: the list that opens from a card's ⋮ (icon + label, destructive action in red).

### Lists
- Card lists keep the table component's props, events, loading, error and empty states.
- "Muat lebih banyak" raises the page size 10 → 25 → 50 → 100, the steps desktop already offers, keeping the
  loaded cards on screen while fetching. Beyond 100, or on a link with `?page=2`, the normal pager shows. The URL
  stays the same between phone and desktop. Stok Vending differs, see "Data for the new numbers".
- Selecting several items: "Pilih" in the header turns on checkboxes and a bottom bar with the count and action;
  "Batal" leaves it and clears the selection.
- Floating add button, bottom right, with a label. The floating "?" is hidden below `md`.

### Details that break phones if missed
- Inputs are 16px below `md` (iOS zooms into smaller ones).
- Heights use `dvh`, and bottom bars respect `env(safe-area-inset-bottom)` (`viewport-fit=cover`).
- Touch targets are at least 44px. The page itself never scrolls sideways.

## Screens
"Left out" lists what Figma shows but the app has no data, route or permission for.

| # | Page | On phones | Left out, and why |
|---|---|---|---|
| 1 | Login, Lupa Password (56676–57190) | Logo block, form card, ← on reset, show/hide password; errors stay in the toast | Syarat & Ketentuan link: no such page |
| 2 | Dashboard (56298, 56509) | Online/Offline/Perlu perhatian chips; revenue card with target; status and "Penjualan Hari Ini" (`/recap-sales` daily total and growth) side by side, the latter with a 7-day bar chart; Perlu Perhatian cards; machines as cards with today's sales and transaction count, filter and ⋮. See "Data for the new numbers" | "Daftar Mesin" isn't a separate page, "Lihat Semua" expands the list in place |
| 3 | Vending Sales, Digital, Membership, OTP (60219, 60644) | Machine rows with download and ›; filter icon opens the Pilih Tanggal sheet; active range as a removable strip; Pilih mode for downloading several | — |
| 4 | Vending Sales detail (61085–61958) | Item filter (product / SKU / slot) with removable chips, date button, transactions that expand to SKU, slot, harga SKU, OTP; sort lives in the filter sheet | — |
| 5 | Stok Vending (62180–62945) | Tabs Semua / Menipis / Sedang / Aman with counts; cards with level bar and the same status word; Pilih mode, "Unduh (n)" bar; lowest/highest-first switch. See "Data for the new numbers" | Date filter: stock is the current level, there is no history to filter (agreed with the project owner). "Lihat Stok": its page was retired |
| 6 | Daftar Vending (63416, 65087, 65183) | Two-column grid; detail as a full-height sheet with rename, Planogram and Live Preview | CIMB/Event/Kelapa Gading chips: machines have no such group, the machine dropdown stays. Add button: ops/dev only, stays in the menu |
| 7 | Planogram (58953–58755, 65758–66183) | Temperature/check/online chips; search; Semua/Stok Rendah/Habis (computed from the loaded items, "rendah" = under 30% as the red stock badge); cards with ⋮ → Lihat, Ubah, Hapus; add button | — |
| 8 | Live Preview (65371, 65480, 65638, 65696) | "Pratinjau" and "Pengaturan" as two switchable panes, the settings with their existing tabs full width; notice that theme editing is easier on a computer | Phone fullscreen mode: the preview already fills the screen |
| 9 | Flashsale, Almost Expired (71544–72318) | Flashsale/Almost Expired switch on both machine lists; campaign cards with schedule, days, status switch, Add Item, Edit; Pilih mode to delete; expiring items as cards | Inline price edit: the app edits discount per day (v1 rule), so the discount sheet opens. Terjadwal/Berakhir labels: the app's status is Aktif/Non Aktif |
| 10 | UI Material (66628–71275) | Cards with thumbnail, position, machine count, ⋮ → Pratinjau, Terapkan/Jadwal, Hapus; search and Pengiklan/Posisi filter over the loaded list; "UI Editor" shows the "lakukan di PC atau laptop" notice (67961) | Pilih with bulk delete: desktop has no bulk delete either |
| 11 | Manage User (73037–74218) | Cards with initials, package badge, machine count, ⋮ → Ubah, Lihat Mesin, Hapus; package chips using the real packages; quota message as today | — |
| 12 | Tutorial & Troubleshoot (57399) | Two-column cards with Unduh; category chips. 63825 is an older variant of the same screen | — |
| 13 | Billing (74475–78317, 57613) | Tabs; machine search in the picker; packages stacked; "Bayar Sekarang + total" pinned at the bottom | Package feature list: not in the app's data |

### Data for the new numbers
All of it comes from endpoints that exist on the backend's `stable` branch; nothing changes there.

- **7-day bar chart** (Dashboard, "Penjualan Hari Ini"): `GET /sales/recap?groupBy=day` for today and the six days
  before, through the existing `fetchSalesRecap`. One bar per day's `gross`, today's bar in `primary`, the others in
  `primary-soft`. Days without sales come back as 0 and show as a flat stub. Tapping a bar shows its date and amount.
- **Transactions per machine today** (Dashboard cards): `GET /sales/recap/machine` with today as start and end date,
  one request for all machines, matched on machine code. Needs a service function and type in v2. The rupiah amount
  stays `today_sales` as on desktop. That one counts by the time a sale was recorded, the recap by the time it was
  paid, so the two can differ slightly around midnight.
- Both are extras: if either request fails, the chart or the count is hidden and the rest of the dashboard still
  works. They are only requested below `md`.
- **Stock tabs** (Stok Vending): the level is total stock ÷ total capacity of the machine, which is what `isi` from
  `GET /vending-stock` already holds. Bands are the desktop's (`stockBand` in `utils/stock.ts`), and so are the words,
  taken from the dashboard's machine filter and its "Stok Menipis" alert:

  | Tab | Level | Colour |
  |---|---|---|
  | Semua | all, including machines without capacity (N/A) | primary |
  | Menipis | below 40%, including 0% | red |
  | Sedang | 40–69% | orange |
  | Aman | 70% and up | green |

  Figma's "Habis" doesn't fit because red starts below 40%, not at 0%. A 0% machine keeps the "empty" icon the
  desktop bar has, and lowest-first order puts it on top.
- The endpoint can't filter or count by level, so on phones the page loads all of the account's machines in one
  request and does tabs, counts, search and "Muat lebih banyak" in the browser. Counts follow the search. Desktop
  keeps its paged request. The endpoint does one extra lookup per machine, so step 4 measures the load time on the
  account with the most machines; if it's slow, a `level` filter in the backend is proposed separately.

`SalesMachineTable` is also the machine picker for Planogram, Flashsale and the logs, so those get cards for free.

While in `VendingCard`: it shows a made-up "Terakhir Online 2025-09-16 00:56:51" when a machine has never reported.
Both views will show "-".

## Product tour
- `data-tour` marks stay on the same wrappers, so page tours work on cards; steps whose element isn't shown are
  skipped, as today.
- The mandatory menu tour keeps waiting for a screen ≥ 1024px.

## Build order
Each step builds, is checked, and can be merged by itself:
1. Shell: drawer, headers, sheets, `useIsMobile`, spacing. Every page is usable after this step.
2. Login, Dashboard
3. Penjualan (list, detail)
4. Stok
5. Daftar Vending, Planogram, Live Preview
6. Flashsale, Almost Expired
7. UI Material
8. Manage User
9. Bantuan
10. Billing

## Checks
- `pnpm run build` after each step.
- Screenshots at 390×844 next to the Figma frame, and at 1440×900 before/after to show desktop didn't change.
- The e2e suite (`../e2e/cms-v2`) gets a phone-size spec: every page opens without sideways page scroll, the
  hamburger opens the drawer and navigates, and one sheet, one card list and Pilih mode work. The existing desktop
  specs still pass. The suite seeds and cleans its own data in staging, as it does now.

## Left to the builder
Component names and file split, animation timing, how the white wordmark gets a visible colour on the light login
page, and exact spacing where Figma frames disagree with each other.
