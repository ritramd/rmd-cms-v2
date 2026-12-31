import type { RawPlanogramRow } from '@/services/planogram'
import type {
  PlanogramTemplate,
  PlanogramTemplateInput,
  PlanogramTemplateSummary,
  TemplateApplyResult,
  TemplateDiff,
  TemplatePreview,
  TemplateProduct,
} from '@/types/planogramTemplate'
import { apiDelete, apiGet, apiSendJson } from './api'
import { normalizePlanogramList } from './planogram'

interface RawTemplate {
  id: number | string
  name: string
  slot_count?: number | string
  machine_type?: string | null
  ref_vmcode?: string | null
  version?: number | string
  updated_at?: string | null
  locked_at?: string | null
}

interface RawTemplateSlot {
  slot: number | string
  product_id: number | string
  capacity: number | string
  promo_price: number | string | null
  product?: string | null
  sku?: string | null
  price?: number | string | null
  photo?: string | null
  product_deleted_at?: string | null
}

type RawTemplateDetail = RawTemplate & { slots?: RawTemplateSlot[] }

/**
 * Templates belong to a client. Without `clientId` the API uses the account's own client; staff who manage
 * machines of several clients pass the machine's client (v1 candidate_parent_id).
 */
function templatePath(path: string, clientId?: number | null): string {
  return `/planogram-templates${path}${clientId ? `?candidate_parent_id=${clientId}` : ''}`
}

function toSummary(raw: RawTemplate, slotCount: number): PlanogramTemplateSummary {
  return {
    id: Number(raw.id),
    name: raw.name,
    slotCount,
    machineType: raw.machine_type || null,
    referenceMachine: raw.ref_vmcode || null,
    version: Number(raw.version) || 1,
    updatedAt: raw.updated_at ?? null,
    locked: Boolean(raw.locked_at),
  }
}

function toTemplate(raw: RawTemplateDetail): PlanogramTemplate {
  const rows = raw.slots ?? []
  const products = new Map<number, TemplateProduct>()
  for (const row of rows) {
    const id = Number(row.product_id)
    products.set(id, {
      id,
      name: row.product?.trim() || `Produk #${id}`,
      sku: row.sku?.trim() ?? '',
      price: Number(row.price) || 0,
      photo: row.photo ?? null,
      deleted: Boolean(row.product_deleted_at),
    })
  }
  return {
    ...toSummary(raw, rows.length),
    slots: rows.map((row) => ({
      slot: Number(row.slot),
      product_id: Number(row.product_id),
      capacity: Number(row.capacity),
      promo_price: Number(row.promo_price) || 0,
    })),
    products: [...products.values()],
  }
}

/** The client's templates by name (GET /planogram-templates). */
export async function fetchTemplates(clientId?: number | null): Promise<PlanogramTemplateSummary[]> {
  const body = await apiGet<{ data?: RawTemplate[] } | undefined>(templatePath('', clientId))
  return (body?.data ?? []).map((raw) => toSummary(raw, Number(raw.slot_count) || 0))
}

export async function fetchTemplate(id: number, clientId?: number | null): Promise<PlanogramTemplate> {
  return toTemplate((await apiGet<{ data: RawTemplateDetail }>(templatePath(`/${id}`, clientId))).data)
}

export async function createTemplate(
  input: PlanogramTemplateInput,
  clientId?: number | null,
): Promise<PlanogramTemplate> {
  return toTemplate((await apiSendJson<{ data: RawTemplateDetail }>(templatePath('', clientId), 'POST', input)).data)
}

/** Replaces the name, the machine type, the reference machine and all slots. */
export async function updateTemplate(
  id: number,
  input: PlanogramTemplateInput,
  clientId?: number | null,
): Promise<PlanogramTemplate> {
  const body = await apiSendJson<{ data: RawTemplateDetail }>(templatePath(`/${id}`, clientId), 'PUT', input)
  return toTemplate(body.data)
}

/** Freezes a template or opens it again (cs and dev only). */
export async function setTemplateLock(id: number, locked: boolean, clientId?: number | null): Promise<void> {
  await apiSendJson<unknown>(templatePath(`/${id}/lock`, clientId), 'PUT', { locked })
}

export async function deleteTemplate(id: number, clientId?: number | null): Promise<void> {
  await apiDelete<unknown>(templatePath(`/${id}`, clientId))
}

/** Saves the machine's planogram as a template of the machine's client (POST /planogram-templates/from-machine/:code). */
export async function createTemplateFromMachine(code: string, name: string): Promise<PlanogramTemplate> {
  const path = templatePath(`/from-machine/${encodeURIComponent(code)}`)
  return toTemplate((await apiSendJson<{ data: RawTemplateDetail }>(path, 'POST', { name })).data)
}

/** What applying the template would change on the machine. Changes nothing. */
export async function previewTemplate(id: number, code: string, clientId?: number | null): Promise<TemplatePreview> {
  const path = templatePath(`/${id}/preview/${encodeURIComponent(code)}`, clientId)
  return (await apiGet<{ data: TemplatePreview }>(path)).data
}

/**
 * Replaces the machine's planogram with the template and sets the stock of every slot to 0.
 * `fingerprint` is the preview's: the API answers 409 when the machine or the template changed since.
 */
export async function applyTemplate(
  id: number,
  code: string,
  fingerprint: string,
  clientId?: number | null,
): Promise<TemplateApplyResult> {
  const body = await apiSendJson<{ data: { diff: TemplateDiff; planogram?: RawPlanogramRow[] } }>(
    templatePath(`/${id}/apply/${encodeURIComponent(code)}`, clientId),
    'POST',
    { fingerprint },
  )
  return { diff: body.data.diff, planogram: normalizePlanogramList(body.data.planogram) }
}
