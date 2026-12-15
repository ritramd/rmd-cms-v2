import { onScopeDispose, ref, shallowRef, watch } from 'vue'
import { ApiError } from '@/services/api'

/**
 * Data that follows a query: loads now and again whenever the query changes. Only the answer to the latest
 * query is kept, and data of an earlier one is never shown while the next loads.
 */
export function useQueryData<Q, T>(query: () => Q, load: (query: Q) => Promise<T>, fallbackError: string) {
  const data = shallowRef<T | null>(null)
  const loading = ref(true)
  const error = ref<string | null>(null)

  let requestId = 0
  async function reload() {
    const id = ++requestId
    loading.value = true
    error.value = null
    data.value = null
    try {
      const result = await load(query())
      if (id === requestId) data.value = result
    } catch (err) {
      if (id === requestId) error.value = err instanceof ApiError ? err.message : fallbackError
    } finally {
      if (id === requestId) loading.value = false
    }
  }

  // Compared by value, so a new object with the same filters doesn't load again.
  watch(
    () => JSON.stringify(query()),
    () => void reload(),
    { immediate: true },
  )
  onScopeDispose(() => requestId++)

  return { data, loading, error, reload }
}
