// Almost Expired Item (Figma 1097:27019, 1097:30280, 1097:30646, 1097:31104), mirroring v1 /diskon-kedaluarsa.

export interface AlmostExpiredMachine {
  id: number
  code: string
  location: string
}

/** A product expiring within 15 days (GET /discount-to-expiration/:vmcode). */
export interface AlmostExpiredItem {
  /** expired_setting row id (used by change-status). */
  id: number
  productId: number
  name: string
  internalName?: string
  photo?: string
  price: number
  /** The product's shelf life in days (description.expired): how many H-n discount steps it has. */
  expiredDays: number
  status: boolean
  /** Discount % for H-1 … H-expiredDays. */
  rules: number[]
}

export interface AlmostExpiredQuery {
  page: number
  itemPerPage: number
  search?: string
}

export interface AlmostExpiredPagination {
  page: number
  itemPerPage: number
  totalItem: number
  totalPage: number
}
