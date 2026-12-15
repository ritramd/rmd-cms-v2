import { nextTick } from 'vue'
export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

/**
 * After a failed submit on a long form, bring the first invalid field (fieldStateClass marks it with
 * border-critical-accent) into view and focus it; the error toast alone doesn't say where to look.
 */
export async function revealFirstInvalidField(): Promise<void> {
  await nextTick()
  // Only fields: empty stock and alert cards wear the same border.
  const field = document.querySelector<HTMLElement>(':is(input, select, textarea).border-critical-accent')
  field?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  field?.focus({ preventScroll: true })
}
