// Flashsale campaigns: rmd-api-cms flashsaleCampaign.controller.ts (CMS v2). CMS v1 keeps using /flashsale;
// both work on the same flashsale rows. Products to choose from: product.controller.ts findByVmcode.
import type {
  FlashsaleCampaign,
  FlashsaleCampaignInput,
  FlashsaleCampaignItem,
  FlashsaleCampaignListResponse,
  FlashsaleQuery,
} from '@/types/flashsale'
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

/** A machine's campaigns (GET /flashsale-campaigns/:vmcode). v1 flashsales come back grouped into campaigns. */
export async function fetchCampaigns(vmcode: string, query: FlashsaleQuery): Promise<FlashsaleCampaignListResponse> {
  const body = await apiGet<Partial<FlashsaleCampaignListResponse> | undefined>(
    `/flashsale-campaigns/${encodeURIComponent(vmcode)}?${listParams(query)}`,
  )
  return { data: body?.data ?? [], pagination: body?.pagination ?? emptyPage(query) }
}

export async function createCampaign(vmcode: string, input: FlashsaleCampaignInput): Promise<FlashsaleCampaign> {
  const body = await apiSendJson<{ data: FlashsaleCampaign }>(`/flashsale-campaigns/${encodeURIComponent(vmcode)}`, 'POST', input)
  return body.data
}

export async function updateCampaign(id: number, input: FlashsaleCampaignInput): Promise<FlashsaleCampaign> {
  const body = await apiSendJson<{ data: FlashsaleCampaign }>(`/flashsale-campaigns/${id}`, 'PUT', input)
  return body.data
}

/** Aktif = "scheduled", Non Aktif = "suspended"; applies to every item of the campaign. */
export async function setCampaignStatus(id: number, active: boolean): Promise<FlashsaleCampaign> {
  const body = await apiSendJson<{ data: FlashsaleCampaign }>(`/flashsale-campaigns/${id}/status`, 'PUT', { active })
  return body.data
}

/** Deletes the campaigns with all their items. */
export async function deleteCampaigns(ids: number[]): Promise<void> {
  await apiSendJson('/flashsale-campaigns', 'DELETE', { ids })
}

export async function fetchCampaignItems(id: number, search?: string): Promise<FlashsaleCampaignItem[]> {
  const params = search ? `?${new URLSearchParams({ search })}` : ''
  const body = await apiGet<{ data?: FlashsaleCampaignItem[] } | undefined>(`/flashsale-campaigns/${id}/items${params}`)
  return (body?.data ?? []).map((item) => ({ ...item, price: Number(item.price) || 0, flashsale_price: Number(item.flashsale_price) || 0 }))
}

/** Adds products to the campaign; ones already in it are skipped by the backend. */
export async function addCampaignItems(id: number, productIds: number[]): Promise<{ added: number; skipped: number }> {
  const body = await apiSendJson<{ data: { added: number; skipped: number } }>(`/flashsale-campaigns/${id}/items`, 'POST', {
    product_id: productIds,
  })
  return body.data
}

export async function removeCampaignItems(id: number, flashsaleIds: number[]): Promise<void> {
  await apiSendJson(`/flashsale-campaigns/${id}/items`, 'DELETE', { flashsale_ids: flashsaleIds })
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
