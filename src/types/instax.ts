// Client Custom › Fujifilm Instax (v1 pages/custom-instax, pages/instax-otp-number;
// rmd-api-cms instaxCustomConfig.controller.ts, instaxOtp.controller.ts / instaxOtp.model.ts).

/** Text the machine shows during the consent → OTP → QR flow (v1 InstaxCopyConfig). */
export interface InstaxCopy {
  consentTitle: string
  consentMessage: string
  consentAgreeLabel: string
  otpTitle: string
  otpSubtitle: string
  otpPhoneLabel: string
  otpVerifyTitle: string
  otpVerifySubtitle: string
  otpWrongCodeMessage: string
  limitBlockedTitle: string
  limitBlockedMessage: string
  qrLoadingMessage: string
  qrErrorMessage: string
}

export type InstaxCopyKey = keyof InstaxCopy

/** How one text is edited on the Custom Instax form; `limit` is v1's copyCharacterLimits. */
export interface InstaxCopyFieldSpec {
  key: InstaxCopyKey
  label: string
  limit: number
  /** Textarea rows; a one-line input when absent. */
  rows?: number
  required?: boolean
  /** Spans both columns. */
  wide?: boolean
}

/** Purchase limit of one product: at most `max_quantity` per rolling `period_days`. */
export interface InstaxProductRule {
  product_id: number
  max_quantity: number
  period_days: number
}

/** GET / PUT /custom-instax/config. */
export interface InstaxConfig {
  is_active: boolean
  /** Default limit for newly added products. */
  max_quantity: number
  period_days: number
  apply_scope: string
  /** "YYYY-MM-DD HH:mm:ss" or null (no bound). */
  start_at: string | null
  end_at: string | null
  product_ids: number[]
  product_rules: InstaxProductRule[]
  copy: InstaxCopy
}

/** Product of the Instax ownership (GET /products/list-product?candidate_parent_id=340). */
export interface InstaxProduct {
  id: number
  name: string | null
  display_name: string | null
  sku: string | null
  price: number | string | null
  photo: string | null
}

export type InstaxTransactionStatus = 'settlement' | 'refund' | 'pending'

export interface InstaxOtpTransaction {
  transactionId: string
  status: InstaxTransactionStatus
  transactionTime: string | null
}

/** Row of GET /instax/otp-numbers. */
export interface InstaxOtp {
  id: number
  customer_id: number
  phone_number: string | null
  otp: string
  /** 1 once used for a purchase. */
  redeemed: number
  registration_id: string | null
  created_at: string | null
  updated_at: string | null
  transactions: InstaxOtpTransaction[]
}

/** '' = all. */
export type InstaxRedeemedFilter = '' | '0' | '1'

export interface InstaxOtpFilter {
  /** YYYY-MM-DD */
  startDate?: string
  endDate?: string
  search?: string
  redeemed?: InstaxRedeemedFilter
}
