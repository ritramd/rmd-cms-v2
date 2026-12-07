// Flashsale (v1: rmd-cms/pages/flashsale; backend: rmd-api-cms flashsale.controller.ts / flashsale.model.ts).
// A flashsale row is one product of one machine with its own schedule and discount.
import type { Pagination } from './product'

export type FlashsaleStatus = 'scheduled' | 'suspended'

/** Row of GET /flashsale/:vmcode (dates "YYYY-MM-DD", hours "HH:mm", days "Senin, Selasa"). */
export interface FlashsaleItem {
  id: number
  vmcode: string
  product_id: number
  /** Discount in %. */
  amount: number
  start_date: string
  end_date: string
  start_hour: string
  end_hour: string
  status: FlashsaleStatus
  days: string
  product: string
  price: number
  photo: string | null
}

/** The schedule and discount of POST /flashsale/:vmcode; applied to every chosen product. */
export interface FlashsaleSchedule {
  start_date: string
  end_date: string
  start_hour: string
  end_hour: string
  days: string[]
  amount: number
}

export interface FlashsaleQuery {
  page: number
  itemPerPage: number
  search?: string
}

export interface FlashsaleListResponse {
  data: FlashsaleItem[]
  pagination: Pagination
}
