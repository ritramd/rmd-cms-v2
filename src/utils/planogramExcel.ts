// Planogram templates as Excel files, with v1's columns (utils/planogramExcel.ts), so files work in both.
// SheetJS is loaded on first use: it's large and most visits never touch a file.
import type { TemplateProduct, TemplateSlot, TemplateSlotRow, TemplateUpload } from '@/types/planogramTemplate'

const COLUMNS = {
  slot: 'Slot',
  sku: 'SKU',
  product: 'Nama Produk',
  capacity: 'Kapasitas',
  price: 'Harga',
  promo: 'Harga Promo',
} as const

const pad = (n: number) => String(n).padStart(2, '0')

/** "Planogram A" → "Template_Planogram_A_20261215.xlsx". */
function fileName(templateName: string): string {
  const today = new Date()
  const safe = templateName
    .replace(/[^\p{L}\p{N}_\- ]+/gu, '')
    .trim()
    .replace(/\s+/g, '_')
  return `Template_${safe || 'Planogram'}_${today.getFullYear()}${pad(today.getMonth() + 1)}${pad(today.getDate())}.xlsx`
}

/** Saves the slots as .xlsx, in slot order; products are looked up by id. */
export async function downloadPlanogramXlsx(
  rows: readonly (TemplateSlot | TemplateSlotRow)[],
  products: ReadonlyMap<number, TemplateProduct>,
  templateName: string,
): Promise<void> {
  const XLSX = await import('xlsx')
  const data = [...rows]
    .sort((a, b) => (a.slot ?? Infinity) - (b.slot ?? Infinity))
    .map((row) => {
      const product = row.product_id ? products.get(row.product_id) : undefined
      return {
        [COLUMNS.slot]: row.slot,
        [COLUMNS.sku]: product?.sku ?? '',
        [COLUMNS.product]: product?.name ?? '',
        [COLUMNS.capacity]: row.capacity,
        [COLUMNS.price]: product?.price ?? '',
        [COLUMNS.promo]: row.promo_price ?? 0,
      }
    })
  const sheet = XLSX.utils.json_to_sheet(data, { header: Object.values(COLUMNS) })
  sheet['!cols'] = [{ wch: 6 }, { wch: 18 }, { wch: 36 }, { wch: 10 }, { wch: 12 }, { wch: 12 }]
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, sheet, 'Planogram')
  XLSX.writeFile(book, fileName(templateName))
}

const normalize = (value: unknown) => String(value ?? '').trim().toLowerCase()

/**
 * Whole number in a cell: undefined when the cell is empty, null when it holds anything else. Text may have an
 * "Rp" prefix and thousands separators ("10.000"); decimals and "N/A" are refused, never guessed.
 */
function toInteger(value: unknown): number | null | undefined {
  if (typeof value === 'number') return Number.isSafeInteger(value) ? value : null
  const text = String(value ?? '')
    .replace(/^\s*rp\.?/i, '')
    .replace(/\s+/g, '')
  if (!text) return undefined
  if (/^\d+$/.test(text)) return Number(text)
  return /^\d{1,3}([.,]\d{3})+$/.test(text) ? Number(text.replace(/[.,]/g, '')) : null
}

/** Reads the first sheet. Rows that can't be used are explained in `errors` and left out of `slots`. */
export async function parsePlanogramXlsx(file: File, products: readonly TemplateProduct[]): Promise<TemplateUpload> {
  const result: TemplateUpload = { name: file.name.replace(/\.xlsx?$/i, ''), slots: [], errors: [] }
  const XLSX = await import('xlsx')

  let rows: (Record<string, unknown> & { __rowNum__?: number })[]
  try {
    const book = XLSX.read(await file.arrayBuffer(), { type: 'array' })
    rows = XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]], { defval: '' })
  } catch {
    result.errors.push('File tidak bisa dibaca. Pastikan formatnya Excel (.xlsx).')
    return result
  }

  // Headers are matched without regard to case and spaces around them.
  const headers = new Map(Object.keys(rows[0] ?? {}).map((header) => [normalize(header), header]))
  const missing = [COLUMNS.slot, COLUMNS.sku, COLUMNS.capacity].filter((column) => !headers.has(normalize(column)))
  if (missing.length) {
    result.errors.push(rows.length ? `Kolom ${missing.join(', ')} tidak ada di file.` : 'File tidak berisi slot.')
    return result
  }
  const cell = (row: Record<string, unknown>, column: string) => row[headers.get(normalize(column)) ?? '']

  const bySku = new Map<string, TemplateProduct>()
  for (const product of products) {
    const sku = normalize(product.sku)
    if (sku && !product.deleted && !bySku.has(sku)) bySku.set(sku, product)
  }

  const seen = new Set<number>()
  rows.forEach((row, i) => {
    const slot = toInteger(cell(row, COLUMNS.slot))
    const sku = String(cell(row, COLUMNS.sku) ?? '').trim()
    if (slot === undefined && !sku) return // an empty line

    const product = bySku.get(normalize(sku))
    const capacity = toInteger(cell(row, COLUMNS.capacity))
    const promo = toInteger(cell(row, COLUMNS.promo))
    // __rowNum__ is the row in the sheet from 0; blank rows are skipped, so the index alone would be off.
    const refuse = (reason: string) => result.errors.push(`Baris ${(row.__rowNum__ ?? i + 1) + 1}: ${reason}`)

    if (!slot) return refuse('nomor slot tidak valid')
    if (seen.has(slot)) return refuse(`slot ${slot} sudah ada di baris sebelumnya`)
    if (!product) return refuse(sku ? `SKU "${sku}" tidak ada di daftar produk` : 'SKU kosong')
    if (capacity === undefined || capacity === null) return refuse('kapasitas tidak valid')
    if (promo === null) return refuse('harga promo tidak valid')

    seen.add(slot)
    result.slots.push({ slot, product_id: product.id, capacity, promo_price: promo ?? 0 })
  })
  result.slots.sort((a, b) => a.slot - b.slot)
  return result
}
