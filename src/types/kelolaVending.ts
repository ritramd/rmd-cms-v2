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

/** Machine types of sheet "Daftar Mesin Smartven"; templates match `type_machine` by this exact name. */
export const NEW_VENDING_TYPES = [
  'Claw Machine',
  'Custom/Non Standard',
  'SV 49F Conveyor Elevator',
  'SV 55C Spiral',
  'SV10C Big Spiral',
  'SV10C Slim Spiral',
  'SV22C Conveyor Elevator',
  'SV22C Spiral',
  'SV22C Spiral Elevator',
  'SV22F Spiral Elevator',
  'SV22NC Pusher',
  'SV22NC Pusher Arm',
  'SV22NC Spiral',
  'SV49C Spiral',
  'SV49C Spiral Elevator',
  'SV7C Elevator',
  'SV7C Spiral',
  'Wall Mounted Spiral',
] as const
export type NewVendingType = (typeof NEW_VENDING_TYPES)[number]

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
