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

/** Pictures of smartven-interactive-catalogue.vercel.app, in public/img/kelola-vending/tipe. */
const TYPE_IMAGES: Record<string, string> = {
  'SV 49F Conveyor Elevator': 'sv49c-spiral-elevator', // closest one, the catalogue has no own picture
  'SV 55C Spiral': 'sv49c-spiral', // closest one, the catalogue has no own picture
  'SV10C Big Spiral': 'sv10c-big',
  'SV10C Slim Spiral': 'sv10c-slim',
  'SV22C Conveyor Elevator': 'sv22c-conveyor-elevator',
  'SV22C Spiral': 'sv22c-spiral',
  'SV22C Spiral Elevator': 'sv22c-spiral-elevator',
  'SV22F Spiral Elevator': 'sv22f-conveyor-elevator', // closest one, the catalogue has no own picture
  'SV22NC Pusher': 'sv22nc-pusher',
  'SV22NC Pusher Arm': 'sv22nc-pusher-arm',
  'SV22NC Spiral': 'sv22nc-spiral',
  'SV49C Spiral': 'sv49c-spiral',
  'SV49C Spiral Elevator': 'sv49c-spiral-elevator',
  'SV7C Elevator': 'sv7c-elevator',
  'SV7C Spiral': 'sv7c-elevator', // closest one, the catalogue has no own picture
  'Wall Mounted Spiral': 'sv22nc-wall',
}

/** The type's picture; other types get the old one of a full-door screen (49 and 55 inch) or a glass door. */
export function machineTypeImage(type?: string | null): string {
  const image = TYPE_IMAGES[type ?? '']
  if (image) return `/img/kelola-vending/tipe/${image}.webp`
  return `/img/kelola-vending/${/49|55/.test(type ?? '') ? 'sv49' : 'sv22'}.png`
}

/** The machines a template can be for: the client's, when one is chosen, and of its type, when it has one. */
export const machinesFor = (machines: readonly KelolaVendingMachine[], clientId: number | null, type?: string | null) =>
  machines.filter((m) => (!clientId || Number(m.parent_id) === clientId) && (!type || m.type_machine === type))

// ── Shelves of the machine ──

interface RackLayout {
  /** Slots side by side on a shelf. */
  slots: number
  /** Shelves a new template starts with. */
  shelves: number
  /** From a shelf's first slot number to the next one's. */
  step: number
}

/** Types whose shelves differ from 10 slots; from the planograms of the machines in use, December 2026. */
const RACK_LAYOUTS: Record<string, Partial<RackLayout>> = {
  'Claw Machine': { slots: 1, shelves: 1 },
  'Custom/Non Standard': { slots: 8, shelves: 3 },
  'SV 49F Conveyor Elevator': { slots: 7, shelves: 6 },
  'SV 55C Spiral': { slots: 9 },
  'SV10C Slim Spiral': { slots: 6 },
  'SV22C Conveyor Elevator': { slots: 9, shelves: 6 },
  'SV22C Spiral': { shelves: 6 },
  'SV22C Spiral Elevator': { slots: 8 },
  'SV22F Spiral Elevator': { slots: 8, shelves: 4 },
  'SV22NC Pusher Arm': { slots: 12, shelves: 6, step: 100 },
  'SV49C Spiral': { slots: 8 },
  'SV49C Spiral Elevator': { slots: 8 },
  'SV7C Elevator': { slots: 6 },
  'Wall Mounted Spiral': { slots: 3, shelves: 4, step: 3 },
}
const rackLayout = (type?: string | null): RackLayout => ({
  slots: 10,
  shelves: 5,
  step: 10,
  ...RACK_LAYOUTS[type ?? ''],
})

const shelfOf = (slot: number, step: number) => Math.floor((slot - 1) / step)

/** Slot numbers of one shelf, the first being 0. */
function shelfSlots(type: string | null, shelf: number): number[] {
  const { slots, step } = rackLayout(type)
  return Array.from({ length: slots }, (_, i) => shelf * step + i + 1)
}

/** Places on every shelf: the type's, or more when a machine numbers past them. */
function rackColumns(type: string | null, slots: readonly number[]): number {
  const { slots: width, step } = rackLayout(type)
  return Math.max(width, ...slots.map((slot) => slot - shelfOf(slot, step) * step))
}

/** The unused numbers of the shelves that have a slot in use, as wide as `rackShelves` draws them. */
export function shelfGaps(type: string | null, used: readonly number[]): number[] {
  const { step } = rackLayout(type)
  const columns = rackColumns(type, used)
  const taken = new Set(used)
  const shelves = new Set(used.map((slot) => shelfOf(slot, step)))
  return [...shelves].flatMap((shelf) =>
    Array.from({ length: columns }, (_, i) => shelf * step + i + 1).filter((slot) => !taken.has(slot)),
  )
}

/** The slots of an empty machine of this type. */
export const emptyRack = (type: string | null): number[] =>
  Array.from({ length: rackLayout(type).shelves }, (_, shelf) => shelfSlots(type, shelf)).flat()

/** The number after `slot`, on the next shelf when this one is full. */
export function nextSlot(type: string | null, slot: number): number {
  const { slots, step } = rackLayout(type)
  if (slot < 1) return 1
  const shelf = shelfOf(slot, step)
  return slot - shelf * step < slots ? slot + 1 : (shelf + 1) * step + 1
}

/** The slots of the shelf below the one `slot` is on. */
export const nextShelf = (type: string | null, slot: number): number[] =>
  shelfSlots(type, slot < 1 ? 0 : shelfOf(slot, rackLayout(type).step) + 1)

/** Numbers that can be added to a rack: the unused ones of its shelves, and the one after the last. */
export function missingSlots(type: string | null, used: readonly number[]): number[] {
  const { shelves, step } = rackLayout(type)
  const last = Math.max(0, ...used)
  const count = Math.max(shelves, last ? shelfOf(last, step) + 1 : 0)
  const all = Array.from({ length: count }, (_, shelf) => shelfSlots(type, shelf)).flat()
  return [...new Set([...all, nextSlot(type, last)])].filter((slot) => !used.includes(slot)).sort((a, b) => a - b)
}

export interface RackShelf<T> {
  shelf: number
  label: string
  places: { tile: T; column?: number; span?: number }[]
}

/**
 * The tiles per shelf, each where it is in the machine. A slot whose next number isn't used is two places wide,
 * as a double spiral is. A machine with more slots on a shelf than its type has makes all shelves wider.
 */
export function rackShelves<T extends { slot: number | null }>(
  tiles: readonly T[],
  type: string | null,
  doubles = true,
): { columns: number; shelves: RackShelf<T>[] } {
  const { step } = rackLayout(type)
  const numbered = tiles.filter((tile) => tile.slot).sort((a, b) => Number(a.slot) - Number(b.slot))
  const columns = rackColumns(type, numbered.map((tile) => Number(tile.slot)))
  const columnOf = (slot: number) => slot - shelfOf(slot, step) * step
  const used = new Set(numbered.map((tile) => Number(tile.slot)))
  const taken = new Set<number>()
  const doubled: T[] = []

  const map = new Map<number, RackShelf<T>>()
  for (const tile of numbered) {
    const slot = Number(tile.slot)
    // A second tile with the same number would sit on top of the first: it goes to a shelf of its own.
    if (taken.has(slot)) {
      doubled.push(tile)
      continue
    }
    taken.add(slot)
    const shelf = shelfOf(slot, step)
    const first = shelf * step + 1
    if (!map.has(shelf)) {
      map.set(shelf, { shelf, label: `Rak ${shelf + 1} (Slot ${first}–${first + columns - 1})`, places: [] })
    }
    const column = columnOf(slot)
    map.get(shelf)!.places.push({ tile, column, span: doubles && column < columns && !used.has(slot + 1) ? 2 : 1 })
  }
  const shelves = [...map.values()]
  // Slots still without a number stand on a shelf of their own, at the end.
  if (doubled.length) shelves.push({ shelf: Infinity, label: 'Nomor slot ganda', places: doubled.map((tile) => ({ tile })) })
  const loose = tiles.filter((tile) => !tile.slot)
  if (loose.length) shelves.push({ shelf: Infinity, label: 'Tanpa nomor', places: loose.map((tile) => ({ tile })) })
  return { columns, shelves }
}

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
