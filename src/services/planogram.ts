import type {
  PlanogramDescription,
  PlanogramItem,
  PlanogramMachineMeta,
  PlanogramPayload,
  PlanogramProductOption,
} from '@/types/planogram'
import { apiDelete, apiDownload, apiGet, apiSendJson } from './api'
import { getSession } from './auth'

export interface RawPlanogramRow {
  id?: number | string
  vending_machine_id?: number | string
  product_id?: number | string
  product?: string | null
  display_name?: string | null
  name?: string | null
  description?: unknown
  sku?: string | null
  stock?: number | string | null
  slot?: number | string | null
  capacity?: number | string | null
  price?: number | string | null
  promo_price?: number | string | null
  photo?: string | null
}

interface RawMachineResponse {
  id?: number
  code?: string
  name?: string | null
  parent_id?: number | null
  type_machine?: string | null
  last_online?: string | null
  description?: unknown
}

interface RawProductOption {
  id?: number | string
  name?: string | null
  display_name?: string | null
  sku?: string | null
  price?: number | string | null
  photo?: string | null
}

function parseJsonRecord(raw: unknown): Record<string, unknown> {
  if (!raw) return {}
  if (typeof raw === 'object' && !Array.isArray(raw)) return raw as Record<string, unknown>
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw) as unknown
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>
      }
    } catch {
      return {}
    }
  }
  return {}
}

function toNumber(value: unknown, fallback = 0): number {
  const num = Number(value)
  return Number.isFinite(num) ? num : fallback
}

function toNullableString(value: unknown): string | null {
  if (value === null || value === undefined) return null
  const text = String(value).trim()
  return !text || text === 'undefined' || text === 'null' ? null : text
}

function formatTemperature(rawTemp: unknown): string | null {
  const text = toNullableString(rawTemp)
  if (!text) return null
  return text.includes('°') ? text : `${text}°C`
}

function normalizeDescription(raw: unknown): PlanogramDescription | null {
  const obj = parseJsonRecord(raw)
  if (!Object.keys(obj).length) return null
  return {
    expired: (obj.expired as number | string | null | undefined) ?? null,
    categories: toNullableString(obj.categories),
    ownership: toNullableString(obj.ownership),
    HPP: obj.HPP !== undefined && obj.HPP !== null ? toNumber(obj.HPP) : null,
  }
}

export function normalizePlanogramList(rows?: RawPlanogramRow[] | null): PlanogramItem[] {
  if (!Array.isArray(rows)) return []
  return rows.map((row) => ({
    id: toNumber(row.id),
    vending_machine_id: row.vending_machine_id !== undefined ? toNumber(row.vending_machine_id) : undefined,
    product_id: toNumber(row.product_id),
    product: row.product?.trim() || row.display_name?.trim() || row.name?.trim() || '-',
    display_name: row.display_name ?? null,
    name: row.name ?? null,
    description: normalizeDescription(row.description),
    sku: row.sku?.trim() || '-',
    stock: toNumber(row.stock),
    slot: toNumber(row.slot),
    capacity: toNumber(row.capacity),
    price: toNumber(row.price),
    promo_price: toNumber(row.promo_price),
    photo: toNullableString(row.photo),
  }))
}

/** Fetches all planogram slots for a machine sorted by slot ascending (GET /planogram/:code). */
export async function fetchPlanogram(code: string): Promise<PlanogramItem[]> {
  const body = await apiGet<{ data?: RawPlanogramRow[] } | undefined>(`/planogram/${encodeURIComponent(code)}`)
  return normalizePlanogramList(body?.data)
}

/** Fetches machine temperature and last-online metadata (GET /vending-machines/:code). */
export async function fetchPlanogramMachineMeta(code: string): Promise<PlanogramMachineMeta> {
  const body = await apiGet<{ data?: RawMachineResponse | null } | undefined>(
    `/vending-machines/${encodeURIComponent(code)}`,
  )
  const vm = body?.data
  if (!vm) {
    return {
      code,
      name: code,
      parent_id: null,
      type_machine: null,
      temperature: null,
      last_temperature_check: null,
      last_online: null,
    }
  }
  const desc = parseJsonRecord(vm.description)
  return {
    code: vm.code ?? code,
    name: toNullableString(vm.name) ?? code,
    parent_id: vm.parent_id ?? null,
    type_machine: toNullableString(vm.type_machine),
    temperature: formatTemperature(desc.currTemperature),
    last_temperature_check: toNullableString(desc.last_temperature_check),
    last_online: toNullableString(vm.last_online),
  }
}

/**
 * Fetches assignable products for the machine owner (GET /products/client), by default the account's own client.
 * Left to itself the API answers a main client account (parentId 1) with Smartven's catalogue instead of its own.
 */
export async function fetchPlanogramProducts(candidateParentId?: number | null): Promise<PlanogramProductOption[]> {
  const params = new URLSearchParams()
  const user = getSession()
  const clientId = candidateParentId || (user?.parentId === 1 ? user.id : user?.parentId)
  if (clientId && clientId > 0) {
    params.set('candidate_parent_id', String(clientId))
  }
  const qs = params.toString()
  const path = qs ? `/products/client?${qs}` : '/products/client'
  const body = await apiGet<{ data?: RawProductOption[] } | undefined>(path)
  if (!Array.isArray(body?.data)) return []
  return body.data.map((p) => {
    const name = toNullableString(p.name) ?? toNullableString(p.display_name) ?? 'Produk'
    const displayName = toNullableString(p.display_name) ?? name
    return {
      id: toNumber(p.id),
      name,
      display_name: displayName,
      sku: toNullableString(p.sku) ?? '-',
      price: toNumber(p.price),
      photo: toNullableString(p.photo),
    }
  })
}

/** Adds a product slot to a machine planogram (POST /planogram/:code). */
export async function addPlanogramItem(code: string, payload: PlanogramPayload): Promise<PlanogramItem[]> {
  const body = await apiSendJson<{ data?: RawPlanogramRow[] }>(`/planogram/${encodeURIComponent(code)}`, 'POST', payload)
  return normalizePlanogramList(body?.data)
}

/** Updates an existing planogram slot (PUT /planogram/:code). */
export async function updatePlanogramItem(
  code: string,
  id: number,
  payload: PlanogramPayload,
): Promise<PlanogramItem[]> {
  const body = await apiSendJson<{ data?: RawPlanogramRow[] }>(`/planogram/${encodeURIComponent(code)}`, 'PUT', {
    id,
    ...payload,
    vmcode: code,
  })
  return normalizePlanogramList(body?.data)
}

/** The machine's planogram as .xlsx (GET /planogram/:code/download). */
export function downloadPlanogram(code: string): Promise<void> {
  return apiDownload(`/planogram/${encodeURIComponent(code)}/download`, `planogram-${code}.xlsx`)
}

/** Deletes a planogram item by vp_id (DELETE /planogram/:id). */
export async function deletePlanogramItem(id: number): Promise<void> {
  await apiDelete<unknown>(`/planogram/${encodeURIComponent(String(id))}`)
}
