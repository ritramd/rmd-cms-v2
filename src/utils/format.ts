export function formatRupiah(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return 'Rp 0'
  const num = typeof value === 'string' ? Number(value.replace(/[^0-9.-]+/g, '')) : Number(value)
  if (isNaN(num)) return 'Rp 0'
  return `Rp ${num.toLocaleString('id-ID')}`
}

/**
 * Formats a number with thousand separators for input fields (e.g. 30000 -> "30.000").
 * Returns empty string if value is 0, empty, null, or undefined.
 */
export function formatCurrencyInput(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return ''
  const num = typeof value === 'string' ? Number(value.replace(/[^0-9]/g, '')) : Number(value)
  if (isNaN(num) || num === 0) return ''
  return num.toLocaleString('id-ID')
}

/**
 * Parses a currency input string (e.g. "30.000" or "Rp 30.000") into a raw number (30000).
 */
export function parseCurrencyInput(value: string): number {
  const digits = value.replace(/[^0-9]/g, '')
  return digits ? parseInt(digits, 10) : 0
}

/**
 * Formats an ISO date range for captions, e.g. ("2026-11-01", "2026-11-03") → "1–3 Nov 2026".
 * Falls back to the raw input when either date can't be parsed.
 */
export function formatDateRange(start: string, end: string): string {
  const [a, b] = [new Date(`${start}T00:00:00`), new Date(`${end}T00:00:00`)]
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return `${start} – ${end}`
  const full = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
  if (a.getTime() === b.getTime()) return full.format(a)
  if (a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()) return `${a.getDate()}–${full.format(b)}`
  return `${full.format(a)} – ${full.format(b)}`
}

/** A date filter that may have one end only: "1–30 Apr 2026", "mulai 1 Apr 2026", "sampai 30 Apr 2026", or null. */
export function openDateRange(start: string, end: string): string | null {
  if (start && end) return formatDateRange(start, end)
  if (start) return `mulai ${formatDateRange(start, start)}`
  if (end) return `sampai ${formatDateRange(end, end)}`
  return null
}

/** Text of the active date filter on phones, e.g. "Filter: 1–30 Apr 2026"; null without dates. */
export function dateFilterLabel(start: string, end: string): string | null {
  const range = openDateRange(start, end)
  return range && `Filter: ${range}`
}

/** Short form used in compact labels, e.g. 150_000_000 → "Rp 150jt". */
export function formatRupiahCompact(value: number): string {
  const units: [number, string][] = [
    [1e12, 'T'],
    [1e9, 'M'],
    [1e6, 'jt'],
    [1e3, 'rb'],
  ]
  const [size, suffix] = units.find(([size]) => Math.abs(value) >= size) ?? [1, '']
  return `Rp ${(value / size).toLocaleString('id-ID', { maximumFractionDigits: 1 })}${suffix}`
}

/**
 * Formats a subscription end date (e.g. "2026-08-21") into Indonesian label:
 * "Berlaku s/d 21 Agu 2026" (matches Figma 1097:12689).
 */
export function formatSubscriptionDate(dateStr: string | null | undefined): string {
  if (!dateStr) return 'Tidak terbatas'
  const date = new Date(dateStr)
  if (Number.isNaN(date.getTime())) return `Berlaku s/d ${dateStr}`
  const formatted = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
  return `Berlaku s/d ${formatted}`
}

/**
 * Formats a date string (e.g. "2026-04-08 22:10" or ISO string) to full Indonesian format:
 * "Rabu, 8 April 2026, 22:10 WIB" (matches Figma 1097:28316).
 */
export function formatIndonesianDateTime(dateStr: string | null | undefined): string {
  if (!dateStr) return '-'
  // Normalize string: replace space with T if needed for valid Date parsing
  const normalized = dateStr.includes('T') ? dateStr : dateStr.replace(' ', 'T')
  const date = new Date(normalized)
  if (Number.isNaN(date.getTime())) return dateStr

  const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
  const monthNames = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ]

  const dayName = dayNames[date.getDay()]
  const day = date.getDate()
  const monthName = monthNames[date.getMonth()]
  const year = date.getFullYear()
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')

  return `${dayName}, ${day} ${monthName} ${year}, ${hours}:${minutes} WIB`
}

/**
 * A DATETIME the API sends as WIB wall-clock time, with or without a misleading "Z"
 * ("2026-07-26T18:02:01.000Z" means 18:02 WIB) → "26 Jul 2026, 18.02 WIB".
 */
export function formatWibDateTime(value: string | null | undefined): string {
  if (!value) return '-'
  const date = new Date(`${value.replace(' ', 'T').slice(0, 19)}+07:00`)
  if (Number.isNaN(date.getTime())) return value
  const text = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
  return `${text} WIB`
}

/** "YYYY-MM-DD HH:mm:ss" ↔ the datetime-local value "YYYY-MM-DDTHH:mm". */
export const toDateTimeInput = (value: string | null) => (value ? value.replace(' ', 'T').slice(0, 16) : '')
export const fromDateTimeInput = (value: string) => (value ? `${value.replace('T', ' ')}:00` : null)

/** 4.5 → "4,5°C" */
export function formatTemperature(celsius: number): string {
  return `${celsius.toLocaleString('id-ID', { maximumFractionDigits: 1 })}°C`
}
