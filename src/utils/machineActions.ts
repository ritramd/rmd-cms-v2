import type { SheetAction } from '@/types/ui'

/** Pages of one machine, offered behind ⋮ in the machine list. */
export function machineActions(machineCode: string): (SheetAction & { to: string })[] {
  return [
    { key: 'sales', label: 'Lihat Penjualan', icon: 'receipt', to: `/vending-sales/${machineCode}` },
    { key: 'almost-expired', label: 'Diskon Kedaluarsa', icon: 'sell', to: `/almost-expired/${machineCode}` },
    { key: 'flashsale', label: 'Kelola Flashsale', icon: 'sell', to: `/flashsale/${machineCode}` },
  ]
}
