// Validation of the Tambah Vending identity card (v1 pages/tambah-vending and client-onboarding rules).
import type { NewVendingValues } from '@/types/kelolaVending'

export type NewVendingErrors = Partial<Record<keyof NewVendingValues, string>>

/** `requireOwner` is off on Client Onboarding, where the owner is the user being created. */
export function validateNewVending(v: NewVendingValues, requireOwner = true): NewVendingErrors {
  const errors: NewVendingErrors = {}
  const code = v.vendingCode.trim()
  const name = v.vendingName.trim()
  if (code.length < 3 || code.length > 15) errors.vendingCode = 'Kode vending 3–15 karakter.'
  if (name.length < 3 || name.length > 50) errors.vendingName = 'Nama vending 3–50 karakter.'
  if (!v.tipeMesin) errors.tipeMesin = 'Pilih tipe mesin.'
  if (requireOwner && !v.candidateUserId) errors.candidateUserId = 'Pilih user pemilik mesin.'
  return errors
}

export const emptyNewVending = (): NewVendingValues => ({
  vendingCode: '',
  vendingName: '',
  vendingLocation: '',
  vendingDescription: '',
  tipeMesin: '',
  candidateUserId: null,
})
