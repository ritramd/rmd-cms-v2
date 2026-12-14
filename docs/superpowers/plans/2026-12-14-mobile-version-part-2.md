# Mobile Version, Part 2 (Vending, Planogram, Live Preview, Promo) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give Daftar Vending, Planogram, Live Preview, Flashsale and Almost Expired their designed phone layout.

**Architecture:** As in part 1: pages keep their state and services, and below 768px (`useBreakpoint().isMobile`) the list components render cards instead of tables. This part adds three shared pieces: a floating add button, filter tabs, and a pinned form footer for sheets.

**Tech Stack:** Vue 3 `<script setup lang="ts">`, Tailwind v4, Vue Router 4, TypeScript 6. Tests: Playwright in `../e2e/cms-v2/tests/05.mobile.spec.ts`.

**Spec:** `docs/superpowers/specs/2026-12-14-mobile-version-design.md`, rows 6–9 and "Shared pieces"

**Covers** build order steps 5 and 6. Steps 7–10 (UI Material, Manage User, Bantuan, Billing) are part 3.

## Global Constraints

Those of part 1 apply (`2026-12-14-mobile-version-part-1.md`): desktop ≥ 1024px unchanged; desktop colours and font; no backend, route, package or Pinia changes; no invented numbers; controls ≥ 44px; `data-tour` marks stay usable; Indonesian copy; `npm run build` passes per task; local commits without any Claude attribution; nothing pushed; `../e2e` changes stay uncommitted.

- The phone spec's `smallControls()` check runs on every page this part touches.
- Figma crops: `../.figma-cache/KLQU1XbYUiUaQTNY6XqGhH/mobile/nodes/1097-<id>.png`.

## Review Focus

1. A planogram that can't be edited (VMSFUJ machines for other users): no add button, and ⋮ offers only "Lihat Detail". (Task 3)
2. Unsaved Live Preview changes: switching between Pratinjau and Pengaturan, or turning the phone, keeps the draft and doesn't ask to discard it. (Task 4)
3. Products with capacity 0, stock above capacity, or no photo in the planogram: they show, and count under the right tab. (Task 3)
4. Pilih mode left by rotating, searching or changing page: nothing is deleted or discounted that the user no longer sees picked. (Tasks 5, 6)
5. A status switch that fails: the switch goes back and the error shows. (Tasks 5, 6)

## File Structure

| File (under `src/`) | Responsibility |
|---|---|
| `components/ui/FloatingAddButton.vue` | round + with a label, bottom right, phones only |
| `components/ui/FilterTabs.vue` | scrolling row of tabs with count and colour; `StockLevelTabs` becomes a user of it |
| `components/ui/SegmentedLinks.vue` | two-page switch (Flashsale / Almost Expired) |
| `styles/main.css` (`.sheet-footer`) | on phones, pins a form's buttons to the bottom of its sheet |
| `components/kelola-vending/VendingTile.vue` | compact machine card for the two-column grid |
| `utils/planogram.ts` | stock level of a planogram item, shared by row, cards and tabs |
| `components/planogram/PlanogramCards.vue`, `PlanogramMachineChips.vue` | phone list and temperature/check/online chips |
| `components/flashsale/FlashsaleCampaignCards.vue` | phone list of campaigns |
| `components/almost-expired/AlmostExpiredItemCards.vue` | phone list of expiring products |

---

### Task 1: Shared pieces

**Files:** Create `FloatingAddButton.vue`, `FilterTabs.vue`, `SegmentedLinks.vue`. Modify `styles/main.css`, `StockLevelTabs.vue`, `SelectionBar.vue`, `FlashsaleCampaignModal.vue`, `FlashsaleItemModal.vue`, `ProductFormModal.vue`.

**Interfaces (Produces):**
- `FloatingAddButton { label: string }`, emits `click`; fixed, `right-4`, above the safe area, renders nothing from `md` up. Adds its own spacer so it never covers the last card.
- `FilterTabs { label: string; items: FilterTab[] }`, `v-model: string`; `FilterTab { id: string; label: string; count?: number; tone?: 'danger' | 'warning' | 'success' }` in `types/ui.ts`. Without `count` only the label shows.
- `SegmentedLinks { label: string; items: { label: string; to: string }[] }`: links, the open one with `aria-current="page"`.
- `SelectionBar` gets `danger?: boolean` (red button).
- `.sheet-footer`: below 48rem sticky at `calc(var(--modal-pb) * -1)`, full sheet width, top border, children share the width at ≥ 44px. Nothing from `md` up.

- [ ] **Step 1:** Refactor only: move `StockLevelTabs` onto `FilterTabs`. Run `-g "Stok"`: stays green.
- [ ] **Step 2:** Build the other pieces. Their behaviour is tested by the first page that uses each (Tasks 2–6); `.sheet-footer` by "tombol simpan formulir menempel di dasar lembar".
- [ ] **Step 3:** Run that test, the build, and commit `feat(mobile): add button, filter tabs and pinned form footers`.

### Task 2: Daftar Vending (63416, 65087, 65183)

**Files:** Create `VendingTile.vue`. Modify `KelolaVendingPage.vue`, `VendingFilterBar.vue`, `VendingCard.vue`, `VendingDetailModal.vue`.

- [ ] **Step 1: Failing tests** (mock the machine list endpoint with one online and one offline machine, the second without `last_online`):
  - "dua kolom, detail, dan ganti nama": two tiles share a row (equal `y`); the offline one shows "-" for its last contact; tapping a tile opens "Detail Mesin: …"; "Ubah", a new name, "Simpan" updates the tile; "Planogram" leads to `/planogram/<code>`.
  - "desktop tidak menampilkan tanggal karangan": at 1440 the card of the machine without `last_online` shows "-", and "2025-09-16" appears nowhere.
  - `smallControls` is empty on the page and in the sheet.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** `VendingTile`: photo 110px high with a status dot (label for screen readers) and a temperature pill, code, name (two lines), last contact. The whole tile is one button; renaming happens in the sheet. Grid `grid-cols-2 gap-3` on phones. The filter bar's field and select take the full width.
- [ ] **Step 4:** Detail sheet: `tall`, label/value rows, `.sheet-footer` with Planogram and Live Preview; "Tutup" is hidden on phones because ✕ does the same.
- [ ] **Step 5:** Run the tests, build, screenshot against 63416/65087, commit `feat(mobile): machine grid and detail sheet`.

### Task 3: Planogram (58953–58755, 65758–66183)

**Files:** Create `utils/planogram.ts`, `PlanogramCards.vue`, `PlanogramMachineChips.vue`. Modify `PlanogramDetailPage.vue`, `PlanogramTable.vue`, `PlanogramTableRow.vue`, `PlanogramFormModal.vue`, `PlanogramDetailModal.vue`.

**Interfaces (Produces):** `planogramStockLevel(item: Pick<PlanogramItem, 'stock' | 'capacity'>): 'empty' | 'low' | 'mid' | 'high'`: `empty` at stock ≤ 0; `high` without capacity; `low` under 30%, `mid` up to 70%, else `high` (the limits `PlanogramTableRow` has today, which then uses this).

- [ ] **Step 1: Failing tests** (mock the planogram with stock/capacity 0/10, 2/10, 3/10, 7/10, 8/10, 15/10, 4/0):
  - "tab stok planogram": `Semua (7)`, `Stok Rendah (1)`, `Habis (1)`, each with the right product.
  - "aksi kartu": ⋮ offers Lihat Detail, Ubah, Hapus; each opens its sheet; + "Tambah" opens "Tambah Produk Planogram".
  - "planogram tanpa hak ubah": on a `VMSFUJ…` machine there is no + and ⋮ offers only Lihat Detail.
  - "layar melebar": with `Habis` active, at 1280 the table lists all items.
  - `smallControls` is empty on the page and in the form.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Page on phones: bar title = machine code with a download action; chips strip (suhu, cek, online, "-" when unknown); one search field, for products; tabs; cards with `EntriesMore`; floating "Tambah". The tab resets to Semua when the screen widens.
- [ ] **Step 4:** Form sheet: `tall`, `.sheet-footer` with Batal/Simpan, − and + at 44px.
- [ ] **Step 5:** Run the tests, build, screenshots, commit `feat(mobile): planogram as cards`.

### Task 4: Live Preview (65371, 65480, 65638, 65696)

**Files:** Modify `LivePreviewPage.vue`, `LivePreviewEditorSidebar.vue`, `LivePreviewControls.vue`.

- [ ] **Step 1: Failing tests:**
  - "Pratinjau dan Pengaturan bergantian": tabs switch one full-size pane at a time; a changed setting is still there, marked as a draft, after going back and forth.
  - "tidak ada layar penuh di ponsel": no fullscreen button, and a fullscreen link shows the same phone layout.
  - the interface tab says that editing the theme is easier on a computer.
  - `smallControls` is empty in both panes.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement with CSS hiding (not `v-if`), so the 3D scene, the kiosk frame and the draft stay. The breadcrumb is left out on phones; the machine picker stays.
- [ ] **Step 4:** Run the tests and the existing Live Preview specs, build, screenshots, commit `feat(mobile): live preview and settings as two panes`.

### Task 5: Flashsale (71544–71798)

**Files:** Create `FlashsaleCampaignCards.vue`. Modify `FlashsaleMachinesPage.vue`, `AlmostExpiredPage.vue`, `FlashsalePage.vue`, `FlashsaleCampaignTable.vue`, the two modals.

- [ ] **Step 1: Failing tests** (mock campaigns: one active every day, one inactive on Senin and Rabu):
  - "pindah antara Flashsale dan Almost Expired" through the switch.
  - "kartu campaign": status, discount, date range, hours with WIB, "Setiap hari" or the day names; the item button and Edit open their sheets; the switch sends the status; when that fails the switch returns and the message shows.
  - "Pilih lalu hapus": two picked, "Hapus (2)" asks for confirmation and sends both ids. Picks are dropped by Batal, by a new search and at 1280px.
  - + "Tambah Flashsale" opens the form; `smallControls` is empty on the page and in both sheets.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement with `SelectionBar danger`, `EntriesMore`, `FloatingAddButton` (carrying `data-tour="flashsale-add"`), and both forms with `tall` and `.sheet-footer`.
- [ ] **Step 4:** Run the tests plus `04.flashsale-campaigns` and the flashsale tour, build, screenshots, commit `feat(mobile): flashsale campaigns as cards`.

### Task 6: Almost Expired (72023–72318)

**Files:** Create `AlmostExpiredItemCards.vue`. Modify `AlmostExpiredPage.vue`, `AlmostExpiredMachineTable.vue`, `AlmostExpiredDetailPage.vue`, `AlmostExpiredItemTable.vue`, `EditAlmostExpiredModal.vue`.

- [ ] **Step 1: Failing tests** (mock two machines and three items):
  - "daftar mesin sebagai kartu" leading to the detail page.
  - "kartu produk": name, price, shelf life in days, status switch (with the failure case), the pencil opens the discount sheet.
  - "Pilih beberapa lalu Atur Diskon": the sheet holds exactly the picked items; "Pilih semua" takes every item on screen.
  - one search field on each page; `smallControls` is empty.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Pilih carries `data-tour="page-action"` on phones.
- [ ] **Step 4:** Run the tests, build, screenshots, commit `feat(mobile): expiring products as cards`.

### Task 7: Check the whole of part 2

- [ ] **Step 1:** `phoneDescription` for the tour steps of these pages that say "tabel", "centang" or "baris"; extend the test "panduan di ponsel menyebut daftar, bukan tabel" with them.
- [ ] **Step 2:** Full v2 suite, desktop baseline, build. Expected: green, no desktop difference.
- [ ] **Step 3:** 820×1180 and 844×390 on the new pages: tables, no sideways scroll, sheets close by themselves.
- [ ] **Step 4:** Screenshots for the user, then the whole-branch review of part 2.
