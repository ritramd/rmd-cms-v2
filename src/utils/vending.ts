import type { KelolaVendingMachine } from '@/types/kelolaVending'

/** The machine's own photo, or a drawing of its type. */
export function machinePhoto(machine: Pick<KelolaVendingMachine, 'snapshot' | 'type_machine'>): string {
  if (machine.snapshot) return machine.snapshot
  return machine.type_machine?.includes('49') ? '/img/kelola-vending/sv49.png' : '/img/kelola-vending/sv22.png'
}
