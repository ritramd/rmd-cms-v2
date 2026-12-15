import { computed, onScopeDispose, ref, shallowRef, watch, type Ref } from 'vue'
import { ApiError } from '@/services/api'
import { fetchAllStockMachines } from '@/services/stock'
import type { StockMachine } from '@/types/stock'
import { stockBand, stockPercent, type StockTab } from '@/utils/stock'

/** Cards shown at first and added by each "Muat lebih banyak". */
const STEP = 25

interface StockLevelsOptions {
  search: Readonly<Ref<string>>
  /** asc = lowest stock first. */
  sortDir: Readonly<Ref<'asc' | 'desc'>>
  /** Loads once, when this first turns true. */
  enabled: Readonly<Ref<boolean>>
}

/**
 * Every machine's stock level for the phone view, split in tabs by the colour of its bar. The API has no
 * filter on the level, so the whole list is loaded (a few hundred short rows) and searched, sorted and
 * counted here.
 */
export function useStockLevels({ search, sortDir, enabled }: StockLevelsOptions) {
  /** null until the first answer. */
  const machines = shallowRef<StockMachine[] | null>(null)
  const loading = ref(true)
  const error = ref<string | null>(null)
  const tab = ref<StockTab>('all')
  const limit = ref(STEP)

  let requestId = 0
  async function load() {
    const id = ++requestId
    loading.value = true
    error.value = null
    try {
      const result = await fetchAllStockMachines('asc')
      if (id === requestId) machines.value = result
    } catch (err) {
      if (id === requestId) error.value = err instanceof ApiError ? err.message : 'Gagal memuat stok mesin.'
    } finally {
      if (id === requestId) loading.value = false
    }
  }

  let started = false
  watch(
    enabled,
    (on) => {
      if (!on || started) return
      started = true
      void load()
    },
    { immediate: true },
  )
  onScopeDispose(() => requestId++) // an answer arriving after the page closed is ignored

  /** Machines matching the search, with their level and tab; a machine without capacity has neither. */
  const found = computed(() => {
    const query = search.value.trim().toLowerCase()
    return (machines.value ?? [])
      .filter((m) => !query || m.vmcode.toLowerCase().includes(query) || m.name?.toLowerCase().includes(query))
      .map((machine) => {
        const percent = stockPercent(machine.isi)
        return { machine, percent, band: percent === null ? null : stockBand(percent) }
      })
  })

  const counts = computed<Record<StockTab, number> | null>(() => {
    if (!machines.value) return null
    const result = { all: found.value.length, low: 0, mid: 0, high: 0 }
    for (const { band } of found.value) if (band) result[band]++
    return result
  })

  const inTab = computed(() => {
    const direction = sortDir.value === 'asc' ? 1 : -1
    return found.value
      .filter(({ band }) => tab.value === 'all' || band === tab.value)
      .sort((a, b) => {
        // Unknown levels stay at the end in both orders.
        if (a.percent === null || b.percent === null) {
          if (a.percent !== b.percent) return a.percent === null ? 1 : -1
        } else if (a.percent !== b.percent) {
          return (a.percent - b.percent) * direction
        }
        return a.machine.vmcode.localeCompare(b.machine.vmcode)
      })
      .map(({ machine }) => machine)
  })

  watch([tab, search, sortDir], () => (limit.value = STEP))
  const rows = computed(() => inTab.value.slice(0, limit.value))
  const hasMore = computed(() => inTab.value.length > limit.value)
  function more() {
    limit.value += STEP
  }

  return { tab, counts, rows, hasMore, more, loading, error, load }
}
