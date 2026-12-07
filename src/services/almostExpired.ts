// v1: rmd-cms/pages/diskon-kedaluarsa (index.vue, [machine].vue, components/diskon-kedaluarsa/modal-edit.vue).
// Backend: rmd-api-cms discountToExpiration.controllerr.ts / discountToExpiration.model.ts.
import { storageUrl } from '@/config/env'
import type {
  AlmostExpiredItem,
  AlmostExpiredMachine,
  AlmostExpiredPagination,
  AlmostExpiredQuery,
} from '@/types/almostExpired'
import { apiGet, apiSendJson } from './api'

interface RawMachine {
  id: number
  code: string
  name?: string | null
}

interface RawExpiredProduct {
  id: number
  product_id: number
  rules: (number | string | null)[] | null
  status: number
  name: string
  photo: string | null
  price: number | string
  description: { expired?: number | string; internal_name?: string } | string | null
}

function listParams(query: AlmostExpiredQuery): URLSearchParams {
  const params = new URLSearchParams({ page: String(query.page), itemPerPage: String(query.itemPerPage) })
  if (query.search) params.set('search', query.search)
  return params
}

function emptyPage(query: AlmostExpiredQuery): AlmostExpiredPagination {
  return { page: query.page, itemPerPage: query.itemPerPage, totalItem: 0, totalPage: 1 }
}

/** The user's machines (GET /vending-machines, as v1's list). */
export async function fetchAlmostExpiredMachines(
  query: AlmostExpiredQuery,
): Promise<{ data: AlmostExpiredMachine[]; pagination: AlmostExpiredPagination }> {
  const body = await apiGet<{ data?: RawMachine[]; pagination?: AlmostExpiredPagination } | undefined>(
    `/vending-machines?${listParams(query)}`,
  )
  return {
    data: (body?.data ?? []).map((m) => ({ id: m.id, code: m.code, location: m.name || '-' })),
    pagination: body?.pagination ?? emptyPage(query),
  }
}

/** Products of a machine that expire within 15 days, with their discount rules. 204 is an empty list. */
export async function fetchAlmostExpiredItems(
  machineCode: string,
  query: AlmostExpiredQuery,
): Promise<{ data: AlmostExpiredItem[]; pagination: AlmostExpiredPagination }> {
  const body = await apiGet<{ data?: RawExpiredProduct[] | null; pagination?: AlmostExpiredPagination } | undefined>(
    `/discount-to-expiration/${encodeURIComponent(machineCode)}?${listParams(query)}`,
  )
  const data = (body?.data ?? []).map((row): AlmostExpiredItem => {
    const description = typeof row.description === 'object' && row.description ? row.description : {}
    const expiredDays = Number(description.expired) || 0
    return {
      id: row.id,
      productId: row.product_id,
      name: row.name,
      internalName: description.internal_name,
      photo: storageUrl(row.photo) ?? undefined,
      price: Number(row.price) || 0,
      expiredDays,
      status: Number(row.status) === 1,
      rules: Array.from({ length: expiredDays }, (_, i) => Number(row.rules?.[i]) || 0),
    }
  })
  return { data, pagination: body?.pagination ?? emptyPage(query) }
}

/** Discount % for each day before expiry (index 0 = H-1), per product (POST /discount-to-expiration). */
export async function saveAlmostExpiredRules(vmcode: string, productId: number, rules: number[]): Promise<void> {
  await apiSendJson('/discount-to-expiration', 'POST', { vmcode, product_id: productId, rules })
}

export async function toggleAlmostExpiredStatus(id: number, machineCode: string, active: boolean): Promise<void> {
  await apiSendJson(`/discount-to-expiration/${encodeURIComponent(machineCode)}/change-status`, 'PUT', {
    id,
    status: active ? 1 : 0,
  })
}
