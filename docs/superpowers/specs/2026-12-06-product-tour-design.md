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
- Migrating the Figma Flashsale onboarding (`useOnboarding`). It is a hands-on walkthrough tied to modals and only
  reachable through `/product?onboarding=1`; it stays as is, and the tour never starts while it runs.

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
  missing), `src/components/tour/TourOverlay.vue` + `TourHelpButton.vue` (mounted in `DashboardLayout`),
  `OnboardingTooltip.vue` gained step count, back button and an adjustable pointer.
- Steps whose element isn't on the page (menus hidden by role, sidebar below `lg`, empty lists) are skipped; a
  starting tour waits up to 1.5 s for elements that render after data loads.
- Keyboard: ←/→ to move, Esc to close (page tours only), focus kept in the tooltip.
