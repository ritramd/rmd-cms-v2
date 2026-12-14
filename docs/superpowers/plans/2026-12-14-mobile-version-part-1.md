# Mobile Version, Part 1 (shell, Login, Dashboard, Penjualan, Stok) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make every signed-in page reachable and usable on a phone, and give Login, Dashboard, Penjualan and Stok Vending their designed phone layout.

**Architecture:** One page, two views. Pages keep their state and services; below 768px the table components render cards and `AppModal` becomes a bottom sheet; below 1024px a hamburger drawer replaces the sidebar. Everything hangs off one composable, `useBreakpoint()`, so only one of the two views is in the DOM.

**Tech Stack:** Vue 3 `<script setup lang="ts">`, Tailwind v4, Vue Router 4, Vite 8, TypeScript 6. Tests: Playwright in the sibling repo `../e2e/cms-v2` (rmd-cms-v2 has no unit test runner, and none may be added).

**Spec:** `docs/superpowers/specs/2026-12-14-mobile-version-design.md`

**Covers** build order steps 1–4. Steps 5–10 (Vending/Planogram/Live Preview, Promo, UI Material, User, Bantuan, Billing) get part 2, written once the shared pieces below exist. After part 1 those pages already work on a phone: drawer, sheets, tighter spacing, tables scrolling inside their card.

## Global Constraints

- Desktop (≥ 1024px) looks and behaves exactly as today.
- Phone = `< 768px` (`max-md:` / base classes), drawer = `< 1024px`.
- Colours and font as on desktop, from the tokens in `src/styles/main.css`. Figma mobile is followed for layout only.
- No backend changes, new routes or new npm packages. No Pinia. No `any`.
- No invented numbers: what has no data is left out or shown as "-".
- Touch targets ≥ 44px; inputs 16px below `md`; `dvh` for heights; bottom bars respect `env(safe-area-inset-bottom)`.
- `data-tour` marks stay on the same wrappers.
- UI copy in Indonesian. AGENTS.md rules apply: 3-tier components, pages only orchestrate, HTTP only in `src/services`.
- `pnpm run build` passes at the end of every task.
- Commits are local, on `feat/mobile-version`, without any Claude attribution. Nothing is pushed unless the user asks.
- `../e2e` has uncommitted changes that aren't ours (`package.json`, `scripts/*`). Only touch the new spec file there, and don't commit in that repo unless the user asks.
- Figma crops: `../.figma-cache/KLQU1XbYUiUaQTNY6XqGhH/mobile/nodes/1097-<id>.png`.

## Review Focus

1. Sales recap endpoints fail or answer 403: the dashboard still opens, without the chart or transaction count, and shows no "Gagal memuat". (Task 5)
2. A detail page opened from a direct link, with no earlier page in the app: ← goes to its list, not out of the app. (Task 1)
3. The phone is rotated or the window crosses 768px while the drawer, a sheet or Pilih mode is open: nothing stays stuck and the selection doesn't download by surprise. (Tasks 1, 6)
4. A machine without capacity or without a name: shown as "N/A" / "-", counted only under Semua. (Task 8)
5. Typing a search while "Muat lebih banyak" is still loading: the late answer never replaces the newer list. (Task 6)

## File Structure

| File (under `src/`) | Responsibility |
|---|---|
| `composables/useBreakpoint.ts` | reactive `isMobile`, `isDesktop` |
| `composables/useNavDrawer.ts` | drawer open state, shared by bar and drawer |
| `composables/useTodayRecap.ts` | 7-day sales and today's transactions per machine, phones only |
| `composables/useStockLevels.ts` | all machines, level tabs, search and "more" for Stok on phones |
| `components/layout/NavDrawer.vue` | drawer around `AppSidebar` |
| `components/layout/MobileTopBar.vue` | ☰ or ←, title, actions, bell |
| `components/layout/HeaderSearchField.vue` | the search field now inlined in `PageHeader` |
| `components/profile/ProfileMenuPanel.vue` | profile menu content, shared by popover and sheet |
| `components/ui/ActionSheet.vue` | list behind a card's ⋮ |
| `components/ui/EntriesMore.vue` | "Muat lebih banyak", or the pager beyond 100 |
| `components/ui/SelectionBar.vue` | bottom bar in Pilih mode |
| `components/ui/FilterStrip.vue` | active filter band with ✕ |
| `components/sales/DateRangeSheet.vue` | Pilih Tanggal |
| `components/sales/SalesMachineCards.vue`, `MachineSalesCards.vue` | card views of the two sales tables |
| `components/stock/StockCards.vue`, `StockLevelTabs.vue` | card view and tabs of Stok |
| `components/dashboard/TodaySalesCard.vue`, `DailySalesBars.vue`, `MachineCard.vue`, `StatusChips.vue` | phone-only dashboard parts |
| `utils/machineActions.ts` | the three links behind a machine's ⋮ |

## Running the tests

Run from `../e2e`. The suite seeds a throwaway client in the staging database and removes it afterwards, as it does today.

```bash
CMS_V2_BASE_URL=http://localhost:5288 npx playwright test -c cms-v2/playwright.config.ts tests/05.mobile.spec.ts
```

All new tests go in `../e2e/cms-v2/tests/05.mobile.spec.ts`, which starts with:

```ts
import { test, expect } from "../fixtures";
test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
```

Tests that need several machines or exact numbers answer the API locally with `context.route` (the seeded client has one machine).

---

### Task 1: Breakpoint, drawer and top bar

**Files:**
- Create: `src/composables/useBreakpoint.ts`, `src/composables/useNavDrawer.ts`, `src/components/layout/NavDrawer.vue`, `src/components/layout/MobileTopBar.vue`, `src/components/layout/HeaderSearchField.vue`, `src/assets/icons/menu.svg`
- Modify: `src/layouts/DashboardLayout.vue`, `src/components/layout/AppSidebar.vue`, `AppHeader.vue`, `PageHeader.vue`, `src/components/tour/TourHelpButton.vue`, `src/pages/LivePreviewPage.vue:582-583`, `src/pages/DashboardPage.vue`, `src/pages/FaqPage.vue`, `src/assets/icons/index.ts`, `index.html`
- Test: `../e2e/cms-v2/tests/05.mobile.spec.ts`

**Interfaces:**
- Produces:
  - `useBreakpoint(): { isMobile: Readonly<Ref<boolean>>; isDesktop: Readonly<Ref<boolean>> }` (`< 768`, `≥ 1024`; one module-level pair of `matchMedia` listeners)
  - `useNavDrawer(): { open: Ref<boolean>; show(): void; hide(): void }` (module-level state)
  - `MobileTopBar` props `{ title: string }`, slot `actions`; renders nothing on desktop
  - `PageHeader` new prop `mobileTitle?: string`, new slots `actions` (icons in the bar), `strip` (band under the bar), `mobile` (replaces the default slot below `md`)
  - `DashboardLayout` new prop `searchable?: boolean`
  - `AppSidebar` new prop `embedded?: boolean` (no brand header, no border, full width)
  - Icon name `'menu'`

- [ ] **Step 1: Save the desktop baseline.** Before changing anything, write a throwaway spec in the scratchpad (not in either repo) that uses the e2e fixtures at 1440×900, opens `/login`, `/`, `/vending-sales`, `/vending-sales/:machine`, `/stok-vending`, `/product`, `/planogram/:machine`, `/flashsale/:machine`, `/billing-history`, opens the profile menu, the notification panel and one modal (Tambah Produk), and calls `toHaveScreenshot` with `maxDiffPixelRatio: 0.01`. Run with `--update-snapshots`. Tasks 2, 3 and 9 compare against it.

- [ ] **Step 2: Write the failing tests**

```ts
test("hamburger membuka menu dan pindah halaman", async ({ clientPage: page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Buka menu" }).click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await expect(menu).toBeVisible();
  await menu.getByRole("button", { name: "Stok" }).click();
  await menu.getByRole("link", { name: "Stok Vending" }).click();
  await expect(page).toHaveURL(/\/stok-vending$/);
  await expect(menu).toHaveCount(0);
});

test("menu tertutup lewat Esc, tap di luar, dan layar melebar", async ({ clientPage: page }) => {
  await page.goto("/");
  const open = page.getByRole("button", { name: "Buka menu" });
  const menu = page.getByRole("dialog", { name: "Menu" });
  await open.click(); await page.keyboard.press("Escape"); await expect(menu).toHaveCount(0);
  await open.click(); await page.mouse.click(380, 400); await expect(menu).toHaveCount(0);
  await open.click(); await page.setViewportSize({ width: 1280, height: 800 }); await expect(menu).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Menu utama" })).toBeVisible();
});

test("halaman detail: kembali ke daftarnya walau dibuka langsung", async ({ clientPage: page, client }) => {
  await page.goto(`/vending-sales/${encodeURIComponent(client.machine.code)}`);
  await expect(page.getByRole("button", { name: "Buka menu" })).toHaveCount(0);
  await page.getByRole("button", { name: "Kembali" }).click();
  await expect(page).toHaveURL(/\/vending-sales$/);
});
```

Check the group label in `src/config/navigation.ts` first; if "Stok Vending" isn't inside a group named "Stok", use the real labels.

- [ ] **Step 3: Run them.** Expected: 3 failed, "Buka menu" not found.

- [ ] **Step 4: `useBreakpoint`, `useNavDrawer`, `menu` icon.** 24px three-line icon in the stroke style of the `line-*` icons. `index.html` viewport becomes `width=device-width, initial-scale=1.0, viewport-fit=cover`.

- [ ] **Step 5: `NavDrawer.vue`.** Native `<dialog aria-label="Menu">`, left side, `w-80 max-w-[85vw] h-dvh`, dimmed backdrop, slides in. Mounted only while open. Header: "S" tile, "Smartven", ✕ (`aria-label="Tutup menu"`). Body: `<AppSidebar embedded />`. Footer for now: "Panduan halaman ini" (hides the drawer, then `tour.replay(String(route.name ?? ''))`); Task 2 adds the user row and Keluar. Closes on ✕, backdrop, Esc, a click on any link inside, `route.path` change, and `isDesktop` turning true. The Figma status chips are left out (spec).

- [ ] **Step 6: `DashboardLayout`.** Render the sidebar with `v-if="!bare && isDesktop"` instead of `hidden lg:flex`: two mounted `AppSidebar`s would overwrite each other's saved open groups in `useSidebarState`. Add `<NavDrawer v-if="!bare && !isDesktop" />`. `TourHelpButton` gets `max-md:hidden`.

- [ ] **Step 7: `MobileTopBar.vue`.** `sticky top-0 z-30 h-14 bg-surface border-b border-line-soft`, 44px buttons, title one line truncated in an `h1`. Shows ← (`aria-label="Kembali"`) when `route.params.machine` exists, otherwise ☰ (`aria-label="Buka menu"`). ←: `router.back()` if `window.history.state?.back` starts with the parent path (keeps the list's filters), else `router.push(parent)`, where parent is `'/' + route.path.split('/')[1]`. Ends with `<NotificationMenu trigger="round" data-tour="notifications" />`.

- [ ] **Step 8: Headers.** In `AppHeader` and `PageHeader`, `v-if="isDesktop"` keeps today's markup; otherwise render `MobileTopBar` and, as a sibling (a sticky bar inside a short header wouldn't stick), the strip, the search field and the filters with `px-4 pt-4`. Never mount both: `NotificationMenu` fetches on mount. Between 768 and 1023 the default slot is used; the `mobile` slot only applies when `isMobile`. `AppHeader` shows its search below `lg` only with `searchable`, which `DashboardLayout` passes on; set it on Dashboard and Faq, the only pages that bind it. Subtitles show under the bar in `text-sm text-ink-muted`.

- [ ] **Step 9: Live Preview** hides the header, so put `<MobileTopBar title="Live Preview" />` above its content when not fullscreen, and change `h-screen` to `h-dvh` with the bar's height taken off below `lg`.

- [ ] **Step 10: Run the tests** (3 passed) and `pnpm run build`.

- [ ] **Step 11: Commit** `feat(mobile): navigation drawer and compact top bar`

---

### Task 2: Bottom sheets

**Files:**
- Create: `src/components/ui/ActionSheet.vue`, `src/components/profile/ProfileMenuPanel.vue`
- Modify: `src/components/ui/AppModal.vue`, `src/components/ui/ConfirmDialog.vue`, `src/components/profile/ProfileMenu.vue`, `src/components/announcement/NotificationMenu.vue`, `src/components/layout/NavDrawer.vue`, `src/components/sales/DownloadConfirmModal.vue`, `src/components/almost-expired/EditAlmostExpiredModal.vue`, `src/components/planogram/PlanogramDetailModal.vue`, `src/components/dashboard/MachineFilterPopover.vue`, and the sticky footers in `FlashsaleCampaignModal.vue:243`, `FlashsaleItemModal.vue:373`, `ProductFormModal.vue:240`
- Test: `../e2e/cms-v2/tests/05.mobile.spec.ts`

**Interfaces:**
- Consumes: `useBreakpoint`, `useNavDrawer`.
- Produces:
  - `AppModal` new prop `tall?: boolean` (full height below `md`)
  - `ActionSheet` props `{ open: boolean; title: string; subtitle?: string; actions: SheetAction[] }`, emits `close`, `select: [key: string]`; a `to` action is a link and also closes
  - in `src/types/ui.ts`: `interface SheetAction { key: string; label: string; icon: IconName; to?: string; danger?: boolean }`
  - `ProfileMenu` new prop `variant?: 'popover' | 'drawer'` (default `popover`)

- [ ] **Step 1: Write the failing tests**

```ts
async function expectBottomSheet(page: Page, dialog: Locator) {
  await expect(dialog).toBeVisible();
  await expect.poll(async () => {
    const box = await dialog.boundingBox();
    return box && { x: box.x, right: box.x + box.width, bottom: Math.round(box.y + box.height) };
  }).toEqual({ x: 0, right: 390, bottom: 844 });
}

test("notifikasi dan profil terbuka sebagai lembar bawah", async ({ clientPage: page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /^Notifikasi/ }).click();
  await expectBottomSheet(page, page.getByRole("dialog", { name: "Notifikasi" }));
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Buka menu" }).click();
  await page.getByRole("button", { name: "Menu profil pengguna" }).click();
  await expectBottomSheet(page, page.getByRole("dialog", { name: "Akun" }));
  await expect(page.getByRole("menuitem", { name: "Ganti Password" })).toBeVisible();
});

test("modal biasa menjadi lembar bawah dan bisa ditutup", async ({ clientPage: page }) => {
  await page.goto("/product/categories");
  await page.getByRole("button", { name: /Tambah/ }).first().click();
  const sheet = page.locator("dialog[open]");
  await expectBottomSheet(page, sheet);
  await sheet.getByRole("button", { name: "Tutup" }).click();
  await expect(sheet).toHaveCount(0);
});
```

- [ ] **Step 2: Run them.** Expected: 2 failed.

- [ ] **Step 3: `AppModal`.** Below `md`: `w-full` whatever `width` says, pinned to the bottom, `rounded-t-3xl rounded-b-none`, `max-h-[90dvh]` (`h-[90dvh]` when `tall`), 40×4 grab bar marked `aria-hidden`, title `text-lg`, body `px-4`, bottom padding `max(1.25rem, env(safe-area-inset-bottom))`, slide-up transition off under `prefers-reduced-motion`. Focus goes to `[data-autofocus]` or the close button, not the first input, so the keyboard doesn't cover the sheet. The three sticky footers change `-mx-6 px-6` to `-mx-4 px-4 md:-mx-6 md:px-6`. Desktop classes stay.

- [ ] **Step 4: `ConfirmDialog` and other modal button rows** built with `flex justify-end gap-3`: in `ConfirmDialog` the two buttons share the width below `md`.

- [ ] **Step 5: The three modals with their own shell.** `DownloadConfirmModal` and `EditAlmostExpiredModal`: below `md` the same sheet look through `max-md:` classes on their own markup. `PlanogramDetailModal`: also `max-h-[90dvh] overflow-y-auto`, which it lacks today and needs to be reachable on a short screen. Desktop classes untouched.

- [ ] **Step 6: Popovers as sheets.** In `NotificationMenu`, `ProfileMenu` and `MachineFilterPopover` the content sits in one `<component :is="isMobile ? AppModal : 'div'">`, so it isn't written twice. Titles: "Notifikasi", "Akun", "Filter Mesin". The outside-click handler must not close them while the sheet is used.

- [ ] **Step 7: Profile.** Move the popover's content into `ProfileMenuPanel.vue` (emits `change-password`, `replay-tours`, `logout`, `close`). `variant="drawer"` renders a row with avatar, name and package (the session has no role name), which opens the "Akun" sheet, plus a red "Keluar" row that opens the existing logout confirmation. Put it in the `NavDrawer` footer. The drawer stays open under the sheet, since closing it would unmount the sheet.

- [ ] **Step 8: `ActionSheet.vue`** on `AppModal`: rows ≥ 48px, icon + label, divider lines, danger in `text-danger-strong`.

- [ ] **Step 9: Run** the mobile spec (5 passed), `pnpm run build`, and the desktop baseline (no diff).

- [ ] **Step 10: Commit** `feat(mobile): modals and menus as bottom sheets`

---

### Task 3: Spacing, and no page scrolls sideways

**Files:**
- Modify: `src/layouts/DashboardLayout.vue`, `src/styles/main.css`, and every card/section with `px-8` or `p-8` found by `grep -rnE 'p-8|px-8' src --include=*.vue` except `ComponentGallery.vue`, table cells, and the fullscreen editor
- Test: `../e2e/cms-v2/tests/05.mobile.spec.ts`

**Interfaces:**
- Consumes: the headers of Task 1.
- Produces: the guarantee that later tasks only fill cards; page padding is `px-4 pb-8` below `md`.

- [ ] **Step 1: Write the failing test**

```ts
for (const route of V2_ROUTES.filter((r) => r.audience === "client")) {
  test(`${route.name}: terbuka di HP tanpa geser samping`, async ({ clientPage: page, client, pageErrors }) => {
    await page.goto(routePath(route, client.machine.code));
    await expect(page.locator("main")).toBeVisible();
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await expect(page.getByRole("button", { name: /^(Buka menu|Kembali)$/ })).toBeVisible();
    expect(pageErrors).toEqual([]);
  });
}
```

Import `routePath`, `V2_ROUTES` from `../helpers/routes`. `editor-visual` opens fullscreen without the bar: skip the bar check for `noHelpButton` routes that turn out to have none, and say which in a comment.

- [ ] **Step 2: Run it** and keep the list of failing pages; that is the work list.

- [ ] **Step 3: Global spacing.** `<main>`: `gap-4 px-4 pb-8 md:gap-8 md:px-8 md:pb-12`. Cards: `px-8` → `px-4 md:px-8`, `p-8` → `p-4 md:p-8`, `rounded-[32px]`/`rounded-[40px]` → `rounded-2xl md:…`. Tables keep their `min-w` and scroll inside their own `overflow-x-auto`.

- [ ] **Step 4: 16px inputs.** In `main.css`, outside any layer so it beats `text-sm`:

```css
/* iOS zooms into inputs smaller than 16px. */
@media (width < 48rem) {
  input, select, textarea { font-size: 1rem; }
}
```

- [ ] **Step 5: Fix the remaining pages** from the work list (fixed widths, `min-w-56` fields, filter rows that don't wrap), only with classes below `md`.

- [ ] **Step 6: Run** the mobile spec (all pass), `pnpm run build`, the desktop baseline (no diff).

- [ ] **Step 7: Commit** `feat(mobile): phone spacing on every page`

---

### Task 4: Login and Lupa Password

**Figma:** 56676, 56838, 56990, 57190

**Files:**
- Modify: `src/components/auth/AuthLayout.vue`, `src/components/auth/AuthField.vue`, `src/components/ui/SmartvenLogo.vue`, `src/pages/ForgotPasswordPage.vue`
- Test: `../e2e/cms-v2/tests/05.mobile.spec.ts`

**Interfaces:**
- Consumes: `useBreakpoint`.
- Produces: `SmartvenLogo` prop `tone?: 'white' | 'primary'` (default `white`); `AuthLayout` prop `backTo?: string`.

- [ ] **Step 1: Write the failing test** (signed out, plain `page` fixture)

```ts
test("login: password bisa ditampilkan, lupa password punya tombol kembali", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("img", { name: "Smartven" })).toBeVisible();
  const password = page.getByLabel("Password*");
  await password.fill("rahasia1");
  await page.getByRole("button", { name: "Tampilkan password" }).click();
  await expect(password).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Sembunyikan password" }).click();
  await expect(password).toHaveAttribute("type", "password");
  await page.getByRole("link", { name: "Lupa Password?" }).click();
  await page.getByRole("link", { name: "Kembali", exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
});
```

- [ ] **Step 2: Run it.** Expected: FAIL, logo not visible.

- [ ] **Step 3: `AuthLayout` below `md`:** logo block (the Login title is replaced by "Selamat Datang di", the wordmark in primary, "Sistem Manajemen Mesin Vending"; the reset page keeps its own title under the wordmark), then the form in a white `rounded-2xl` card, then the © footer. Keep one `h1`. `backTo` shows ← at the top left as a link named "Kembali". "Syarat & Ketentuan" is left out (no such page).

- [ ] **Step 4: Primary wordmark.** The letters are shaped by their masks, so for `tone="primary"` replace each inner `<img>` with a `bg-primary` block of the same size. If the shapes come out wrong, show the white wordmark on a `bg-primary` rounded plate instead.

- [ ] **Step 5: Password eye** in `AuthField` for `type="password"`, only when `isMobile` (desktop stays as it is), icons `eye` / `eye-off`.

- [ ] **Step 6: Run** the mobile spec, `tests/01.auth.spec.ts` (still passes), and `pnpm run build`. Compare a 390×844 screenshot with 56676.

- [ ] **Step 7: Commit** `feat(mobile): login and reset password`

---

### Task 5: Dashboard

**Figma:** 56298, 56509. **Load the `dataviz` skill before writing `DailySalesBars.vue`.**

**Files:**
- Create: `src/composables/useTodayRecap.ts`, `src/utils/machineActions.ts`, `src/components/dashboard/TodaySalesCard.vue`, `DailySalesBars.vue`, `MachineCard.vue`, `StatusChips.vue`
- Modify: `src/types/salesRecap.ts`, `src/services/salesRecap.ts`, `src/utils/salesRecap.ts`, `src/pages/DashboardPage.vue`, `src/components/dashboard/MachineTable.vue`, `RevenueCard.vue`, `VendingStatusCard.vue`, `AttentionCard.vue`, `src/components/ui/VendingTableRow.vue`
- Test: `../e2e/cms-v2/tests/05.mobile.spec.ts`

**Interfaces:**
- Consumes: `useBreakpoint`, `ActionSheet`, `SheetAction`.
- Produces:
  - `interface MachineRecapRow { machine_id: number; code: string; name: string; transactions: number; qty: number; products: number; gross: number }`
  - `fetchMachineRecap(query: ProductRecapQuery): Promise<MachineRecapRow[]>` → `GET /sales/recap/machine`
  - `wibDate(offsetDays?: number): string` (YYYY-MM-DD in Asia/Jakarta; `-6` = six days ago)
  - `useTodayRecap(enabled: Ref<boolean>): { days: ShallowRef<SalesRecapRow[] | null>; transactions: ShallowRef<Map<string, number> | null> }`; loads once when first enabled, the two requests independently, a failure leaves that one `null`
  - `machineActions(machineCode: string): SheetAction[]` (Lihat Penjualan, Diskon Kedaluarsa, Kelola Flashsale with today's links)

- [ ] **Step 1: Write the failing tests.** Helper `mockDashboard(context, { recapStatus })` answers: `/status-vending` with six machines (`VM-1`…`VM-6`; `VM-1` offline, stock 12, `today_sales` 25000; the others online), `/sales/recap?` with seven days ending today whose last `gross` is 2590000 and one day 0, `/sales/recap/machine` with `VM-1` → 3 transactions and the rest 0. With `recapStatus: 403` both recap calls answer 403.

```ts
test("dashboard: grafik 7 hari dan transaksi per mesin", async ({ clientPage: page, context }) => {
  await mockDashboard(context, { recapStatus: 200 });
  await page.goto("/");
  const chart = page.getByRole("group", { name: "Penjualan 7 hari terakhir" });
  await expect(chart.getByRole("button")).toHaveCount(7);
  await chart.getByRole("button").last().click();
  await expect(page.getByText(/Rp\s?2\.590\.000/)).toBeVisible();
  const card = page.getByRole("article", { name: "VM-1" });
  await expect(card.getByText("Transaksi").locator("..")).toContainText("3");
  await expect(page.getByRole("article")).toHaveCount(4);
  await page.getByRole("button", { name: "Lihat Semua" }).click();
  await expect(page.getByRole("article")).toHaveCount(6);
  await card.getByRole("button", { name: /^Aksi untuk/ }).click();
  await expect(page.getByRole("link", { name: "Kelola Flashsale" })).toHaveAttribute("href", "/flashsale/VM-1");
});

test("dashboard tetap jalan kalau rekap gagal", async ({ clientPage: page, context }) => {
  await mockDashboard(context, { recapStatus: 403 });
  await page.goto("/");
  await expect(page.getByRole("article", { name: "VM-1" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Penjualan 7 hari terakhir" })).toHaveCount(0);
  await expect(page.getByText("Transaksi", { exact: true })).toHaveCount(0);
  await expect(page.getByText(/Gagal memuat/)).toHaveCount(0);
});
```

- [ ] **Step 2: Run them.** Expected: 2 failed.

- [ ] **Step 3: Data.** Types, `fetchMachineRecap`, `wibDate`, `useTodayRecap`. Today = `wibDate()`, chart range = `wibDate(-6)`…`wibDate()`, `groupBy: 'day'`. The map is keyed by machine code; rows with code `"-"` are skipped.

- [ ] **Step 4: `DailySalesBars.vue`.** Props `{ days: SalesRecapRow[] }`. `role="group"` with the label above; one button per day with `aria-label` "Sen, 14 Des 2026: Rp 2.590.000" (`formatRecapPeriod` + `formatRupiah`). Height relative to the largest day, zero days a 2px stub, all zero = seven stubs. Last bar `bg-primary`, others `bg-primary-soft`. Tapping shows the date and amount under the bars; tapping again hides it. Each button covers the full bar height, so narrow bars can still be tapped.

- [ ] **Step 5: `TodaySalesCard.vue`.** Props `{ total: number | null; growth?: number; loading?: boolean; error?: string | null; days: SalesRecapRow[] | null }`: "Penjualan Hari Ini", `formatRupiahCompact(total)`, a "+8% vs kemarin" pill (red with mirrored arrow when negative, hidden without growth), then the bars when `days` is there. Values from `recap.data.total.dailySales` and `growth?.dailySales.percentage`.

- [ ] **Step 6: Page below `md`,** top to bottom: `StatusChips` (Online n, Offline n filter the list; Perlu perhatian n scrolls to that section), `RevenueCard`, `VendingStatusCard` and `TodaySalesCard` side by side, `AttentionCard` as two separate tinted cards with ›, then the machines. The existing cards drop their fixed 230px height and get `p-4` below `md`. Choosing a chip or an attention item also scrolls to the machine list.

- [ ] **Step 7: Machine cards.** `MachineTable` renders `MachineCard`s when `isMobile` (an `<article>` labelled with the machine name): name, "ID: #code", status badge, tiles Kapasitas (bar + %), Penjualan, Transaksi (tile left out when `transactions` is null, two tiles then share the width), "Lihat Detail" → `/vending-sales/:code`, ⋮ → `ActionSheet`. Four cards first, "Lihat Semua" shows 20 and "Muat lebih banyak" adds 20 at a time. Filter button, active filter chips and Download stay. `VendingTableRow` takes its links from `machineActions` too.

- [ ] **Step 8: Run** the mobile spec, `pnpm run build`, the desktop baseline. Compare with 56298 and 56509.

- [ ] **Step 9: Commit** `feat(mobile): dashboard with daily chart and machine cards`

---

### Task 6: Penjualan list

**Figma:** 60219, 60644, 61479. Serves Vending Sales, Digital, Membership and OTP, and as a picker Planogram, Flashsale, the logs and Refill.

**Files:**
- Create: `src/components/ui/EntriesMore.vue`, `SelectionBar.vue`, `FilterStrip.vue`, `src/components/sales/DateRangeSheet.vue`, `SalesMachineCards.vue`
- Modify: `src/components/sales/SalesMachineTable.vue`, `src/pages/SalesMachinesPage.vue`, `src/utils/format.ts`
- Test: `../e2e/cms-v2/tests/05.mobile.spec.ts`

**Interfaces:**
- Consumes: `PageHeader` slots, `HeaderSearchField`, `AppModal`.
- Produces:
  - `EntriesMore`: `v-model:page`, `v-model:page-size`, props `{ count: number; total: number; totalPages: number; loading?: boolean }`
  - `SelectionBar`: props `{ count: number; noun?: string; actionLabel: string; busy?: boolean }` (noun default "mesin"), emits `action`
  - `FilterStrip`: props `{ text: string }`, emits `clear`
  - `DateRangeSheet`: props `{ open: boolean; startDate: string; endDate: string }`, emits `close`, `apply: [startDate: string, endDate: string]`
  - `dateFilterLabel(start: string, end: string): string | null`: both → "Filter: 1–30 Apr 2026" (via `formatDateRange`), start only → "Filter: mulai 1 Apr 2026", end only → "Filter: sampai 30 Apr 2026", none → null
  - `SalesMachineTable` new prop `selecting?: boolean` (phones only: rows show checkboxes)

- [ ] **Step 1: Write the failing tests.** Helper `mockMachines(context, total)` answers `/vending-machines` from a list `E2E-M-001`… using `page`, `itemPerPage`, `search`.

```ts
test("penjualan: muat lebih banyak, lalu pager setelah 100", async ({ clientPage: page, context }) => {
  await mockMachines(context, 130);
  await page.goto("/vending-sales");
  const rows = page.getByRole("list", { name: "Daftar mesin" }).getByRole("listitem");
  const more = page.getByRole("button", { name: "Muat lebih banyak" });
  for (const n of [10, 25, 50]) { await expect(rows).toHaveCount(n); await more.click(); }
  await expect(rows).toHaveCount(100);
  await expect(page).toHaveURL(/itemPerPage=100/);
  await expect(more).toHaveCount(0);
  await page.getByRole("button", { name: "Halaman berikutnya" }).click();
  await expect(rows).toHaveCount(30);
});

test("penjualan: pencarian mengalahkan jawaban yang terlambat", async ({ clientPage: page, context }) => {
  await mockMachines(context, 130, { delayWhen: (u) => u.searchParams.get("itemPerPage") === "25" && !u.searchParams.get("search"), delayMs: 2000 });
  await page.goto("/vending-sales");
  await page.getByRole("button", { name: "Muat lebih banyak" }).click();
  await page.getByRole("searchbox").fill("E2E-M-007");
  const rows = page.getByRole("list", { name: "Daftar mesin" }).getByRole("listitem");
  await expect(rows).toHaveCount(1);
  await page.waitForTimeout(2500);
  await expect(rows).toHaveCount(1);
});

test("penjualan: mode Pilih", async ({ clientPage: page, context }) => {
  await mockMachines(context, 12);
  await page.goto("/vending-sales");
  await page.getByRole("button", { name: "Pilih", exact: true }).click();
  await page.getByRole("checkbox", { name: "Pilih E2E-M-001" }).click();
  await page.getByRole("checkbox", { name: "Pilih E2E-M-002" }).click();
  await expect(page.getByText("2 mesin dipilih")).toBeVisible();
  await page.getByRole("button", { name: "Unduh (2)" }).click();
  await expect(page.getByRole("dialog", { name: /Mengunduh/ })).toBeVisible();
  await page.getByRole("button", { name: "Batalkan" }).click();
  await page.getByRole("button", { name: "Batal", exact: true }).click();
  await expect(page.getByText(/mesin dipilih/)).toHaveCount(0);
});

test("penjualan: pilihan dilepas saat layar melebar", async ({ clientPage: page, context }) => {
  await mockMachines(context, 12);
  await page.goto("/vending-sales");
  await page.getByRole("button", { name: "Pilih", exact: true }).click();
  await page.getByRole("checkbox", { name: "Pilih E2E-M-001" }).click();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.getByText("1 mesin dipilih")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Download", exact: true }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Download (1)" })).toHaveCount(0);
});

test("penjualan: rentang tanggal", async ({ clientPage: page, context }) => {
  await mockMachines(context, 3);
  await page.goto("/vending-sales");
  await page.getByRole("button", { name: "Filter tanggal" }).click();
  const sheet = page.getByRole("dialog", { name: "Pilih Tanggal" });
  await sheet.getByLabel("Tanggal Mulai").fill("2026-04-30");
  await sheet.getByLabel("Tanggal Akhir").fill("2026-04-01");
  await expect(sheet.getByRole("button", { name: "Terapkan Filter" })).toBeDisabled();
  await sheet.getByLabel("Tanggal Mulai").fill("2026-04-01");
  await sheet.getByLabel("Tanggal Akhir").fill("2026-04-30");
  await sheet.getByRole("button", { name: "Terapkan Filter" }).click();
  await expect(page).toHaveURL(/startDate=2026-04-01&endDate=2026-04-30/);
  await page.getByRole("button", { name: "Hapus filter" }).click();
  await expect(page).not.toHaveURL(/startDate/);
});
```

- [ ] **Step 2: Run them.** Expected: 5 failed.

- [ ] **Step 3: `EntriesMore`.** On page 1 with `count < total` and a page size under 100: "Muat lebih banyak", which sets the next size of 10 → 25 → 50 → 100 ("Memuat…" and disabled while loading). Otherwise the existing `EntriesPagination` when `totalPages > 1`. A page size not in the list (from the URL) goes to the next larger step.

- [ ] **Step 4: `SalesMachineCards`,** used by `SalesMachineTable` when `isMobile` in place of entries select, table and footer. `<ul aria-label="Daftar mesin">`; row: icon tile, code (bold), name (one line, "-" if null), download button when `downloadable`, ›; the row links to `detailPath`. With `selecting`: checkbox instead of icon and tapping the row toggles it. While loading with rows present, keep them at 60% opacity; skeleton rows only when there are none. Error with "Coba lagi" and empty text as in the table.

- [ ] **Step 5: The sheet, strip and bar.** `DateRangeSheet` edits a local copy, so closing it changes nothing; Reset applies two empty dates; end before start shows "Tanggal akhir tidak boleh sebelum tanggal awal." and disables Terapkan. `SelectionBar` is fixed at the bottom with safe-area padding, and the page gets bottom padding while it shows; the button is disabled at 0.

- [ ] **Step 6: `SalesMachinesPage` below `md`:** bar actions "Pilih"/"Batal" and the filter icon (`aria-label="Filter tanggal"`), strip from `dateFilterLabel`, `HeaderSearchField` with "Cari kode atau lokasi mesin..." bound to `search` (no dropdown: the list itself filters). `data-tour` marks `sales-machine-search`, `sales-period`, `sales-download` go on the search field, filter icon and Pilih button. Batal clears the selection, and so does leaving phone width while selecting.

- [ ] **Step 7: Pickers.** Open `/planogram`, `/flashsale`, `/log-transaksi`, `/log-error` at 390px: cards, no download button, no Pilih. Their `MachineSearchField` stays and is full width.

- [ ] **Step 8: Run** the mobile spec, `pnpm run build`, the desktop baseline. Compare with 60219.

- [ ] **Step 9: Commit** `feat(mobile): sales machine list as cards`

---

### Task 7: Penjualan detail

**Figma:** 61085, 61263, 61958

**Files:**
- Create: `src/components/sales/MachineSalesCards.vue`, `src/components/sales/SalesSortSheet.vue`
- Modify: `src/components/sales/MachineSalesTable.vue`, `src/components/sales/SalesItemFilter.vue`, `src/pages/MachineSalesPage.vue`
- Test: `../e2e/cms-v2/tests/05.mobile.spec.ts`

**Interfaces:**
- Consumes: `DateRangeSheet`, `dateFilterLabel`, `EntriesMore`, `PageHeader` `mobileTitle`/`strip`/`mobile`/`actions`.
- Produces: `SalesSortSheet` props `{ open: boolean; sortBy: SaleSortKey; sortDir: 'asc' | 'desc' }`, emits `close`, `apply: [sortBy: SaleSortKey, sortDir: 'asc' | 'desc']`.

- [ ] **Step 1: Write the failing test.** Mock `/sales/<code>` with two sales: one full (`product` "Astor", `transaction_id` "TRX-1", `gross_amount` 18000, `price` 20000, `sku` "SKU-1", `slot` 4, `payment_type` "qris", `transaction_time` "12-05-2026 12:50:00"), one with every nullable field null. Match the envelope `fetchMachineSales` reads.

```ts
test("detail penjualan: kartu bisa dibuka dan diurutkan", async ({ clientPage: page, context, client }) => {
  const requests = await mockSales(context, client.machine.code); // collects the request URLs
  await page.goto(`/vending-sales/${encodeURIComponent(client.machine.code)}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(client.machine.code);
  const first = page.getByRole("button", { name: /Astor/ });
  await expect(first).toContainText(/Rp\s?18\.000/);
  await expect(page.getByText("SKU-1")).toHaveCount(0);
  await first.click();
  await expect(page.getByText("SKU-1")).toBeVisible();
  await expect(page.getByText(/Rp\s?20\.000/)).toBeVisible();
  await page.getByRole("button", { name: "Urutkan" }).click();
  await page.getByRole("radio", { name: "Waktu terlama" }).check();
  await page.getByRole("button", { name: "Terapkan" }).click();
  await expect.poll(() => requests.at(-1)).toMatch(/sortDir=asc/);
});
```

- [ ] **Step 2: Run it.** Expected: FAIL.

- [ ] **Step 3: `MachineSalesCards`,** used by `MachineSalesTable` when `isMobile`. Collapsed, the whole card is a button with `aria-expanded`: product, "ID: …", "12-05-2026, 12:50 WIB", right: NETT amount, payment badge (neutral style, text as sent), chevron. Expanded: SKU, Slot, Harga SKU, and Nomor OTP when `showOtp`. Missing values "-". Long ids break instead of widening the card. `EntriesMore` below. Move `money` and `formatTime` to a small `utils/sales.ts` used by both views.

- [ ] **Step 4: Page below `md`:** `mobileTitle` = machine code, strip = machine name when known; bar actions sort (`aria-label="Urutkan"`) and download (`aria-label="Download"`, `data-tour="page-download"`). Under the bar: `SalesItemFilter` full width, then a "Pilih Tanggal" button that shows the chosen range and opens `DateRangeSheet`, and "Hapus Semua" (red) when a filter is active, calling `resetFilters`. The product chips stay inside `ProductSearchField` as on desktop.

- [ ] **Step 5: `SalesSortSheet`:** radios "Waktu terbaru" (transaction_time desc), "Waktu terlama" (asc), "Metode bayar A–Z" (payment_type asc), "Metode bayar Z–A" (desc), button "Terapkan".

- [ ] **Step 6: Run** the mobile spec, `pnpm run build`, the desktop baseline. Compare with 61085.

- [ ] **Step 7: Commit** `feat(mobile): sales detail as expandable cards`

---

### Task 8: Stok Vending

**Figma:** 62180, 62427, 62779

**Files:**
- Create: `src/composables/useStockLevels.ts`, `src/components/stock/StockCards.vue`, `StockLevelTabs.vue`
- Modify: `src/utils/stock.ts`, `src/services/stock.ts`, `src/components/stock/StockTable.vue`, `src/pages/StockVendingPage.vue`
- Test: `../e2e/cms-v2/tests/05.mobile.spec.ts`

**Interfaces:**
- Consumes: `SelectionBar`, `ActionSheet`, `HeaderSearchField`, `stockBand`.
- Produces:
  - `type StockTab = 'all' | 'low' | 'mid' | 'high'`
  - `stockPercent(isi: number | string | null): number | null` (`Math.round(ratio * 100)`, so 0.29 is 29, not 28.999); `StockTable`'s `level()` uses it too
  - `STOCK_TABS: { id: StockTab; label: string }[]` = Semua, Menipis, Sedang, Aman
  - `fetchAllStockMachines(sortDir: 'asc' | 'desc'): Promise<StockMachine[]>`: pages of 1000 until `pagination.totalItem` is reached
  - `useStockLevels(options: { search: Ref<string>; sortDir: Ref<'asc' | 'desc'>; enabled: Ref<boolean> }): { tab: Ref<StockTab>; counts: ComputedRef<Record<StockTab, number>>; rows: ComputedRef<StockMachine[]>; hasMore: ComputedRef<boolean>; more(): void; loading: Ref<boolean>; error: Ref<string | null>; load(): Promise<void> }`

- [ ] **Step 1: Write the failing test.** Mock `/vending-stock` with `isi` values `"0.00"`, `"0.39"`, `"0.40"`, `"0.69"`, `"0.70"`, `"1.00"`, and `null` with a null name; codes `S-000`, `S-039`, `S-040`, `S-069`, `S-070`, `S-100`, `S-NULL`.

```ts
test("stok: tab memakai batas warna desktop", async ({ clientPage: page, context }) => {
  await mockStock(context);
  await page.goto("/stok-vending");
  const tab = (name: RegExp) => page.getByRole("tab", { name });
  await expect(tab(/^Semua \(7\)$/)).toHaveAttribute("aria-selected", "true");
  const rows = page.getByRole("list", { name: "Stok mesin" }).getByRole("listitem");
  for (const [name, codes] of [
    [/^Menipis \(2\)$/, ["S-000", "S-039"]],
    [/^Sedang \(2\)$/, ["S-040", "S-069"]],
    [/^Aman \(2\)$/, ["S-070", "S-100"]],
  ] as const) {
    await tab(name).click();
    await expect(rows).toHaveCount(2);
    for (const [i, code] of codes.entries()) await expect(rows.nth(i)).toContainText(code);
  }
  await tab(/^Semua/).click();
  await expect(rows.filter({ hasText: "S-NULL" })).toContainText("N/A");
  await page.getByRole("searchbox").fill("S-0");
  await expect(tab(/^Semua \(5\)$/)).toBeVisible();
  await expect(tab(/^Aman \(1\)$/)).toBeVisible();
});

test("stok: urutan dan unduh beberapa mesin", async ({ clientPage: page, context }) => {
  await mockStock(context);
  await page.goto("/stok-vending");
  const rows = page.getByRole("list", { name: "Stok mesin" }).getByRole("listitem");
  await expect(rows.first()).toContainText("S-000");
  await expect(rows.last()).toContainText("S-NULL"); // unknown level last, in both orders
  await page.getByRole("button", { name: "Urutkan: terendah dulu" }).click();
  await expect(rows.first()).toContainText("S-100");
  await page.getByRole("button", { name: "Pilih", exact: true }).click();
  await page.getByRole("checkbox", { name: "Pilih S-100" }).click();
  await page.getByRole("button", { name: "Unduh (1)" }).click();
  await expect(page.getByRole("dialog", { name: "Laporan Keluaran" })).toBeVisible();
});
```

- [ ] **Step 2: Run them.** Expected: 2 failed.

- [ ] **Step 3: Utils and service.** Bands come from `stockBand`; a null percent belongs to no band.

- [ ] **Step 4: `useStockLevels`.** Loads once when first enabled; sorting happens locally (null last in both directions, ties by code), so flipping it doesn't refetch. Search matches code or name, case-insensitive. Counts follow the search, not the tab. Shows 25 rows, `more()` adds 25; a new tab, search or order goes back to 25. A late answer from an older `load()` is dropped. `?search=` and `?sortDir=` stay in the URL as on desktop; the tab doesn't.

- [ ] **Step 5: `StockVendingPage`.** The paged list loads only when not `isMobile` (`beforeLoad`), and crossing 768px loads whichever view hasn't loaded yet. Phone: bar actions "Pilih"/"Batal" and the order button (label names the current order: "Urutkan: terendah dulu" / "Urutkan: tertinggi dulu"); tabs; cards; `SelectionBar` → the existing `StockReportModal`. `data-tour="stock-download"` goes on Pilih.

- [ ] **Step 6: `StockLevelTabs`** (`role="tablist"`, scrolls sideways inside itself): label with count; unselected tabs tinted `danger`/`warning`/`success`-soft, the selected one `bg-primary text-white`. **`StockCards`:** code, percent badge in the band's colour, name, 6px bar, status word ("Menipis", "Sedang", "Aman", or "N/A" without bar), at 0% the `assets/stock/empty.svg` icon, ⋮ → `ActionSheet` with "Unduh Laporan". "Lihat Stok" is left out (its page was retired).

- [ ] **Step 7: Measure.** Time `GET /vending-stock?page=1&itemPerPage=1000` on staging with the `ADMIN_USER_*` account, read-only, and write down machine count and seconds. Above 3 seconds: tell the user and propose the backend `level` filter; don't change the backend.

- [ ] **Step 8: Run** the mobile spec, `pnpm run build`, the desktop baseline. Compare with 62180 and 62779.

- [ ] **Step 9: Commit** `feat(mobile): stock levels with tabs and cards`

---

### Task 9: Check the whole of part 1

**Files:** fixes only, in files already listed.

- [ ] **Step 1:** Run the full v2 suite against the local frontend: `CMS_V2_BASE_URL=http://localhost:5288 npm run test:v2`. Expected: the existing specs pass as before this branch (run failing ones on `main` too before blaming the branch), and the mobile spec passes.
- [ ] **Step 2:** Run the desktop baseline from Task 1. Expected: no diff.
- [ ] **Step 3:** At 390×844 replay the page tour on `/`, `/vending-sales` and `/stok-vending` from the drawer. Expected: every shown step points at something visible.
- [ ] **Step 4:** At 820×1180 (tablet) open the same pages. Expected: hamburger, desktop tables and centred modals.
- [ ] **Step 5:** Rotate a phone (844×390) with a sheet open. Expected: the sheet scrolls and ✕ is reachable.
- [ ] **Step 6:** Show the user 390×844 screenshots of Login, Dashboard, drawer, Penjualan (list, detail) and Stok, with the measured stock load time. Then write part 2.
