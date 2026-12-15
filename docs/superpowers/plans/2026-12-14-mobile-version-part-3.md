# Mobile version, part 3: UI Material, Manage User, Bantuan, Billing

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The last pages with a mobile design (steps 7–10 of the spec) work on a phone the way Figma draws them.

**Architecture:** As in parts 1 and 2: one page, two views. The page keeps its state and services; below 768px it shows a card component instead of the table. Forms stay the same component inside `AppModal` (`tall` + `.sheet-footer`).

**Tech Stack:** Vue 3 `<script setup lang="ts">`, Tailwind v4, Vue Router 4, Playwright (`../e2e`).

**Spec:** `docs/superpowers/specs/2026-12-14-mobile-version-design.md`

## Global Constraints

- Desktop (≥ 1024px) looks and behaves as today; 768–1023px keeps tables and centred modals.
- Colours and font as on desktop; Figma mobile is followed for layout only.
- No new npm packages, no Pinia, no `any`, HTTP only in `src/services`, no backend changes.
- Touch targets at least 44px; inputs 16px below `md`; the page never scrolls sideways.
- No invented numbers or text where the app has no data.
- UI text in Indonesian.

## Review Focus

1. Billing with a machine search active: hidden picks still count, "Pilih semua" only touches the machines shown, and the amount on the button is the amount sent. (Task 4)
2. Billing with overdue machines: they can't be unpicked, also not through "Pilih semua" or the search. (Task 4)
3. UI Material whose filter matches nothing, or whose last match was just deleted: an explanation and a way back, not "Belum ada konten". (Task 1)
4. A user without name or machines, or with a role that isn't a package ("Master", empty): the card shows, and the chips don't hide them from "Semua". (Task 2)
5. A guide without a file, and a draft seen by an admin: no dead "Unduh" button. (Task 3)

## File Structure

| File (under `src/`) | Responsibility |
|---|---|
| `utils/advertisement.ts` | `isVideoAd(ad)`, `adSchedule(ad)`, `filterAds(ads, filter)`; shared by row, cards, preview |
| `components/ui-material/UiMaterialCards.vue` | phone list and ⋮ sheet |
| `components/ui-material/UiMaterialFilterSheet.vue` | Pengiklan and Posisi |
| `components/users/UserCards.vue` | phone list and ⋮ sheet |
| `components/support/GuideCards.vue` | two-column guide cards |
| `components/billing/PayBar.vue` | "Bayar Sekarang" + total, pinned to the bottom on phones |

Tests: `../e2e/cms-v2/tests/05.mobile.spec.ts`, one `describe` per task. Run with the running dev server.

---

### Task 1: UI Material

**Files:** Create the three `ui-material` / `utils` files above. Modify `pages/UiMaterialPage.vue`, `components/ui-material/{UiMaterialRow,MediaPreviewModal,AddContentModal,ApplyContentModal}.vue`.

**Interfaces:**
- Produces: `isVideoAd(ad: Advertisement): boolean`; `adSchedule(ad: Advertisement): string`; `interface AdFilter { search: string; advertiser: string; spot: string }` and `filterAds(ads: Advertisement[], filter: AdFilter): Advertisement[]` (search matches advertiser, description and machine code, ignoring case).
- `UiMaterialCards` props `items, total, totalPages, loading, error, emptyText`, models `page`, `pageSize`, emits `retry, previewMedia, apply, delete`; list label "Materi".

- [ ] **Step 1: Failing tests** with `mockAds` (three ads: an image on 2 machines, a video, one without machines):
  - "kartu materi": list "Materi" has 3 items; the first shows advertiser, `Header`, `2 mesin`, `Dibuat 08-08-2026`; ⋮ offers exactly `Pratinjau`, `Terapkan / Jadwal`, `Hapus`; `smallControls` is `[]`.
  - "cari dan filter": searching by machine code leaves one; the filter sheet (Pengiklan, Posisi; Reset, Terapkan) narrows further; no match shows "Tidak ada materi yang cocok" with a button "Hapus filter" that brings all back.
  - "terapkan ke mesin": tapping exactly on the checkbox picks the machine, the PUT body holds it; after Batal, opening the same ad again shows the saved machines, not the cancelled picks.
  - "UI Editor di ponsel": the button opens the sheet "Perhatian" with "lakukan di PC atau laptop" and "Mengerti"; no kiosk iframe is loaded.
  - "tambah konten": full-height sheet, buttons in view, `smallControls` `[]`, the upload box says "Ambil foto atau pilih file".
- [ ] **Step 2:** Run `-g "UI Material"`. Expected: FAIL (no list "Materi").
- [ ] **Step 3:** Implement. The bar has "UI Editor" (icon `devices`) and "Filter" (icon `filter-funnel`, marked when active); search goes in the `mobile` slot; `FloatingAddButton` "Tambah". Search and filter apply only on phones, so a wide screen never hides rows without a visible reason. In `ApplyContentModal` a machine row becomes a `<label>` (one tap, one toggle) and the form is filled each time it opens.
- [ ] **Step 4:** Tests, `vue-tsc`, build, screenshots. Expected: PASS.
- [ ] **Step 5:** Commit `feat(mobile): UI Material as cards`.

### Task 2: Manage User

**Files:** Create `components/users/UserCards.vue`. Modify `pages/UserManagementPage.vue`, `components/users/{AddUserModal,EditUserModal,DeleteUserModal,UserVendingListModal}.vue`.

**Interfaces:** `UserCards` props `users, total, totalPages, loading, error, emptyText`, models `page`, `pageSize`, emits `retry, edit, delete, showVendings`; list label "User".

- [ ] **Step 1: Failing tests** with `mockUsers` (Pro with 2 machines, Starter with 0, one with empty name and role "Master"):
  - "kartu user": initials, badge, `2 mesin`; ⋮ shows name and e-mail and offers `Ubah User`, `Lihat Mesin`, `Hapus User`; without machines there is no `Lihat Mesin`.
  - "chip paket": tabs `Semua (3)`, `Pro (1)`, `Starter (1)`, only packages that occur; "Semua" includes Master.
  - "ubah user": full-height sheet with Batalkan/Simpan in view; tapping a machine's name ticks it; the PUT body holds the ids.
  - "kuota habis": with package Starter, "Tambah User" shows today's quota message and no form.
- [ ] **Step 2:** Run `-g "Manage User"`. Expected: FAIL.
- [ ] **Step 3:** Implement. `mobile-title="Manage User"`, search in the `mobile` slot, chips with `FilterTabs`, `FloatingAddButton` "Tambah User". The package chip applies only on phones. Machine rows in both forms become `<label>`s. Phone buttons read Batalkan/Simpan; desktop keeps Cancel/Save.
- [ ] **Step 4:** Tests, `vue-tsc`, build, screenshots. Expected: PASS.
- [ ] **Step 5:** Commit `feat(mobile): users as cards`.

### Task 3: Tutorial & Troubleshoot

**Files:** Create `components/support/GuideCards.vue`. Modify `pages/TutorialPage.vue`, `components/support/TutorialFormModal.vue`.

**Interfaces:** `GuideCards` props `items, total, totalPages, loading, error, isAdmin, filtered`, models `page`, `pageSize`, emits `retry, edit, delete`; list label "Panduan".

- [ ] **Step 1: Failing tests** with `mockGuides` (a tutorial, a troubleshoot, a tutorial without file):
  - "kartu panduan": the first two cards share a row; "Unduh" links to the file; the one without a file says "Tidak ada file" and has no link; tab "Troubleshoot" leaves one; `smallControls` `[]`.
  - "admin": ⋮ offers `Ubah`, `Hapus`; a draft is marked "Draft"; "Tambah Dokumen" floats.
- [ ] **Step 2:** Run `-g "Bantuan"`. Expected: FAIL.
- [ ] **Step 3:** Implement with `HeaderSearchField` and `FilterTabs` on phones.
- [ ] **Step 4:** Tests, `vue-tsc`, build, screenshots. Expected: PASS.
- [ ] **Step 5:** Commit `feat(mobile): guides as cards`.

### Task 4: Billing

**Files:** Create `components/billing/PayBar.vue`. Modify `components/billing/{BillingTabs,BillingMachinePicker,BillingPackagePicker,SelfBillingPanel,SelfBillingSummary,SelfBillingConfirmModal,PromotionPaymentModal,PaymentSuccessModal,RedeemVoucherCard}.vue`.

**Interfaces:** `PayBar` props `total: number; disabled?: boolean; busyLabel?: string | null`, emits `pay`.

- [ ] **Step 1: Failing tests** with `mockBilling` (four machines, one of them overdue) and the payment session request intercepted, so nothing is ever paid:
  - "bayar sendiri": tabs, machines, packages stacked, 44px steppers; the bar shows "Bayar Sekarang" and the same total as "Total bayar"; it opens "Konfirmasi Pembayaran" and the request carries that total and those ids.
  - "cari mesin saat memilih": search for one machine, untick "Pilih semua": only that one goes; the count reads "3 dari 4 mesin dipilih"; clearing the search shows the others still ticked.
  - "mesin tertunggak": stays ticked and locked after unticking "Pilih semua".
  - "voucher": on that tab there is no pay bar; an invalid code shows its error under the field.
- [ ] **Step 2:** Run `-g "Billing"`. Expected: FAIL.
- [ ] **Step 3:** Implement. The machine search shows on phones only; on rotation to a wide screen it is cleared. The summary's own button is hidden on phones. `PayBar` is hidden while loading, on error and without machines.
- [ ] **Step 4:** Tests, `vue-tsc`, build, screenshots. Expected: PASS.
- [ ] **Step 5:** Commit `feat(mobile): billing with a pinned pay button`.

### Task 5: Check the whole of part 3

- [ ] **Step 1:** `phoneDescription` for `ui-material`, `users`, `tutorial`, `subscription-end`; extend the test "panduan di ponsel menyebut daftar, bukan tabel".
- [ ] **Step 2:** Full v2 suite, desktop baseline, build. Expected: green, no desktop difference.
- [ ] **Step 3:** 820×1180 and 844×390 on these pages.
- [ ] **Step 4:** Screenshots for the user, then the whole-branch review of part 3.
