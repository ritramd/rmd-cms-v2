import { onScopeDispose, ref, shallowRef, watch, type WatchSource } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ApiError } from '@/services/api'
import type { Pagination } from '@/types/product'

const DEFAULT_PAGE_SIZE = 10
const TYPING_DELAY_MS = 300

interface PagedListOptions<T, P extends Pagination | null> {
  /** Fetches one page of rows with the page's current filters. */
  fetch: (page: number, itemPerPage: number) => Promise<{ data: T[]; pagination: P }>
  /** Shown when the request fails without a message from the server. */
  fallbackError: string
  /** The page's filters as URL query values; empty ones are left out. `page` and `itemPerPage` are added. */
  query?: () => Record<string, string | undefined>
  /** Filters that apply at once and go back to page 1 (the page size always does). */
  filters?: WatchSource[]
  /** Typed filters (search boxes) that apply after a pause in typing and go back to page 1. */
  typed?: WatchSource[]
  typingDelay?: number
  /** Runs before each load; return false to skip it (e.g. an unfinished date range, no access). */
  beforeLoad?: () => boolean
  /** Before the first load. Default: an empty first page. */
  initialPagination?: P
}

/**
 * Server-paginated list kept in the URL (?page=&itemPerPage= plus the page's filters, like v1).
 * Late responses never overwrite newer ones, and a pending typed filter is dropped when the page
 * closes, so it can't rewrite the next page's URL. The page calls `load()` for the first fetch.
 */
export function usePagedList<T, P extends Pagination | null = Pagination>(options: PagedListOptions<T, P>) {
  const route = useRoute()
  const router = useRouter()

  const queryNumber = (key: string) => {
    const value = route.query[key]
    return typeof value === 'string' ? Number(value) || 0 : 0
  }

  const page = ref(queryNumber('page') || 1)
  const pageSize = ref(queryNumber('itemPerPage') || DEFAULT_PAGE_SIZE)
  const rows = shallowRef<T[]>([])
  const pagination = shallowRef<P>(
    options.initialPagination ??
      ({ page: 1, itemPerPage: DEFAULT_PAGE_SIZE, totalItem: 0, totalPage: 1 } as P),
  )
  const loading = ref(true)
  const error = ref<string | null>(null)

  function syncQuery() {
    const query: Record<string, string> = {}
    for (const [key, value] of Object.entries(options.query?.() ?? {})) if (value) query[key] = value
    if (page.value !== 1) query.page = String(page.value)
    if (pageSize.value !== DEFAULT_PAGE_SIZE) query.itemPerPage = String(pageSize.value)
    void router.replace({ query })
  }

  let requestId = 0
  async function load() {
    if (options.beforeLoad && !options.beforeLoad()) {
      // Nothing is on its way: without this a page that skips its first load would show the skeleton forever.
      if (requestId === 0) loading.value = false
      return
    }
    const id = ++requestId
    loading.value = true
    error.value = null
    syncQuery()
    try {
      const result = await options.fetch(page.value, pageSize.value)
      if (id !== requestId) return // a newer request superseded this one
      // Past the end (the last row of the last page was deleted, or an old link): show the last page instead.
      const lastPage = Math.max(1, Number(result.pagination?.totalPage) || 1)
      if (!result.data.length && page.value > lastPage) {
        page.value = lastPage
        return
      }
      rows.value = result.data
      pagination.value = result.pagination
    } catch (err) {
      if (id !== requestId) return
      error.value = err instanceof ApiError ? err.message : options.fallbackError
    } finally {
      if (id === requestId) loading.value = false
    }
  }

  function reloadFromFirstPage() {
    if (page.value === 1) void load()
    else page.value = 1
  }

  let typingTimer: ReturnType<typeof setTimeout> | undefined
  if (options.typed?.length) {
    watch(options.typed, () => {
      clearTimeout(typingTimer)
      typingTimer = setTimeout(reloadFromFirstPage, options.typingDelay ?? TYPING_DELAY_MS)
    })
  }
  watch([...(options.filters ?? []), pageSize], reloadFromFirstPage)
  watch(page, () => void load())

  onScopeDispose(() => {
    clearTimeout(typingTimer)
    requestId++ // a response arriving after the page closed is ignored
  })

  return { rows, pagination, page, pageSize, loading, error, load, reloadFromFirstPage, syncQuery }
}
