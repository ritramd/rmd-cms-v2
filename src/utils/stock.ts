/** Below this stock level (%) the bar turns red and the dashboard lists the machine as "Stok Menipis". */
export const LOW_STOCK_PERCENT = 40

/** Below this level (%) a stock bar is orange instead of green. */
export const MID_STOCK_PERCENT = 70

/**
 * Percent of a 0–1 stock ratio (MySQL decimal, may arrive as a string), kept within 0–100 for overfilled or
 * miscounted machines; null when the machine has no capacity set.
 */
export function stockPercent(isi: number | string | null): number | null {
  if (isi === null || isi === '') return null
  const ratio = Number(isi)
  return Number.isNaN(ratio) ? null : Math.round(Math.min(Math.max(ratio, 0), 1) * 100)
}

/** Tabs of Stok Vending on phones: every machine, or one color band. */
export type StockTab = 'all' | 'low' | 'mid' | 'high'

export const STOCK_TABS: { id: StockTab; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'low', label: 'Menipis' },
  { id: 'mid', label: 'Sedang' },
  { id: 'high', label: 'Aman' },
]

/** Color band of a stock level (%): red below LOW_STOCK_PERCENT, orange below MID_STOCK_PERCENT, green above. */
export function stockBand(percent: number): 'low' | 'mid' | 'high' {
  return percent < LOW_STOCK_PERCENT ? 'low' : percent < MID_STOCK_PERCENT ? 'mid' : 'high'
}
