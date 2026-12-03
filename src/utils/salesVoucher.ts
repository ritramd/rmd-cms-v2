// Display helpers of the Voucher Promo Mesin pages (v1 pages/sales-voucher).
import type { SalesVoucher } from '@/types/salesVoucher'
import { formatRupiah, formatWibDateTime } from '@/utils/format'

/** "Rp 5.000" or "10% (maks Rp 20.000)". */
export function voucherDiscountText(v: Pick<SalesVoucher, 'discount_type' | 'discount_value' | 'max_discount_amount'>): string {
  if (v.discount_type === 'fixed_amount') return formatRupiah(Number(v.discount_value))
  return `${Number(v.discount_value)}% (maks ${formatRupiah(Number(v.max_discount_amount ?? 0))})`
}

export const isVoucherActive = (v: Pick<SalesVoucher, 'is_active'>) => Boolean(Number(v.is_active))

/** No end date means the voucher never expires. */
export const voucherUntilText = (value: string | null) => (value ? formatWibDateTime(value) : 'Tanpa batas')
