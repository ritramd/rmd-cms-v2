import type { PlanogramItem } from '@/types/planogram'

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
