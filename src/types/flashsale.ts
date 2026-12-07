// Flashsale campaigns (Figma "Atur Promo › Flashsale"; backend rmd-api-cms flashsaleCampaign.controller.ts).
// A campaign is a named schedule + discount for one machine; each of its items is one product. The backend
// keeps v1's per-product flashsale rows in step, so machines and CMS v1 see the same flashsale.
import type { Pagination } from './product'

export type FlashsaleStatus = 'scheduled' | 'suspended'

/** Row of GET /flashsale-campaigns/:vmcode (dates "YYYY-MM-DD", hours "HH:mm"). */
export interface FlashsaleCampaign {
  id: number
  vmcode: string
  name: string
  start_date: string
  end_date: string
  start_hour: string
  end_hour: string
  /** Indonesian day names in week order. */
  days: string[]
  /** Discount in %. */
  amount: number
  status: FlashsaleStatus
  item_count: number
}

/** Body of POST /flashsale-campaigns/:vmcode and PUT /flashsale-campaigns/:id. */
export interface FlashsaleCampaignInput {
  name: string
  start_date: string
  end_date: string
  start_hour: string
  end_hour: string
  days: string[]
  amount: number
}

/** Row of GET /flashsale-campaigns/:id/items. */
export interface FlashsaleCampaignItem {
  flashsale_id: number
  product_id: number
  name: string
  photo: string | null
  price: number
  /** The product price after the campaign's discount. */
  flashsale_price: number
}

export interface FlashsaleQuery {
  page: number
  itemPerPage: number
  search?: string
}

export interface FlashsaleCampaignListResponse {
  data: FlashsaleCampaign[]
  pagination: Pagination
}
