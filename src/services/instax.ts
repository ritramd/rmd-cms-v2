// Client Custom › Fujifilm Instax, same calls as v1 (pages/custom-instax, pages/instax-otp-number).
// The backend answers 403 unless the account has the instax sub role.
import type { InstaxConfig, InstaxOtp, InstaxOtpFilter, InstaxProduct } from '@/types/instax'
import type { Pagination } from '@/types/product'
import { apiDownload, apiGet, apiSendJson } from './api'

/** v1 hard-codes the Instax product owner (user 340) for the product picker. */
export const INSTAX_OWNERSHIP_ID = 340

/** The saved config, possibly partial (normalizeInstaxConfig fills in v1's defaults). */
export async function fetchInstaxConfig(): Promise<Partial<InstaxConfig> | null> {
  const body = await apiGet<{ data?: Partial<InstaxConfig> } | undefined>('/custom-instax/config')
  return body?.data ?? null
}

export async function saveInstaxConfig(config: InstaxConfig): Promise<void> {
  await apiSendJson<unknown>('/custom-instax/config', 'PUT', config)
}

/** Every product of the Instax ownership (itemPerPage=0 = no paging, as v1). */
export async function fetchInstaxProducts(): Promise<InstaxProduct[]> {
  const params = new URLSearchParams({ candidate_parent_id: String(INSTAX_OWNERSHIP_ID), itemPerPage: '0' })
  const body = await apiGet<{ data?: InstaxProduct[] } | undefined>(`/products/list-product?${params}`)
  return body?.data ?? []
}

function otpParams(filter: InstaxOtpFilter): URLSearchParams {
  const params = new URLSearchParams()
  if (filter.startDate) params.set('startDate', filter.startDate)
  if (filter.endDate) params.set('endDate', filter.endDate)
  if (filter.search) params.set('search', filter.search)
  if (filter.redeemed) params.set('redeemed', filter.redeemed)
  return params
}

export async function fetchInstaxOtps(
  query: InstaxOtpFilter & { page: number; itemPerPage: number },
): Promise<{ data: InstaxOtp[]; pagination: Pagination }> {
  const params = otpParams(query)
  params.set('page', String(query.page))
  params.set('itemPerPage', String(query.itemPerPage))
  const body = await apiGet<{ data?: InstaxOtp[]; pagination?: Pagination } | undefined>(`/instax/otp-numbers?${params}`)
  return {
    data: body?.data ?? [],
    pagination: body?.pagination ?? { page: 1, itemPerPage: query.itemPerPage, totalItem: 0, totalPage: 1 },
  }
}

export function downloadInstaxOtps(filter: InstaxOtpFilter): Promise<void> {
  const today = new Date().toLocaleDateString('sv-SE')
  return apiDownload(`/instax/otp-numbers/download?${otpParams(filter)}`, `instax-otp-number-${today}.xlsx`)
}
