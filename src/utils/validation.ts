import { nextTick } from 'vue'
export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

/**
 * After a failed submit on a long form, bring the first invalid field (fieldStateClass marks it with
 * border-input-error) into view and focus it; the error toast alone doesn't say where to look.
 */
export async function revealFirstInvalidField(): Promise<void> {
  await nextTick()
  const field = document.querySelector<HTMLElement>('.border-input-error')
  field?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  field?.focus({ preventScroll: true })
}
