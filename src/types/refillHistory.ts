// Refill History: slot stock synced from the machine (rmd-api-cms refillHistory.model.ts; v1 pages/refill-history).

/** Row of GET /refill-history/:vmcode. */
export interface RefillRecord {
  id: number
  vending_machine_code: string
  stock: number | string | null
  slot: number | string | null
  /** DATETIME as stored (WIB wall-clock), e.g. "2026-05-12T08:30:00.000Z". */
  SyncTime: string | null
  product_name: string | null
  product_sku: string | null
}

export type RefillSearchBy = 'product' | 'sku' | 'slot'
export type RefillSortBy = 'syncTime' | 'product' | 'stock' | 'slot'

export interface RefillFilter {
  /** YYYY-MM-DD */
  startDate?: string
  endDate?: string
  search?: string
  searchBy?: RefillSearchBy
  sortBy?: RefillSortBy
  sortOrder?: 'asc' | 'desc'
}
