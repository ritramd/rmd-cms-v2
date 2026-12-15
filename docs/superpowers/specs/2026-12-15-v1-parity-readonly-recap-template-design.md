# Read-only accounts, unified Rekap Penjualan, Draft Planogram (v1 parity)

**Why:** clients whose sub-accounts are read-only, or who work with planogram templates, can't move to v2 until it
has what v1 got in rmd-cms PRs #35–#39. The API (rmd-api-cms `stable`) already has everything; no backend change.

**Approved:** 15 Dec 2026. Built on `feat/mobile-version`, as three stacked PRs: read-only, recap, draft planogram.

## Goals

**Read-only** (sub role contains `readonly`)
- A banner on every page: the account can look, not change.
- Add, edit, delete, apply and save controls are gone, on desktop and in the phone cards, ⋮ sheets and selection
  bars. Also the actions v1 doesn't have: saving Live Preview, renaming a machine, flashsale campaigns.
- Tambah Vending, Draft Planogram and Manage User can't be opened and aren't in the menu.
- Any write that is still tried (e.g. Hubungi Kami) isn't sent and says "Akses lihat saja …".
- Access taken away while signed in: the first refused write (403 `READ_ONLY`) hides the controls at once.
- Still allowed: logout, own password, notifications, product tours, and POSTs that only read (same list as the API).
- Manage User: a switch per user and in the add form, each change confirmed.

**Rekap Penjualan**
- `/sales-recap` has the tabs Per Periode, Per Produk, Per Mesin, sharing one date range with quick picks.
- Trend chart, Excel download per tab, machine filter in Per Produk; a machine opens Per Produk for that machine.
- Tab, dates, granularity and machine are in the URL. `/sales-recap-product` redirects and keeps its dates.
- A range too long for a tab is explained, with a button that fixes it.

**Draft Planogram**
- Kelola Vending › Draft Planogram: list, editor (slots, duplicate, sort, checks), Excel upload and download.
- On a machine's planogram: "Simpan sebagai Template" and "Terapkan Template".
- Applying shows the differences first, warns that every slot's stock becomes 0, asks a second time when slots are
  added or removed, and is refused while the template has deleted products or the machine changed meanwhile (409).

## Non-goals

Backend changes; Excel import into a machine directly; v1's category rules in Manage User; tablets get the desktop view.

## Approaches

- **Rebuild in v2's style on the mobile branch (chosen):** phone cards get the same treatment; ships after mobile.
- Rebuild on `main`: ships sooner, but conflicts with mobile and leaves write buttons in its cards.
- Copy v1 components: needs Element Plus and SweetAlert2, which AGENTS.md rules out.

## Decisions made while designing

- `xlsx` comes from the SheetJS site (the npm release has known vulnerabilities) and loads only when a file is read
  or written. It is the only new dependency.
- Pages keep v1's paths.
- Colours and tokens are v2's; there is no Figma for these screens.
