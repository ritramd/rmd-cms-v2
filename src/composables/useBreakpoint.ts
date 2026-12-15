import { readonly, ref } from 'vue'

/** Follows a media query for the app's lifetime. */
function mediaQuery(query: string) {
  const media = window.matchMedia(query)
  const matches = ref(media.matches)
  media.addEventListener('change', (event) => (matches.value = event.matches))
  return readonly(matches)
}

// Same widths as Tailwind's `md` (48rem) and `lg` (64rem) prefixes.
const isMobile = mediaQuery('(width < 48rem)')
const isDesktop = mediaQuery('(width >= 64rem)')

/**
 * Screen size for markup that differs per screen, so only one version is in the DOM. For spacing use
 * Tailwind prefixes instead.
 * - isMobile (< 768px): cards and bottom sheets instead of tables and centred modals
 * - isDesktop (≥ 1024px): the sidebar is shown; below it the menu opens from the top bar
 */
export function useBreakpoint() {
  return { isMobile, isDesktop }
}
