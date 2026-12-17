export interface PlanogramDescription {
  expired?: number | string | null
  categories?: string | null
  ownership?: string | null
  HPP?: number | null
}

/** Row returned by GET /planogram/:code (rmd-api-cms kelolaVendingModel.planogramByVmCode). */
export interface PlanogramItem {
  id: number
  vending_machine_id?: number
  product_id: number
  product: string
  display_name?: string | null
  name?: string | null
  description?: PlanogramDescription | null
  sku: string
  stock: number
  slot: number
  capacity: number
  price: number
  promo_price: number
  photo?: string | null
}

/** Machine summary shown above the planogram table (GET /vending-machines/:code). */
export interface PlanogramMachineMeta {
  code: string
  name: string
  parent_id: number | null
  /** e.g. "SV10C Slim Spiral"; templates of another type don't fit. */
  type_machine: string | null
  temperature: string | null
  last_temperature_check: string | null
  last_online: string | null
}

/** Selectable product option inside Add/Edit Planogram modals (GET /products/client). */
export interface PlanogramProductOption {
  id: number
  name: string
  display_name: string
  sku: string
  price: number
  photo: string | null
}

/** Request payload for POST /planogram/:code and PUT /planogram/:code. */
export interface PlanogramPayload {
  product_id: number
  promo: number
  slot: number
  capacity: number
  stock: number
}
