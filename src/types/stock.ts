// Row of GET /vending-stock (rmd-api-cms vendingStock.model.ts → vendingStock).
export interface StockMachine {
  id: number
  vmcode: string
  /** vm.name; v1 shows it as "Lokasi". */
  name: string | null
  /** sum(stock) / sum(capacity), 0–1 with two decimals; null when the machine has no capacity set. */
  isi: number | string | null
}

/** v1's "Laporan Keluaran": totals per product, or per slot. */
export type StockReportType = 'summary' | 'detail'
