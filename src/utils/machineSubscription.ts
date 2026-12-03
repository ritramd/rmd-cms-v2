// Subscription status of a machine on Vending Subs + Ownership (v1 pages/subscription-management).
import type { MachineSubscriptionStatus } from '@/types/admin'

const DAY = 86_400_000

/** v1: no end date counts as expired; within three months is "soon". */
export function machineSubscriptionStatus(end: string | null, now = new Date()): MachineSubscriptionStatus {
  if (!end) return 'expired'
  const date = new Date(end)
  if (Number.isNaN(date.getTime()) || date < now) return 'expired'
  const soon = new Date(now)
  soon.setMonth(soon.getMonth() + 3)
  return date <= soon ? 'soon_to_expire' : 'active'
}

/** "2 tahun, 3 bulan lagi" / "berakhir 5 hari lalu" / "berakhir hari ini" (v1 getDaysUntilExpiry). */
export function machineSubscriptionRemaining(end: string | null, now = new Date()): string {
  if (!end) return '-'
  const days = Math.ceil((new Date(end).getTime() - now.getTime()) / DAY)
  if (Number.isNaN(days)) return '-'
  if (days === 0) return 'Berakhir hari ini'
  const n = Math.abs(days)
  const parts = [
    Math.floor(n / 365) && `${Math.floor(n / 365)} tahun`,
    Math.floor((n % 365) / 30) && `${Math.floor((n % 365) / 30)} bulan`,
  ].filter(Boolean)
  if (n % 30 || !parts.length) parts.push(`${n % 30} hari`)
  return days < 0 ? `Berakhir ${parts.join(', ')} lalu` : `${parts.join(', ')} lagi`
}

export const MACHINE_SUBSCRIPTION_LABELS: Record<MachineSubscriptionStatus, string> = {
  active: 'Aktif',
  soon_to_expire: 'Segera Berakhir',
  expired: 'Berakhir',
}
