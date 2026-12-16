// Helpers of Draft Planogram (v1 pages/kelola-vending/draft-planogram and utils/planogramTemplate.ts).
import type { KelolaVendingMachine } from '@/types/kelolaVending'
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

/** Why each slot can't be saved yet, by row key; a row without an entry is fine. Empty slots aren't saved. */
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
  if (row.slot && (uses.get(row.slot) ?? 0) > 1) return `Slot ${row.slot} dipakai lebih dari sekali.`
  if (!row.product_id) return null
  if (!row.slot) return 'Nomor slot wajib diisi.'
  if (row.slot > SLOT_MAX) return 'Nomor slot terlalu besar.'
  const product = products.get(row.product_id)
  if (product?.deleted) return 'Produk sudah dihapus, pilih produk lain.'
  if (product?.unavailable) return 'Produk tidak ada di katalog client, pilih produk lain.'
  if (row.capacity === null) return 'Kapasitas wajib diisi.'
  if (row.capacity > CAPACITY_MAX) return 'Kapasitas terlalu besar.'
  return null
}

// ── Machine types ──

/** Address key of the machines and templates without a type. */
export const NO_MACHINE_TYPE = 'tanpa-tipe'

export const machineTypeLabel = (type: string | null) => (!type || type === NO_MACHINE_TYPE ? 'Tanpa tipe mesin' : type)

export const machineTypeImage = (type: string | null) => `/img/kelola-vending/${type === 'TCN22' ? 'sv22' : 'sv49'}.png`

/** The machines a template can be for: the client's, when one is chosen, and of its type, when it has one. */
export const machinesFor = (machines: readonly KelolaVendingMachine[], clientId: number | null, type?: string | null) =>
  machines.filter((m) => (!clientId || Number(m.parent_id) === clientId) && (!type || m.type_machine === type))

// ── Dragging on the rack ──

/** A product from the list, or the content of a slot. */
export type RackDrag = { kind: 'product'; id: number } | { kind: 'slot'; key: number }

export function startDrag(event: DragEvent, dragged: RackDrag) {
  if (!event.dataTransfer) return
  event.dataTransfer.setData('text/plain', `${dragged.kind}:${dragged.kind === 'product' ? dragged.id : dragged.key}`)
  event.dataTransfer.effectAllowed = 'copyMove'
}

/** What was dropped; null for anything that didn't start on this page, such as a file or text. */
export function readDrag(event: DragEvent): RackDrag | null {
  const match = event.dataTransfer?.getData('text/plain').match(/^(product|slot):(\d+)$/)
  if (!match) return null
  const id = Number(match[2])
  return match[1] === 'product' ? { kind: 'product', id } : { kind: 'slot', key: id }
}
