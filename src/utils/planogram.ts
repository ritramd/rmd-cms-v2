import type { PlanogramItem } from '@/types/planogram'

export type PlanogramStockLevel = 'empty' | 'low' | 'mid' | 'high'

/** Limits of v1's planogram (stockColor): under 30% of the capacity is low, up to 70% is mid. */
export function planogramStockLevel({ stock, capacity }: Pick<PlanogramItem, 'stock' | 'capacity'>): PlanogramStockLevel {
  if (stock <= 0) return 'empty'
  if (capacity <= 0) return 'high'
  const percent = (stock / capacity) * 100
  if (percent < 30) return 'low'
  return percent <= 70 ? 'mid' : 'high'
}
