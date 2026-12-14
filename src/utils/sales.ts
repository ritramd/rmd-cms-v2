// How a sale's values are shown, in the table and in the phone cards.
import { formatRupiah } from '@/utils/format'

/** "Rp 18.000", or "-" when the amount is missing. */
export const formatSaleAmount = (value: number | string | null) =>
  value === null || value === '' || Number.isNaN(Number(value)) ? '-' : formatRupiah(Number(value))

/**
 * Backend sends "DD-MM-YYYY HH:mm:ss" in machine local time (WIB); the design shows "12-05-2025," and
 * "12:50 WIB", on two lines in the table.
 */
export function formatSaleTime(value: string | null): [string, string] {
  const match = value?.match(/^(\d{2}-\d{2}-\d{4}) (\d{2}:\d{2})/)
  return match ? [`${match[1]},`, `${match[2]} WIB`] : [value ?? '-', '']
}
