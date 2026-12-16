// Response of GET /recap-sales (rmd-api-cms dashboard.model.ts → salesRecap; v1 types/recapSales.d.ts).
export interface RecapSales {
  /** Human-readable ranges, e.g. "2026-11-01 sampai 2026-11-03". */
  time: { monthlySales: string; dailySales: string; weeklySales: string }
  /** Items sold. */
  count: { monthlySales: number; dailySales: number; weeklySales: number }
  /** Gross amount (settled transactions), in Rupiah. */
  total: { monthlySales: number; dailySales: number; weeklySales: number }
  /** Change vs. the same stretch of the previous period; missing on older backends. */
  growth?: { monthlySales: RecapSalesGrowth; dailySales: RecapSalesGrowth; weeklySales: RecapSalesGrowth }
}

export interface RecapSalesGrowth {
  /** Percent change, one decimal; 100 when the previous period had no sales. */
  percentage: number
  diff: number
  trend: 'up' | 'down' | 'flat'
  previousTotal: number
  /** Span compared against, e.g. "2026-10-01 00:00:00 sampai 2026-10-21 14:30:00". */
  previousPeriod?: string
}

/** GET /client/revenue-target (rmd-api-cms clientRevenueTarget.controller.ts → getTargetProgress). */
export interface RevenueTargetProgress {
  /** 0 when the client has set no target for the month. */
  target_amount: number
  current_revenue: number
  percentage_achieved: number
  remaining_gap: number
  month: number
  year: number
}

/** POST /client/revenue-target (setTarget): upserts the client's target for one month. */
export interface SaveRevenueTargetPayload {
  year: number
  month: number
  /** Whole rupiah. */
  target_amount: number
}

/** Sales lists in the Penjualan menu; same pages as v1's /vending-sales and /sales-digital. */
/**
 * 'instax-otp': Vending Sales plus the buyer's OTP phone number (v1 pages/instax-sales-otp);
 * 'membership': sales paid with a member card (v1 pages/vending-sales-membership).
 */
export type SalesChannel = 'vending' | 'digital' | 'instax-otp' | 'membership'

// Row of GET /vending-machines (rmd-api-cms vendingMachine.model.ts → filterByUser, `vm.*`). Only the fields the list uses.
/** Sales per machine in the chosen period, for two extra columns on the machine list. */
export interface MachineSalesSummary {
  loading: boolean
  /** By machine id. A machine without sales isn't in it; null when it couldn't be loaded. */
  byMachine: Map<number, { transactions: number; gross: number }> | null
}

export interface SalesMachine {
  id: number
  /** Machine code (vmcode), e.g. "VMENIG010". */
  code: string
  /** vm.name; v1 shows it as "Lokasi". */
  name: string | null
}

export interface SalesDateRange {
  /** YYYY-MM-DD */
  startDate?: string
  endDate?: string
}

/** Payment method filter accepted by GET /sales/:vmcode and GET /sales/download. */
export type SalePaymentType = '' | 'Tunai' | 'Non-tunai'

/** Filters of one machine's sales (v1 pages/vending-sales/[machine].vue). */
export interface SalesFilter extends SalesDateRange {
  /** Sent as productId=12,15 (rmd-api-cms accepts one id or a comma-separated list). */
  productIds?: number[]
  /** Payment method filter: empty = all, Tunai = cash, Non-tunai = cashless. */
  paymentType?: SalePaymentType
  /** Part of the product SKU. */
  sku?: string
  /** Slot (physical position) on the machine; exact match. */
  slot?: string
  /** Instax: also return / export the OTP phone number (withOtp=1). */
  withOtp?: boolean
}

/** What the item filter on the machine's sales page searches by. */
export type SalesItemFilterBy = 'product' | 'sku' | 'slot'

// Row of GET /sales/:vmcode (rmd-api-cms sales.model.ts → filterSales: product, s.*, slot, p.price, sku).
export interface SaleRecord {
  id: number
  order_id: string
  transaction_id: string | null
  /** Product display name. */
  product: string | null
  sku: string | null
  slot: number | string | null
  /** Product list price ("Harga SKU"). */
  price: number | string | null
  /** Amount actually paid ("Harga NETT"). */
  gross_amount: number | string | null
  payment_type: string | null
  /** "DD-MM-YYYY HH:mm:ss", already formatted by the backend. */
  transaction_time: string | null
  /** Instax: phone number the buyer verified by OTP; only sent with withOtp=1. */
  otp_phone_number?: string | null
}

/** Columns GET /sales/:vmcode can order by (sortBy). */
export type SaleSortKey = 'payment_type' | 'transaction_time'

// Entry of GET /sales/:vmcode/products: products with a settled sale on that machine, grouped by the
// name the sales table shows (display_name), so look-alike products are one option.
export interface SoldProduct {
  name: string
  /** All product ids sold under this name; picking the option filters by every one of them. */
  ids: number[]
  skus: string[]
}
