import type { KelolaVendingMachine } from '@/types/kelolaVending'
import { storageUrl } from '@/config/env'
import { machineTypeImage } from '@/utils/planogramTemplate'

/** The picture of the machine's type. */
export function machinePhoto(machine: Pick<KelolaVendingMachine, 'type_machine'>): string {
  return machineTypeImage(machine.type_machine)
}

/**
 * The last screenshot the machine sent of its own screen; only the newest is kept. Without a filename from the
 * API (staging doesn't share the disk) the fixed name <code>.webp is tried, past the CDN's two-day cache.
 */
export function machineSnapshotUrl(machine: Pick<KelolaVendingMachine, 'code' | 'snapshot'>): string {
  const file = machine.snapshot || `${machine.code}.webp`
  const url = storageUrl(`machine/${encodeURIComponent(file)}`) ?? ''
  return machine.snapshot ? url : `${url}?t=${Math.floor(Date.now() / 300_000)}`
}

/** When a snapshot was taken, from its name: "VMJAIM003_12-10-2026_17:22.webp" (WIB; older names use "17_22"). */
export function snapshotTakenAt(file: string | null | undefined): Date | null {
  const m = file?.match(/_(\d{2})-(\d{2})-(\d{4})_(\d{2})[:_](\d{2})\.webp$/i)
  return m ? new Date(`${m[3]}-${m[2]}-${m[1]}T${m[4]}:${m[5]}:00+07:00`) : null
}
