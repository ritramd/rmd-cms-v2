import type { Pagination } from '@/types/product'
import type { StockMachine, StockReportType } from '@/types/stock'
import { apiDownload, apiGet } from './api'

export interface StockQuery {
  page: number
  itemPerPage: number
  /** Machine name or code. */
  search?: string
  /** Stock level order; the API defaults to lowest first. */
  sortDir: 'asc' | 'desc'
}

/** Stock level per machine (GET /vending-stock, as v1). 204 → empty page. */
export async function fetchStockMachines(query: StockQuery): Promise<{ data: StockMachine[]; pagination: Pagination }> {
  const params = new URLSearchParams({
    page: String(query.page),
    itemPerPage: String(query.itemPerPage),
    sortDir: query.sortDir,
  })
  if (query.search) params.set('search', query.search)
  const body = await apiGet<{ data: StockMachine[]; pagination: Pagination } | undefined>(`/vending-stock?${params}`)
  return {
    data: body?.data ?? [],
    pagination: body?.pagination ?? { page: 1, itemPerPage: query.itemPerPage, totalItem: 0, totalPage: 1 },
  }
}

const ALL_PAGE_SIZE = 1000

/** Every machine's stock level, however many pages that takes. */
export async function fetchAllStockMachines(sortDir: 'asc' | 'desc'): Promise<StockMachine[]> {
  const all: StockMachine[] = []
  for (let page = 1; ; page++) {
    const { data, pagination } = await fetchStockMachines({ page, itemPerPage: ALL_PAGE_SIZE, sortDir })
    all.push(...data)
    if (!data.length || all.length >= pagination.totalItem) return all
  }
}

const today = () => new Date().toLocaleDateString('sv-SE') // YYYY-MM-DD in local time

/** Stock report .xlsx for one or more machines (GET /vending-stock/{summary|detail}/download?vmid=1,2). */
export function downloadStockReport(type: StockReportType, machines: StockMachine[]): Promise<void> {
  const vmid = machines.map((m) => m.id).join(',')
  const name = type === 'summary' ? 'stock-summary' : 'stock-detail'
  const suffix = machines.length === 1 ? `-${machines[0].vmcode}` : ''
  return apiDownload(`/vending-stock/${type}/download?vmid=${vmid}`, `${name}${suffix}-${today()}.xlsx`)
}
