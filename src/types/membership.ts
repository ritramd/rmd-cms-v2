// Membership (v1 pages/membership, membership-redeem, vending-sales-membership; rmd-api-cms
// membership.controller.ts / membership.model.ts, sales.controller.ts getMembershipSalesByMachine).

/** Row of GET /membership/list (table membership). */
export interface Member {
  id: number
  nomor_nfc: string | null
  nik: string | null
  nama: string | null
  /** Purchases allowed per period. */
  limit: number | null
  /** Purchases left. */
  sisa: number | null
  keterangan: string | null
  /** Owner (client) user id. */
  user_id: number | null
  created_at: string | null
}

/** Body of POST /membership and PUT /membership/:id. */
export interface MemberPayload {
  nomor_nfc: string | null
  nik: string | null
  nama: string | null
  limit: number | null
  sisa: number | null
  keterangan: string | null
  /** Owner user id (v1 resolveOwnerId). */
  user_id: number
}

/** Values of the add / edit member form; `ownerId` 0 = default owner. */
export interface MemberFormValues {
  nomor_nfc: string
  nik: string
  nama: string
  limit: number | null
  sisa: number | null
  keterangan: string
  ownerId: number
}

/** Main client from GET /clients (owner picker for dev / ops-sv). */
export interface ClientOption {
  id: number
  name: string
  email: string
}

/** Result of POST /membership/upload. */
export interface MemberUploadSummary {
  inserted: number
  updated: number
  skipped: number
}

/** Row of GET /membership-redeem/:unique_identifier. */
export interface MemberRedeem {
  product: string | null
  vending: string | null
  vmcode: string | null
  transaction_time: string | null
}

/** Row of GET /sales-membership/:vmcode. */
export interface MemberSale {
  id: number
  transaction_id: string | null
  product: string | null
  /** Member card number. */
  nomor_nfc: string | null
  slot: number | string | null
  actions: { quantity?: number } | null
  price: number | string | null
  gross_amount: number | string | null
  payment_type: string | null
  transaction_time: string | null
}

export type MemberPaymentType = '' | 'Tunai' | 'Non-tunai'

export interface MemberSalesFilter {
  /** YYYY-MM-DD */
  startDate?: string
  endDate?: string
  paymentType?: MemberPaymentType
  /** Sent comma-separated (the backend accepts a list). */
  productIds?: number[]
}
