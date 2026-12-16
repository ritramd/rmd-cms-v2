// Admin menu (dev / ops_sv) calls, same as v1 (pages/admin/*, user-package-management, subscription-management,
// client-onboarding).
import type { PackageUser, SubscriptionMachine } from '@/types/admin'
import type { NewVendingType } from '@/types/kelolaVending'
import type { MachineConfigForm, VmConfigForm } from '@/types/vmConfig'
import { ApiError, apiGet, apiSendJson } from './api'
import { addVendingMachine } from './kelolaVending'
import { createUser, fetchClientOptions } from './user'
import { initNewMachine, saveVmConfig } from './vmConfig'

/**
 * Marks a sale as refunded (GET /refund/sales/:orderId). Note: the backend serves this route without
 * authentication (routes/external.routes.ts).
 */
export async function tagSaleRefund(orderId: string): Promise<string | undefined> {
  try {
    const body = await apiGet<{ status?: string; message?: string }>(`/refund/sales/${encodeURIComponent(orderId)}`)
    return body?.message
  } catch (err) {
    // GET errors don't carry the backend message (api.ts); these two are the ones worth explaining.
    if (err instanceof ApiError && err.status === 404) throw new ApiError(404, 'Transaksi dengan order ID itu tidak ditemukan.')
    if (err instanceof ApiError && err.status === 409) throw new ApiError(409, 'Transaksi ini sudah ditandai refund.')
    throw err
  }
}

/** Every machine with its subscription end and owner (GET /machine/subscription/management; dev). */
export async function fetchSubscriptionMachines(): Promise<SubscriptionMachine[]> {
  const body = await apiGet<{ data?: SubscriptionMachine[] } | undefined>('/machine/subscription/management')
  return Array.isArray(body?.data) ? body.data : []
}

/** Sets a machine's subscription end date (YYYY-MM-DD) or clears it. */
export async function saveMachineSubscriptionEnd(vendingId: number, date: string | null): Promise<void> {
  await apiSendJson<unknown>('/machine/subscription/management', 'PUT', { vendingId, subscription_end_date: date })
}

/** Moves a machine to an owner (parent_id and user_id both, as v1), or to none. */
export async function saveMachineOwner(vendingId: number, ownerId: number | null): Promise<void> {
  await apiSendJson<unknown>('/machine/ownership/management', 'PUT', { vendingId, parent_id: ownerId, user_id: ownerId })
}

/** A later onboarding step failed: say what exists already, since sending the form again would stop at the email. */
async function explainFailure(done: string, step: Promise<unknown>): Promise<void> {
  try {
    await step
  } catch (err) {
    throw err instanceof ApiError ? new ApiError(err.status, `${done} Penyebab: ${err.message}`, err.body) : err
  }
}

/**
 * Client Onboarding (v1 pages/client-onboarding): creates the main-client user, then the machine for it, then
 * its hardware row and kiosk config. POST /add/user answers { data: true } without the new id (v1 read
 * data.id and broke there), so the id is looked up among the main clients by email.
 */
export async function onboardClient(input: {
  user: { name: string; email: string; package: 'Starter' | 'Pro' | 'Priority' }
  machine: { code: string; name: string; location: string; description: string; type: NewVendingType }
  vmConfig: VmConfigForm
  hardware: MachineConfigForm
}): Promise<{ userId: number }> {
  const email = input.user.email.trim().toLowerCase()
  await createUser({
    newName: input.user.name.trim(),
    newEmail: email,
    newPackage: input.user.package,
    crossUser: 1,
    newSubRole: 'main-client',
  })
  const client = (await fetchClientOptions().catch(() => [])).find((c) => c.email?.toLowerCase() === email)
  if (!client) throw new ApiError(500, 'User dibuat, tetapi ID-nya tidak ditemukan. Lanjutkan lewat Tambah Vending.')

  const code = input.machine.code.trim().toUpperCase()
  await explainFailure(
    'User sudah dibuat, tetapi mesinnya belum. Lanjutkan lewat Tambah Vending, jangan kirim ulang form ini.',
    addVendingMachine({
      vendingCode: code,
      vendingName: input.machine.name.trim(),
      candidateUserId: client.id,
      vendingLocation: input.machine.location.trim(),
      vendingDescription: input.machine.description.trim(),
      tipeMesin: input.machine.type,
    }),
  )
  const configMissing = `User dan mesin ${code} sudah dibuat, tetapi konfigurasinya belum tersimpan. Lengkapi lewat Konfigurasi Mesin, jangan kirim ulang form ini.`
  await explainFailure(
    configMissing,
    initNewMachine({
      code,
      name: input.machine.name.trim().toUpperCase(),
      description: input.machine.description.trim(),
      address: input.machine.location.trim(),
      type: input.machine.type,
      ownerId: client.id,
      hardware: input.hardware,
    }),
  )
  await explainFailure(configMissing, saveVmConfig(code, input.vmConfig))
  return { userId: client.id }
}

/** Every user with package, sub roles and parent (GET /user/package/management; dev). */
export async function fetchPackageUsers(): Promise<PackageUser[]> {
  const body = await apiGet<{ data?: PackageUser[] } | undefined>('/user/package/management')
  return Array.isArray(body?.data) ? body.data : []
}
