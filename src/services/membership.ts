// Membership, same calls as v1 (pages/membership, membership-redeem, vending-sales-membership).
// The member endpoints need a Pro or Priority package; the backend answers 403 otherwise.
import { getSession } from './auth'
import type {
  ClientOption,
  Member,
  MemberPayload,
  MemberRedeem,
  MemberSale,
  MemberSalesFilter,
  MemberUploadSummary,
} from '@/types/membership'
import type { Pagination } from '@/types/product'
import { apiDelete, apiDownload, apiGet, apiSendForm, apiSendJson } from './api'

const emptyPage = (itemPerPage: number): Pagination => ({ page: 1, itemPerPage, totalItem: 0, totalPage: 1 })

export async function fetchMembers(query: {
  page: number
  itemPerPage: number
  search?: string
  /** dev / ops-sv: another client's members. */
  clientId?: number
}): Promise<{ data: Member[]; pagination: Pagination }> {
  const params = new URLSearchParams({ page: String(query.page), itemPerPage: String(query.itemPerPage) })
  if (query.search) params.set('search', query.search)
  if (query.clientId) params.set('candidate_parent_id', String(query.clientId))
  const body = await apiGet<{ data?: Member[]; pagination?: Pagination } | undefined>(`/membership/list?${params}`)
  return { data: body?.data ?? [], pagination: body?.pagination ?? emptyPage(query.itemPerPage) }
}

/** Main clients (GET /clients), for picking a member's owner. */
export async function fetchClientOptions(): Promise<ClientOption[]> {
  const body = await apiGet<{ data?: ClientOption[] } | undefined>('/clients')
  return body?.data ?? []
}

/** Owner of a new or edited member: the picked client, else the account's main client (v1 resolveOwnerId). */
export function resolveMemberOwner(pickedId: number): number {
  if (pickedId) return pickedId
  const user = getSession()
  if (!user) return 0
  return user.parentId === 1 || !user.parentId ? user.id : user.parentId
}

export async function addMember(payload: MemberPayload): Promise<void> {
  await apiSendJson<unknown>('/membership', 'POST', payload)
}

export async function updateMember(id: number, payload: MemberPayload): Promise<void> {
  await apiSendJson<unknown>(`/membership/${id}`, 'PUT', payload)
}

/** Deactivates the card (soft delete). */
export async function deactivateMember(id: number): Promise<void> {
  await apiDelete<unknown>(`/membership/${id}`)
}

/** Mass insert from an .xls/.xlsx with a "Nomor Kartu" column. */
export async function uploadMembers(file: File, ownerId: number): Promise<MemberUploadSummary> {
  const form = new FormData()
  form.append('user_id', String(ownerId))
  form.append('file', file)
  const body = await apiSendForm<{ summary?: Partial<MemberUploadSummary> }>('/membership/upload', 'POST', form)
  return {
    inserted: Number(body?.summary?.inserted ?? 0),
    updated: Number(body?.summary?.updated ?? 0),
    skipped: Number(body?.summary?.skipped ?? 0),
  }
}

export function downloadMemberTemplate(): Promise<void> {
  return apiDownload('/membership/template/download', 'membership_template.xlsx')
}

/** Purchases made with a member card (GET /membership-redeem/:id); 204 → none. */
export async function fetchMemberRedeems(identifier: string): Promise<MemberRedeem[]> {
  const body = await apiGet<{ data?: MemberRedeem[] } | undefined>(
    `/membership-redeem/${encodeURIComponent(identifier)}`,
  )
  return body?.data ?? []
}

function salesParams(filter: MemberSalesFilter): URLSearchParams {
  const params = new URLSearchParams()
  if (filter.startDate) params.set('startDate', filter.startDate)
  if (filter.endDate) params.set('endDate', filter.endDate)
  if (filter.paymentType) params.set('paymentType', filter.paymentType)
  if (filter.productIds?.length) params.set('productId', filter.productIds.join(','))
  return params
}

/** Settled member sales of one machine (GET /sales-membership/:vmcode); 204 → empty page. */
export async function fetchMemberSales(
  code: string,
  query: MemberSalesFilter & { page: number; itemPerPage: number },
): Promise<{ data: MemberSale[]; pagination: Pagination }> {
  const params = salesParams(query)
  params.set('page', String(query.page))
  params.set('itemPerPage', String(query.itemPerPage))
  const body = await apiGet<{ data?: MemberSale[]; pagination?: Pagination } | undefined>(
    `/sales-membership/${encodeURIComponent(code)}?${params}`,
  )
  return { data: body?.data ?? [], pagination: body?.pagination ?? emptyPage(query.itemPerPage) }
}

/** One machine's member sales as .xlsx (GET /sales/membership/download?machines=<code>). */
export function downloadMemberSales(code: string, filter: MemberSalesFilter): Promise<void> {
  const params = salesParams(filter)
  params.set('machines', code)
  const today = new Date().toLocaleDateString('sv-SE')
  return apiDownload(`/sales/membership/download?${params}`, `vending-sales-membership-${code}-${today}.xlsx`)
}
