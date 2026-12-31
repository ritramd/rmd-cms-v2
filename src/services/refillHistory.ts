// Refill History, same calls as v1 (pages/refill-history). The backend answers 403 for machines the account
// can't see.
import type { Pagination } from '@/types/product'
import type { RefillFilter, RefillRecord } from '@/types/refillHistory'
import { apiDownload, apiGet } from './api'

function refillParams(filter: RefillFilter): URLSearchParams {
  const params = new URLSearchParams()
  if (filter.startDate) params.set('startDate', filter.startDate)
  if (filter.endDate) params.set('endDate', filter.endDate)
  if (filter.search) params.set('search', filter.search)
  if (filter.searchBy) params.set('searchBy', filter.searchBy)
  if (filter.sortBy) params.set('sortBy', filter.sortBy)
  if (filter.sortOrder) params.set('sortOrder', filter.sortOrder)
  return params
}

export async function fetchRefillHistory(
  code: string,
  query: RefillFilter & { page: number; itemPerPage: number },
): Promise<{ data: RefillRecord[]; pagination: Pagination }> {
  const params = refillParams(query)
  params.set('page', String(query.page))
  params.set('itemPerPage', String(query.itemPerPage))
  const body = await apiGet<{ data?: RefillRecord[]; pagination?: Pagination } | undefined>(
    `/refill-history/${encodeURIComponent(code)}?${params}`,
  )
  return {
    data: body?.data ?? [],
    pagination: body?.pagination ?? { page: 1, itemPerPage: query.itemPerPage, totalItem: 0, totalPage: 1 },
  }
}

export function downloadRefillHistory(code: string, filter: RefillFilter): Promise<void> {
  const params = refillParams(filter)
  params.set('vmcode', code)
  return apiDownload(`/refill-history/download?${params}`, `log-refill-vending-${code}.xlsx`)
}
