export interface VendingDescription {
  categories?: string
  owner?: string
  city?: string
  currTemperature?: string
  last_temperature_check?: string
}

export interface KelolaVendingMachine {
  id: number
  user_id?: number
  code: string
  name: string
  description?: VendingDescription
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
  isOnline: boolean
  temperature: string
}

export interface KelolaVendingQuery {
  page?: number
  itemPerPage?: number | 'all'
  search?: string
}

/** Machine types offered by v1's Tambah Vending form. */
export type NewVendingType = 'TCN22' | 'TCN49' | 'TCN10'

/** POST /add/vending (rmd-api-cms kelolaVending controller addVending); codes are upper-cased by the backend. */
export interface NewVendingPayload {
  vendingCode: string
  vendingName: string
  /** Owner (client) user id. */
  candidateUserId: number
  vendingLocation: string
  vendingDescription: string
  tipeMesin: NewVendingType
}

/** Entry of GET /user/list (owner picker). */
export interface OwnerOption {
  id: number
  name: string
}

/** Values of the Tambah Vending identity card, before validation. */
export interface NewVendingValues {
  vendingCode: string
  vendingName: string
  vendingLocation: string
  vendingDescription: string
  tipeMesin: NewVendingType | ''
  candidateUserId: number | null
}
