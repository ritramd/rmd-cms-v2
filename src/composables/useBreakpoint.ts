import { readonly, ref } from 'vue'

/** Follows a media query for the app's lifetime. */
function mediaQuery(query: string) {
  const media = window.matchMedia(query)
  const matches = ref(media.matches)
  media.addEventListener('change', (event) => (matches.value = event.matches))
  return readonly(matches)
}

// Same widths as Tailwind's `lg` (64rem) and `xl` (80rem) prefixes. Tablets get the phone layout: the tables
// are wider than a tablet, and the cards never scroll sideways.
const isMobile = mediaQuery('(width < 64rem)')
const isDesktop = mediaQuery('(width >= 64rem)')
const isWide = mediaQuery('(width >= 80rem)')

/**
 * Screen size for markup that differs per screen, so only one version is in the DOM. For spacing use
 * Tailwind prefixes instead.
 * - isMobile (< 1024px, phones and tablets): cards, sheets and the add button instead of tables and page buttons.
 *   Pair it with `lg:` / `max-lg:` in CSS, not `md:`
 * - isDesktop (≥ 1024px): the sidebar is shown; below it the menu opens from the top bar
 * - isWide (≥ 1280px): room for a panel on both sides of the content
 */
export function useBreakpoint() {
  return { isMobile, isDesktop, isWide }
}
