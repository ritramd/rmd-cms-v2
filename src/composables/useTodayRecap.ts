import { shallowRef, watch, type Ref } from 'vue'
import { fetchMachineRecap, fetchSalesRecap } from '@/services/salesRecap'
import type { SalesRecapRow } from '@/types/salesRecap'
import { wibDate } from '@/utils/salesRecap'

/**
 * Extras of the phone dashboard: sales of the last seven days and today's transactions per machine code.
 * Loads once, when first enabled. Each part stays null until its request succeeds, and the dashboard
 * leaves it out then: the figures around it come from other endpoints and still hold.
 */
export function useTodayRecap(enabled: Readonly<Ref<boolean>>) {
  const days = shallowRef<SalesRecapRow[] | null>(null)
  const transactions = shallowRef<Map<string, number> | null>(null)

  async function loadDays(today: string) {
    const recap = await fetchSalesRecap({ groupBy: 'day', startDate: wibDate(-6), endDate: today })
    days.value = recap?.data ?? null
  }

  async function loadTransactions(today: string) {
    const recap = await fetchMachineRecap({ startDate: today, endDate: today })
    if (!recap) return
    // "-" stands for sales of machines that no longer exist.
    const rows = recap.data.filter((row) => row.code !== '-')
    transactions.value = new Map(rows.map((row) => [row.code, row.transactions]))
  }

  let started = false
  watch(
    enabled,
    (on) => {
      if (!on || started) return
      started = true
      const today = wibDate()
      void Promise.allSettled([loadDays(today), loadTransactions(today)])
    },
    { immediate: true },
  )

  return { days, transactions }
}
