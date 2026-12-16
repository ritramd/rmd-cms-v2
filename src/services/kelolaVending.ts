import type { KelolaVendingMachine, NewVendingPayload, OwnerOption, VendingDescription } from '@/types/kelolaVending'
import { ApiError, apiGet, apiSendJson } from './api'

function parseDescription(desc: unknown): VendingDescription {
  if (!desc) return {}
  if (typeof desc === 'object') return desc as VendingDescription
  if (typeof desc === 'string') {
    try {
      return (JSON.parse(desc) as VendingDescription | null) ?? {}
    } catch {
      return {}
    }
  }
  return {}
}

function checkIsOnline(lastOnline: string | null | undefined): boolean {
  if (!lastOnline) return false
  // WIB wall-clock text without a zone: read it as such, whatever the device's time zone.
  const last = new Date(`${lastOnline.replace(' ', 'T').slice(0, 19)}+07:00`).getTime()
  if (Number.isNaN(last)) return false
  const now = Date.now()
  return (now - last) / 1000 / 60 < 15
}

interface RawBackendVendingMachine {
  id?: number
  user_id?: number
  code?: string
  name?: string
  description?: unknown
  type_machine?: string
  alamat?: string
  last_online?: string | null
  last_visit?: string | null
  subscription_end_date?: string | null
  categories?: string | null
  isDropSensor?: boolean | number | string | null
  leftOverLimit?: number | null
  permissionPackage?: string | null
  parent_id?: number | null
  snapshot?: string | null
}

function mapBackendMachine(vm: RawBackendVendingMachine, index = 0): KelolaVendingMachine {
  const code = vm.code ?? `VM${String(vm.id ?? index + 1).padStart(3, '0')}`
  const desc = parseDescription(vm.description)
  const rawTypeMachine = typeof vm.type_machine === 'string' ? vm.type_machine.trim() : ''

  return {
    id: vm.id ?? index + 1,
    user_id: vm.user_id,
    code,
    name: vm.name || code,
    description: desc,
    type_machine: rawTypeMachine || undefined,
    alamat: vm.alamat,
    last_online: vm.last_online,
    last_visit: vm.last_visit,
    subscription_end_date: vm.subscription_end_date,
    categories: vm.categories,
    isDropSensor: vm.isDropSensor,
    leftOverLimit: vm.leftOverLimit,
    permissionPackage: vm.permissionPackage,
    parent_id: vm.parent_id,
    snapshot: vm.snapshot,
    isOnline: checkIsOnline(vm.last_online),
    temperature: desc.currTemperature || '-',
  }
}

export async function fetchKelolaVendingMachines(search?: string): Promise<KelolaVendingMachine[]> {
  const params = new URLSearchParams({ itemPerPage: 'all' })
  if (search) params.set('search', search)
  const body = await apiGet<{ data?: RawBackendVendingMachine[] } | undefined>(`/vending-machines?${params}`)
  return (body?.data ?? []).map((vm, index) => mapBackendMachine(vm, index))
}

/**
 * One machine's details (including `type_machine`) from GET /vending-machines/:code
 * (`kelolaVendingController.findByCode` in rmd-api-cms). Null when the machine isn't found (204).
 */
export async function fetchKelolaVendingMachineByCode(code: string): Promise<KelolaVendingMachine | null> {
  const body = await apiGet<{ data?: RawBackendVendingMachine | null } | undefined>(
    `/vending-machines/${encodeURIComponent(code)}`,
  )
  return body?.data ? mapBackendMachine(body.data) : null
}

/** Renames a machine (PUT /vending-machines/:idOrCode { name }, `updateMachine` in rmd-api-cms). */
export async function updateVendingMachineName(code: string, newName: string): Promise<void> {
  await apiSendJson(`/vending-machines/${encodeURIComponent(code)}`, 'PUT', { name: newName.trim() })
}

/** Possible machine owners (GET /user/list; the backend allows it for the super admin only). */
export async function fetchOwnerOptions(): Promise<OwnerOption[]> {
  const body = await apiGet<{ data?: OwnerOption[] } | undefined>('/user/list')
  return body?.data ?? []
}

/**
 * Registers a machine (POST /add/vending). Resolves to 'exists' when the code is already registered:
 * v1 then still applied the configuration to it.
 */
export async function addVendingMachine(payload: NewVendingPayload): Promise<'created' | 'exists'> {
  try {
    await apiSendJson<unknown>('/add/vending', 'POST', payload)
    return 'created'
  } catch (err) {
    if (err instanceof ApiError && /already exist/i.test(err.message)) return 'exists'
    throw err
  }
}
