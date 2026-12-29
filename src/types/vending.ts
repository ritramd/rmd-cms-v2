export type VendingStatus = 'online' | 'offline' | 'maintenance'

export type VendingType = 'snack' | 'drink' | 'coffee'

export type StockFilterRange = 'all' | 'critical' | 'medium' | 'safe'

export interface MachineFilterOptions {
  /** What /status-vending reports; it has no machine type and no maintenance status. */
  status: 'online' | 'offline' | 'all'
  stockRange: StockFilterRange
}

export interface VendingMachine {
  /** Shown as "ID: #…"; the machine code (vmcode) for API data. */
  id: string
  name: string
  /** Unknown for API data; rows then use the generic machine icon. */
  type?: VendingType
  /** °C; null when the machine doesn't report one. */
  temperature: number | null
  status: VendingStatus
  /** Stock level, 0–100; null when the machine has no capacity configured. */
  stock: number | null
  /** Today's settled sales (GET /status-vending → today_sales). */
  revenue?: number
}
