// Tools › Test MID (v1 pages/tools/test-mid; rmd-api-cms testMid controller): a small QRIS test payment
// against a merchant's MID/TID on a payment gateway, then its settlement status.

export type TestMidProvider = 'midtrans' | 'nobu' | 'mandiri' | 'cimb_snap' | 'pospay'

export interface TestMidProviderOption {
  value: TestMidProvider
  label: string
  midPlaceholder: string
  tidPlaceholder: string
  hint: string
}

/** Body of POST /tools/test-mid/generate. */
export interface TestMidRequest {
  provider: TestMidProvider
  mid: string
  tid: string
  amount: number
}

/** data of a successful generate. */
export interface TestMidQr {
  provider: TestMidProvider
  mid: string
  tid: string
  amount: number
  orderId: string
  transactionId: string
  /** QRIS payload to render. */
  qr: string
  details?: unknown
}

/** data of POST /tools/test-mid/check. */
export interface TestMidSettlement {
  isSettlement: boolean
  transactionStatus: string | null
  details?: unknown
}

/** A gateway refusal, kept for the debug panel. */
export interface TestMidFailure {
  title: string
  message: string
  details: unknown
  at: string
}
