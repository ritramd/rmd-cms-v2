// Helpers of the Rekap Penjualan page, as v1 utils/salesRecap.ts.
import type { RecapTab, SalesRecapGroupBy } from '@/types/salesRecap'

export const RECAP_TABS: { id: RecapTab; label: string; description: string }[] = [
  { id: 'period', label: 'Per Periode', description: 'Tren harian, bulanan, tahunan' },
  { id: 'product', label: 'Per Produk', description: 'Produk paling laku' },
  { id: 'machine', label: 'Per Mesin', description: 'Performa tiap mesin' },
]

/** `minDays`: a shorter range has too few periods to compare, so choosing the group widens it. */
export const RECAP_GROUPS: Record<SalesRecapGroupBy, { label: string; unit: string; minDays: number }> = {
  day: { label: 'Harian', unit: 'hari', minDays: 0 },
  month: { label: 'Bulanan', unit: 'bulan', minDays: 60 },
  year: { label: 'Tahunan', unit: 'tahun', minDays: 732 },
}

const toYmd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Date in Jakarta as YYYY-MM-DD, whatever the device's time zone; wibDate(-6) is six days ago. */
export function wibDate(offsetDays = 0): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(Date.now() + offsetDays * 86_400_000)
}

/** v1 defaults: this month by day, this year by month, the last five years by year. */
export function defaultRecapRange(groupBy: SalesRecapGroupBy): [string, string] {
  const today = new Date()
  if (groupBy === 'day') return [toYmd(new Date(today.getFullYear(), today.getMonth(), 1)), toYmd(today)]
  if (groupBy === 'month') return [toYmd(new Date(today.getFullYear(), 0, 1)), toYmd(today)]
  return [toYmd(new Date(today.getFullYear() - 4, 0, 1)), toYmd(today)]
}

const localDay = (daysFromToday: number) => {
  const today = new Date()
  return toYmd(new Date(today.getFullYear(), today.getMonth(), today.getDate() + daysFromToday))
}
const localMonthDay = (monthsFromNow: number, day: number) => {
  const today = new Date()
  return toYmd(new Date(today.getFullYear(), today.getMonth() + monthsFromNow, day))
}

/** Ranges offered as one click; computed when used, so a page left open overnight stays right. */
export const RECAP_PRESETS: { key: string; label: string; range: () => [string, string] }[] = [
  { key: 'today', label: 'Hari ini', range: () => [localDay(0), localDay(0)] },
  { key: 'yesterday', label: 'Kemarin', range: () => [localDay(-1), localDay(-1)] },
  { key: '7d', label: '7 hari', range: () => [localDay(-6), localDay(0)] },
  { key: '30d', label: '30 hari', range: () => [localDay(-29), localDay(0)] },
  { key: 'thisMonth', label: 'Bulan ini', range: () => defaultRecapRange('day') },
  // Day 0 is the last day of the month before.
  { key: 'lastMonth', label: 'Bulan lalu', range: () => [localMonthDay(-1, 1), localMonthDay(0, 0)] },
  { key: 'thisYear', label: 'Tahun ini', range: () => defaultRecapRange('month') },
]

/** A real calendar date as YYYY-MM-DD (the URL can hold anything). */
export const isRecapDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && shiftRecapDate(value, 0) === value

/** Days from start to end, as the API counts them: 0 for a single day. */
export const recapRangeDays = (startDate: string, endDate: string) =>
  Math.round((Date.parse(endDate) - Date.parse(startDate)) / 86_400_000)

/** The date `days` later (earlier when negative), or '' for a date that doesn't exist. */
export function shiftRecapDate(date: string, days: number): string {
  const time = Date.parse(date) + days * 86_400_000
  return Number.isNaN(time) ? '' : new Date(time).toISOString().slice(0, 10)
}

/** "2026-11-03" → "Sel, 03 Nov 2026"; "2026-11" → "November 2026"; years as they are (v1 formatPeriod). */
export function formatRecapPeriod(period: string, groupBy: SalesRecapGroupBy): string {
  if (groupBy === 'day') {
    return new Date(`${period}T00:00:00`).toLocaleDateString('id-ID', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  }
  if (groupBy === 'month') {
    return new Date(`${period}-01T00:00:00`).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
  }
  return period
}

/** Axis label: "3 Nov", "Nov 26", "2026". */
export function formatRecapPeriodShort(period: string, groupBy: SalesRecapGroupBy): string {
  if (groupBy === 'day') {
    return new Date(`${period}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
  }
  if (groupBy === 'month') {
    return new Date(`${period}-01T00:00:00`).toLocaleDateString('id-ID', { month: 'short', year: '2-digit' })
  }
  return period
}

export const formatCount = (n: number) => Number(n || 0).toLocaleString('id-ID')

/** Part of a total in percent; 0 when there is no total. */
export const recapPercent = (part: number, total: number) => (total ? (part / total) * 100 : 0)

/** "7,5%" below ten, "75%" above. */
export const formatRecapPercent = (percent: number) =>
  `${percent.toLocaleString('id-ID', { maximumFractionDigits: percent < 10 ? 1 : 0 })}%`
