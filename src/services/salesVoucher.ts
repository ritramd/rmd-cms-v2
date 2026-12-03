// Voucher Promo Mesin, same calls as v1 (pages/sales-voucher, sales-voucher-usages).
import type { Pagination } from '@/types/product'
import type {
  MineClient,
  NewVoucherPayload,
  SalesVoucher,
  VoucherBulkResult,
  VoucherFilter,
  VoucherUsage,
} from '@/types/salesVoucher'
import { apiDelete, apiDownload, apiGet, apiSendForm, apiSendJson } from './api'
import { getSession } from './auth'

const emptyPage = (itemPerPage: number): Pagination => ({ page: 1, itemPerPage, totalItem: 0, totalPage: 1 })

function voucherParams(filter: VoucherFilter): URLSearchParams {
  const params = new URLSearchParams()
  if (filter.search) params.set('search', filter.search)
  if (filter.isActive) params.set('isActive', filter.isActive)
  if (filter.ownerUserId) params.set('ownerUserId', String(filter.ownerUserId))
  return params
}

/** Owner of new vouchers for non-dev accounts: the main client (v1 autoOwnerUserId). */
export function defaultVoucherOwner(): number {
  const user = getSession()
  if (!user) return 0
  return user.parentId === 1 || !user.parentId ? user.id : user.parentId
}

/** Main clients the account manages (GET /client/mine; Pro / Priority). */
export async function fetchMineClients(): Promise<MineClient[]> {
  const body = await apiGet<{ data?: MineClient[] } | undefined>('/client/mine')
  return body?.data ?? []
}

export async function fetchVouchers(
  query: VoucherFilter & { page: number; itemPerPage: number },
): Promise<{ data: SalesVoucher[]; pagination: Pagination }> {
  const params = voucherParams(query)
  params.set('page', String(query.page))
  params.set('itemPerPage', String(query.itemPerPage))
  const body = await apiGet<{ data?: SalesVoucher[]; pagination?: Pagination } | undefined>(`/sales-vouchers?${params}`)
  return { data: body?.data ?? [], pagination: body?.pagination ?? emptyPage(query.itemPerPage) }
}

export async function fetchVoucher(id: number): Promise<SalesVoucher | null> {
  const body = await apiGet<{ data?: SalesVoucher } | undefined>(`/sales-vouchers/${id}`)
  return body?.data ?? null
}

/** Returns the created voucher (its code may be generated). */
export async function createVoucher(payload: NewVoucherPayload): Promise<SalesVoucher | null> {
  const body = await apiSendJson<{ data?: SalesVoucher }>('/sales-vouchers', 'POST', payload)
  return body?.data ?? null
}

export async function setVoucherActive(id: number, isActive: boolean): Promise<void> {
  await apiSendJson<unknown>(`/sales-vouchers/${id}/status`, 'PUT', { isActive })
}

export async function deleteVoucher(id: number): Promise<void> {
  await apiDelete<unknown>(`/sales-vouchers/${id}`)
}

export function downloadVouchers(filter: VoucherFilter): Promise<void> {
  return apiDownload(`/sales-vouchers/download?${voucherParams(filter)}`, 'voucher-sales-export.xlsx')
}

export function downloadVoucherTemplate(): Promise<void> {
  return apiDownload('/sales-vouchers/template', 'sales_voucher_template.xlsx')
}

export async function uploadVouchers(file: File, ownerUserId: number): Promise<VoucherBulkResult> {
  const form = new FormData()
  form.append('file', file)
  form.append('ownerUserId', String(ownerUserId))
  const body = await apiSendForm<{ data?: VoucherBulkResult['summary']; rows?: VoucherBulkResult['rows'] }>(
    '/sales-vouchers/bulk-upload',
    'POST',
    form,
  )
  return { summary: body?.data ?? { created: 0, failed: 0, total: 0 }, rows: body?.rows ?? [] }
}

export async function fetchVoucherUsages(query: {
  page: number
  itemPerPage: number
  search?: string
  ownerUserId?: number
}): Promise<{ data: VoucherUsage[]; pagination: Pagination }> {
  const params = voucherParams(query)
  params.set('page', String(query.page))
  params.set('itemPerPage', String(query.itemPerPage))
  const body = await apiGet<{ data?: VoucherUsage[]; pagination?: Pagination } | undefined>(
    `/sales-vouchers/usages?${params}`,
  )
  return { data: body?.data ?? [], pagination: body?.pagination ?? emptyPage(query.itemPerPage) }
}
