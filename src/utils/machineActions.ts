import type { SheetAction } from '@/types/ui'

/** Pages of one machine, offered behind ⋮ in the machine list. */
export function machineActions(machineCode: string): (SheetAction & { to: string })[] {
  return [
    { key: 'sales', label: 'Lihat Penjualan', icon: 'receipt', to: `/vending-sales/${machineCode}` },
    { key: 'planogram', label: 'Lihat Planogram', icon: 'storefront', to: `/planogram/${machineCode}` },
    { key: 'flashsale', label: 'Kelola Flashsale', icon: 'sell', to: `/flashsale/${machineCode}` },
  ]
}
