// Draft Planogram: slot layouts saved as templates and applied to machines (v1 types/planogramTemplate.d.ts;
// rmd-api-cms planogramTemplate.controller.ts / planogramTemplate.model.ts).
import type { PlanogramItem } from '@/types/planogram'

export interface PlanogramTemplateSummary {
  id: number
  name: string
  slotCount: number
  /** Machine type it was saved from; null fits any machine. */
  machineType: string | null
  /** WIB wall-clock time. */
  updatedAt: string | null
}

/** What a template sets on a slot. Stock isn't part of it: applying always sets stock to 0. */
export interface TemplateSlotValues {
  product_id: number
  capacity: number
  promo_price: number
}

export interface TemplateSlot extends TemplateSlotValues {
  slot: number
}

/** A product a slot can hold. */
export interface TemplateProduct {
  id: number
  name: string
  /** '' when the product has none. */
  sku: string
  price: number
  photo: string | null
  /** Held by the template but not in the client's catalogue; it may stay. */
  outsideCatalogue?: boolean
  /** Deleted product: the slot needs another one before saving or applying. */
  deleted?: boolean
}

export interface PlanogramTemplate extends PlanogramTemplateSummary {
  slots: TemplateSlot[]
  /** The products its slots hold, also deleted ones. */
  products: TemplateProduct[]
}

export interface PlanogramTemplateInput {
  name: string
  slots: TemplateSlot[]
}

/** A slot being edited; fields stay empty until filled in. */
export interface TemplateSlotRow {
  /** Stays the same while the slot number changes. */
  key: number
  slot: number | null
  product_id: number | null
  capacity: number | null
  promo_price: number | null
}

/** What an Excel file holds: the rows that can be used, and why the others can't. */
export interface TemplateUpload {
  /** File name without its extension. */
  name: string
  slots: TemplateSlot[]
  errors: string[]
}

export type SlotDiffStatus = 'same' | 'changed' | 'added' | 'removed'

export interface SlotDiff {
  slot: number
  status: SlotDiffStatus
  /** The machine's row for this slot (vending_products.id), or null when the slot is new. */
  vp_id: number | null
  /** A leftover row the planogram never shows (its product was deleted); applying cleans it up. */
  hidden: boolean
  changes: (keyof TemplateSlotValues)[]
  before: TemplateSlotValues | null
  after: TemplateSlotValues | null
}

export interface TemplateDiff {
  machineSlotCount: number
  templateSlotCount: number
  slotCountChanged: boolean
  summary: Record<SlotDiffStatus, number>
  slots: SlotDiff[]
}

export interface TemplatePreview extends TemplateDiff {
  /** Sent back on apply: the API answers 409 when the machine or the template changed since. */
  fingerprint: string
  /** Slots whose product was deleted; the API refuses to apply while there are any. */
  invalidSlots: number[]
}

export interface TemplateApplyResult {
  diff: TemplateDiff
  /** The machine's planogram after applying. */
  planogram: PlanogramItem[]
}
