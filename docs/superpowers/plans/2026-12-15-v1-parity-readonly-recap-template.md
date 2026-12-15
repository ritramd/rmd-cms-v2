# Read-only, Rekap Penjualan, Draft Planogram: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bring v1's read-only accounts, unified sales recap and planogram templates to v2.

**Architecture:** One `useReadOnly()` ref decides what views show, and `services/api.ts` refuses writes as a backstop. The recap page owns range and tab; each tab loads its own data. Template rules (checks, Excel, diff text) are plain functions in `utils`, used by the pages.

**Tech Stack:** Vue 3 `<script setup lang="ts">`, Tailwind v4, Vue Router 4, SheetJS 0.20.3, Playwright (`../e2e/cms-v2`).

**Spec:** `docs/superpowers/specs/2026-12-15-v1-parity-readonly-recap-template-design.md`

## Global Constraints

- No `any`, no Pinia, HTTP only in `src/services`, no backend changes; UI text in Indonesian.
- Only new dependency: `xlsx` 0.20.3 from `https://cdn.sheetjs.com`, loaded with `import()`.
- v1 is the source for endpoints, limits (366 days; 5 and 10 years for month and year) and wording.
- Phones (< 768px): cards instead of wide tables, touch targets ≥ 44px, no sideways page scroll.
- Accounts with full access see no difference on existing pages.
- Every signed-in page has a tour in `config/tours.ts`, and `../e2e/cms-v2/helpers/routes.ts` matches the router.

## Review Focus

1. Access becomes read-only while the user is on a page: the refused save hides the controls without a reload. (Task 1)
2. A read-only user follows a deep link that opens a form (`/flashsale/X?action=add`, tour actions): no form. (Task 1)
3. A long range chosen for "Tahunan", then switching to Per Produk: explained, not an API error. (Task 3)
4. Excel with duplicate slots, unknown SKUs, "10.000" or "N/A": bad rows listed, never guessed. (Task 4)
5. Switching template quickly, or a machine changed after the preview: never applies a diff the user didn't see. (Task 5)

---

### Task 1: Read-only accounts (PR 1, `feat/readonly-subaccount`)

**Files:** Create `composables/useReadOnly.ts`, `pages/ForbiddenPage.vue`, `components/layout/ReadOnlyBanner.vue`. Modify `utils/access.ts`, `services/api.ts`, `router/index.ts`, `config/navigation.ts`, `layouts/DashboardLayout.vue`, and the views with write controls.

**Interfaces (produces):** `isReadOnly(user: User | null): boolean`, `isWriteAllowedForReadOnly(method: string, path: string): boolean` in `utils/access.ts`; `useReadOnly(): Readonly<Ref<boolean>>`, `markReadOnly(): void`; route meta `blockReadOnly?: boolean`, refused routes go to `/403`.

- [ ] **Step 1: Failing tests** `../e2e/cms-v2/tests/06.readonly.spec.ts`, session with `subRole: "['readonly']"`:
  - every client page shows "Akun ini read-only" and none of the write controls (by accessible name);
  - `/users`, `/tambah-vending` open `/403`; the menu has no "Manage User";
  - Hubungi Kami: sending makes no request and shows "Akses lihat saja";
  - a full account whose save answers 403 `READ_ONLY`: banner appears and the add button goes;
  - `/flashsale/X?action=add` opens no dialog; a full account still has every control.
  - phone (390px): planogram, flashsale, almost-expired and UI Material cards have no write control.
- [ ] **Step 2:** Run; expected FAIL (no banner).
- [ ] **Step 3:** Implement the interfaces, then hide the controls view by view.
- [ ] **Step 4:** Tests and `npm run build` pass. **Step 5:** Commit.

### Task 2: Read-only switch in Manage User (PR 1)

**Files:** Modify `types/user.ts` (`UserAndVending.readOnly?: boolean`), `services/user.ts`, `pages/UserManagementPage.vue`, `components/users/{AddUserModal,UserTable,UserTableRow,UserCards}.vue`.

**Interfaces:** `setUserReadOnly(userId: number, readOnly: boolean): Promise<void>` (PUT `/user/:id/access` `{ readOnly }`).

- [ ] **Step 1: Failing tests:** the switch asks "Jadikan read-only?", sends `{ readOnly: true }`, and changes only after success; "Batal" sends nothing; adding a user with Read-only on sends `newSubRole: "readonly"`, off sends `""`; on a phone the ⋮ sheet has the same action.
- [ ] **Step 2–5:** Fail, implement, pass, commit.

### Task 3: Rekap Penjualan with tabs (PR 2, `feat/sales-recap-unified`)

**Files:** Create `components/sales-recap/{RecapRangePicker,RecapTabs,RecapPeriodTab,RecapProductTab,RecapMachineTab,RecapTrendChart,RecapShareBar,RecapNotice}.vue`. Modify `pages/SalesRecapPage.vue`, `RecapStatCard.vue`, `services/salesRecap.ts`, `types/salesRecap.ts`, `utils/salesRecap.ts`, router, navigation, tours. Delete `pages/ProductRecapPage.vue`.

**Interfaces:** `RecapTab = 'period' | 'product' | 'machine'`; `RECAP_PRESETS`; `ProductRecapQuery.machineId?: number`; `fetchMachineRecap(query): Promise<MachineRecapResult | null>`, `downloadMachineRecap(query)`. Tabs take `startDate`, `endDate`; the machine tab emits `drill: [machine: MachineRecapRow]`.

- [ ] **Step 1: Failing tests** `07.sales-recap.spec.ts`: three tabs share the range; presets; a machine opens Per Produk with `machineId` in the request and URL; reload restores the tab; `/sales-recap-product?startDate=…` lands on the tab with its dates; five years in Per Produk shows the notice and "Sesuaikan otomatis" fixes it; downloads hit the tab's endpoint; machines without sales are shown.
- [ ] **Step 2–5:** Fail, implement, pass, commit.

### Task 4: Draft Planogram list, editor, Excel (PR 3, `feat/draft-planogram`)

**Files:** Create `types/planogramTemplate.ts`, `services/planogramTemplate.ts`, `utils/planogramTemplate.ts`, `utils/planogramExcel.ts`, `pages/{DraftPlanogramPage,DraftPlanogramEditorPage}.vue`, `components/planogram-template/*`. Modify router, navigation, tours, `package.json`, lock files.

**Interfaces:** service functions `fetchTemplates, fetchTemplate, createTemplate, updateTemplate, createTemplateFromMachine, deleteTemplate, previewTemplate, applyTemplate`, each taking an optional `clientId` sent as `candidate_parent_id`; `slotErrors(rows, products): Map<number, string>`; `parsePlanogramXlsx(file, products): Promise<{ slots; errors: string[] }>`; `downloadPlanogramXlsx(rows, name): Promise<void>`.

- [ ] **Step 1: Failing tests** `08.draft-planogram.spec.ts`: create, edit, duplicate slot refused, deleted product refused, leaving unsaved asks, delete asks; upload lists the bad rows; the downloaded file uploads again unchanged.
- [ ] **Step 2–5:** Fail, implement, pass, commit.

### Task 5: Save and apply templates on a machine (PR 3)

**Files:** Create `components/planogram-template/{ApplyTemplateModal,SaveTemplateModal}.vue`. Modify `pages/PlanogramDetailPage.vue`.

- [ ] **Step 1: Failing tests:** the preview lists changed, added and removed slots and the stock warning; changed slot numbers need a second confirmation; deleted products disable Terapkan; 409 reloads the preview and says why; picking B while A loads shows B only; apply sends the fingerprint and the table shows the returned planogram; one run against the real staging API with the seeded machine.
- [ ] **Step 2–5:** Fail, implement, pass, commit.

### Task 6: Whole check

- [ ] Full v2 suite, `npm run build`, screenshots of the new screens on desktop and phone, self-review of the branch diff.
