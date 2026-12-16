import type { PlanogramItem } from '@/types/planogram'
import type { RackTile } from '@/types/planogramTemplate'

export type PlanogramStockLevel = 'empty' | 'low' | 'mid' | 'high'

/** What a buyer pays at the machine: the promo price while there is one, else the product's price (as v1). */
export function machinePrice({ price, promo_price }: Pick<PlanogramItem, 'price' | 'promo_price'>): number {
  return promo_price > 0 ? promo_price : price
}

/** Limits of v1's planogram (stockColor): under 30% of the capacity is low, up to 70% is mid. */
export function planogramStockLevel({ stock, capacity }: Pick<PlanogramItem, 'stock' | 'capacity'>): PlanogramStockLevel {
  if (stock <= 0) return 'empty'
  if (capacity <= 0) return 'high'
  const percent = (stock / capacity) * 100
  if (percent < 30) return 'low'
  return percent <= 70 ? 'mid' : 'high'
}

export const STOCK_PILL: Record<PlanogramStockLevel, string> = {
  empty: 'bg-critical-accent text-white',
  low: 'bg-critical-bg text-critical-text',
  mid: 'bg-warning-bg text-warning-text',
  high: 'bg-online-bg text-online-text',
}

/** Slot numbers per shelf of a machine. */
export const SHELF_SLOTS = 10

/**
 * The rack's tiles, keyed by item id. `fillGaps` adds an empty tile (negative key) for every unused number on a
 * shelf that has products, so each product stands where it does in the machine.
 */
export function planogramRackTiles(items: readonly PlanogramItem[], fillGaps: boolean): RackTile[] {
  const tiles: RackTile[] = items.map((item) => ({
    key: item.id,
    slot: item.slot || null,
    name: item.product,
    photo: item.photo,
    capacity: item.capacity,
    stock: item.stock,
  }))
  if (!fillGaps) return tiles
  const used = new Set(items.map((item) => item.slot))
  const shelves = new Set(items.filter((item) => item.slot > 0).map((item) => Math.floor((item.slot - 1) / SHELF_SLOTS)))
  for (const shelf of shelves)
    for (let slot = shelf * SHELF_SLOTS + 1; slot <= (shelf + 1) * SHELF_SLOTS; slot++)
      if (!used.has(slot)) tiles.push({ key: -slot, slot, capacity: null })
  return tiles
}
