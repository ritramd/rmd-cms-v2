// Rekap Penjualan page (v1 pages/sales-recap; rmd-api-cms salesRecap.controller.ts / salesRecap.model.ts).

/** The page's views; also the `tab` value in its URL. */
export type RecapTab = 'period' | 'product' | 'machine'

export type SalesRecapGroupBy = 'day' | 'month' | 'year'

export interface SalesRecapQuery {
  groupBy: SalesRecapGroupBy
  /** YYYY-MM-DD */
  startDate: string
  endDate: string
}

/** One period of GET /sales/recap; periods without sales come back as zeros. */
export interface SalesRecapRow {
  /** "YYYY-MM-DD", "YYYY-MM" or "YYYY", per groupBy. */
  period: string
  transactions: number
  qty: number
  /** Rupiah, settled transactions. */
  gross: number
  /** Machines with at least one sale in the period. */
  machines: number
}

export interface SalesRecapSummary extends SalesRecapRow {
  /** Machines the account has, for "machines / totalMachines". */
  totalMachines: number
}

export interface SalesRecapResult {
  data: SalesRecapRow[]
  summary: SalesRecapSummary
}

/** Date range of the machine recap. */
export interface RecapRangeQuery {
  startDate: string
  endDate: string
}

export interface ProductRecapQuery extends RecapRangeQuery {
  /** Only this machine's sales. */
  machineId?: number
}

/** One product of GET /sales/recap/product. */
export interface ProductRecapRow {
  product_id: number | null
  product: string
  sku: string | null
  transactions: number
  qty: number
  gross: number
}

export interface ProductRecapSummary {
  transactions: number
  qty: number
  gross: number
  /** Distinct products sold. */
  products: number
}

export interface ProductRecapResult {
  data: ProductRecapRow[]
  summary: ProductRecapSummary
}

/** One machine of GET /sales/recap/machine; machines without sales come back as zeros. */
export interface MachineRecapRow {
  machine_id: number
  code: string
  name: string
  transactions: number
  qty: number
  /** Distinct products sold. */
  products: number
  gross: number
}

export interface MachineRecapSummary {
  transactions: number
  qty: number
  products: number
  gross: number
  /** Machines with at least one sale. */
  machines: number
  totalMachines: number
}

export interface MachineRecapResult {
  data: MachineRecapRow[]
  summary: MachineRecapSummary
}

/** A product or machine in the ranked recap list. */
export interface RecapRankRow {
  id: string | number
  /** Place by sales, 1 is the best. */
  rank: number
  name: string
  /** Second line: SKU or machine location. */
  detail: string | null
  transactions: number
  qty: number
  /** Distinct products sold (machines only). */
  products?: number
  gross: number
  canOpen?: boolean
}

export type RecapRankSortKey = 'name' | 'transactions' | 'qty' | 'products' | 'gross'
export type RecapRankSort = `${RecapRankSortKey}-${'asc' | 'desc'}`
