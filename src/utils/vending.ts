import type { KelolaVendingMachine } from '@/types/kelolaVending'
import { machineTypeImage } from '@/utils/planogramTemplate'

/** The machine's own photo, or the picture of its type. */
export function machinePhoto(machine: Pick<KelolaVendingMachine, 'snapshot' | 'type_machine'>): string {
  return machine.snapshot || machineTypeImage(machine.type_machine)
}
