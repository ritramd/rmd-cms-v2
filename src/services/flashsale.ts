// v1: rmd-cms/pages/flashsale (kelola-[machine].vue, tambah-[machine].vue).
// Backend: rmd-api-cms flashsale.controller.ts and product.controller.ts findByVmcode.
import type { FlashsaleListResponse, FlashsaleQuery, FlashsaleSchedule } from '@/types/flashsale'
import type { Pagination, ProductRecord } from '@/types/product'
import { apiGet, apiSendJson } from './api'

function listParams(query: FlashsaleQuery): URLSearchParams {
  const params = new URLSearchParams({ page: String(query.page), itemPerPage: String(query.itemPerPage) })
  if (query.search) params.set('search', query.search)
  return params
}

function emptyPage(query: FlashsaleQuery): Pagination {
  return { page: query.page, itemPerPage: query.itemPerPage, totalItem: 0, totalPage: 1 }
}

/** A machine's flashsale products (GET /flashsale/:vmcode). 204 is an empty list. */
export async function fetchFlashsales(vmcode: string, query: FlashsaleQuery): Promise<FlashsaleListResponse> {
  const body = await apiGet<Partial<FlashsaleListResponse> | undefined>(
    `/flashsale/${encodeURIComponent(vmcode)}?${listParams(query)}`,
  )
  return {
    data: (body?.data ?? []).map((row) => ({ ...row, price: Number(row.price) || 0, amount: Number(row.amount) || 0 })),
    pagination: body?.pagination ?? emptyPage(query),
  }
}

/** Puts the chosen products on flashsale with one schedule (POST /flashsale/:vmcode). */
export async function createFlashsale(vmcode: string, schedule: FlashsaleSchedule, productIds: number[]): Promise<void> {
  await apiSendJson(`/flashsale/${encodeURIComponent(vmcode)}`, 'POST', {
    ...schedule,
    vmcode,
    product_id: productIds,
  })
}

/** Aktif = "scheduled", Non Aktif = "suspended" (PUT /flashsale). */
export async function updateFlashsaleStatus(id: number, active: boolean): Promise<void> {
  await apiSendJson('/flashsale', 'PUT', { id, status: active ? 'scheduled' : 'suspended' })
}

/** DELETE /flashsale with { id: [...] }. */
export async function deleteFlashsales(ids: number[]): Promise<void> {
  await apiSendJson('/flashsale', 'DELETE', { id: ids })
}

/** The machine's products, to choose from (GET /products/:vmcode). 204 is an empty list. */
export async function fetchMachineProducts(
  vmcode: string,
  query: FlashsaleQuery,
): Promise<{ data: ProductRecord[]; pagination: Pagination }> {
  const body = await apiGet<{ data?: ProductRecord[]; pagination?: Pagination } | undefined>(
    `/products/${encodeURIComponent(vmcode)}?${listParams(query)}`,
  )
  return { data: body?.data ?? [], pagination: body?.pagination ?? emptyPage(query) }
}
