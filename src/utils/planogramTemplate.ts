// Helpers of Draft Planogram (v1 pages/kelola-vending/draft-planogram/[id].vue).
import type { PlanogramProductOption } from '@/types/planogram'
import type { TemplateProduct, TemplateSlotRow } from '@/types/planogramTemplate'

/** Highest values the API accepts (planogramTemplate.model.ts SLOT_MAX / CAPACITY_MAX). */
const SLOT_MAX = 100_000
const CAPACITY_MAX = 100_000

/** The client's catalogue in the shape the template screens use. */
export const toTemplateProduct = (product: PlanogramProductOption): TemplateProduct => ({
  id: product.id,
  name: product.display_name,
  sku: product.sku === '-' ? '' : product.sku,
  price: product.price,
  photo: product.photo,
})

/** Why each slot can't be saved yet, by row key; a row without an entry is fine. */
export function slotErrors(
  rows: readonly TemplateSlotRow[],
  products: ReadonlyMap<number, TemplateProduct>,
): Map<number, string> {
  const uses = new Map<number, number>()
  for (const { slot } of rows) if (slot) uses.set(slot, (uses.get(slot) ?? 0) + 1)

  const errors = new Map<number, string>()
  for (const row of rows) {
    const error = slotError(row, uses, products)
    if (error) errors.set(row.key, error)
  }
  return errors
}

function slotError(
  row: TemplateSlotRow,
  uses: ReadonlyMap<number, number>,
  products: ReadonlyMap<number, TemplateProduct>,
): string | null {
  if (!row.slot) return 'Nomor slot wajib diisi.'
  if (row.slot > SLOT_MAX) return 'Nomor slot terlalu besar.'
  if ((uses.get(row.slot) ?? 0) > 1) return `Slot ${row.slot} dipakai lebih dari sekali.`
  if (!row.product_id) return 'Produk belum dipilih.'
  if (products.get(row.product_id)?.deleted) return 'Produk sudah dihapus, pilih produk lain.'
  if (row.capacity === null) return 'Kapasitas wajib diisi.'
  if (row.capacity > CAPACITY_MAX) return 'Kapasitas terlalu besar.'
  return null
}
