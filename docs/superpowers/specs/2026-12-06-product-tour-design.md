# Product tour (panduan) — design

## Why
CMS v2 is a full revamp of v1. Users opening v2 for the first time (including long-time v1 users) need to learn
where everything moved. The tour has to be forced once, and easy to replay or switch off later.

## Goals
- A mandatory **menu tour** on a user's first visit to v2: welcome, one step per sidebar menu the user can see,
  then the help button. No close button; it comes back until finished.
- **Page tours** on the main pages, started the first time each page opens; they can be closed (counts as seen).
- Settings in the profile menu: "Tampilkan panduan di tiap halaman" (page tours on/off) and
  "Ulangi semua panduan" (reset everything, starts the menu tour again).
- A floating "?" button that replays the tour of the open page (the menu tour on pages without one).
- Progress follows the user across browsers and devices.

## Non-goals
- Tours for every page. First batch: Dashboard, Daftar Produk, Rekap Penjualan, Vending Sales (+ Digital),
  Stok Vending, Daftar Vending, Flashsale. More are one entry each in `src/config/tours.ts`.

## Flashsale onboarding (Figma 9.3–9.8), migrated
The old `useOnboarding` flow started after every product save, placed its tooltips at hard-coded positions and
had placeholder copy. It now runs on the tour engine:
- `PRODUCT_FLASHSALE_TOUR` (`flow:product-flashsale`) is offered once after a product is saved (unless page
  tours are off): Kelola Vending and Atur Promo in the sidebar, then it navigates to `/flashsale` and walks the
  Tambah Flashsale button, the Add New Flashsale modal, the Flashsale Item modal and a flashsale's items.
- The Flashsale steps are also the Flashsale page tour; finishing the flow marks both done (`alsoCompletes`).
- Steps can carry `route` (navigate first) and `before` (an action the page registers with `useTourActions`,
  e.g. opening a modal). Nothing is saved; closing the tour leaves an open modal for the user to fill in.
- The overlay lives in `App.vue` (survives navigation) and is a modal `<dialog>` reopened per step, so it stays
  above AppModal's native dialogs in the browser's top layer.
- Removed: `useOnboarding`, `OnboardingStep`, the tooltips inside the pages and modals, `?onboarding=1`/`?step=`.

## Approaches considered
1. **Own engine (chosen):** elements carry `data-tour="<id>"`; `useTour` holds state; `TourOverlay` dims the page,
   highlights the element and anchors the Figma onboarding tooltip. No new dependency (AGENTS.md), and the tooltip
   is exactly the Figma one.
2. driver.js: quicker to wire, but a new package whose styles would be overridden to match Figma anyway.
3. intro.js / shepherd: heavier; intro.js is AGPL/commercial.

Storage considered: a dedicated table (chosen), a JSON column on `users` (touches a core table, lost-update risk),
localStorage only (tour repeats on every new browser).

## Design
- **Backend** (rmd-api-cms, `feat/craftgit-enhancements`): tables `user_tour_progress (user_id, tour_key,
  completed_at)` and `user_tour_settings (user_id, page_tours_enabled)`; `GET /tours`, `PUT /tours/:key/complete`,
  `PUT /tours/settings`, `DELETE /tours`. Per user (sub accounts get their own tours); allowed for read-only
  accounts.
- **Frontend:** `src/config/tours.ts` (content; the menu tour is built from `visibleNavigation(user)`),
  `src/composables/useTour.ts` (state, server sync with a localStorage copy per user; still works if `/tours` is
  missing), `src/components/tour/TourOverlay.vue` + `TourHelpButton.vue`,
  `OnboardingTooltip.vue` gained step count, back button and an adjustable pointer. The overlay is mounted in
  `App.vue`, the help button in `DashboardLayout`.
- Steps whose element isn't on the page (menus hidden by role, empty lists) are skipped; a starting tour waits
  up to 1.5 s for elements that render after data loads. A step action may return `false` when its step doesn't
  apply (e.g. no flashsale to open), and the step is left out.
- The menu tour declares `needs` (the menu items): below `lg`, where the sidebar is hidden, it waits for a wider
  screen instead of running without menus and counting as seen; page tours run meanwhile.
- Completions and the page-tour switch that didn't reach the server stay pending in the localStorage copy and
  are sent again on the next load, so a failed save never brings a finished tour back.
- `alsoCompletes` only counts when the user goes through to the last step; closing a walkthrough early
  doesn't mark the page tours it covers.
- Between steps the overlay keeps the page dimmed and blocked, hiding only the tooltip, and the highlight
  slides to the next element. A tour still starting is dropped when the user navigates away.
- Keyboard: ←/→ to move, Esc to close (page tours only), focus kept in the tooltip.
