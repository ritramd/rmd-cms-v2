import type { Advertisement } from '@/types/advertisement'
import { openDateRange } from '@/utils/format'

export function isVideoAd(ad: Pick<Advertisement, 'file' | 'file_type'>): boolean {
  if (ad.file_type?.includes('video')) return true
  return /\.(mp4|webm|mov)$/i.test(ad.file ?? '')
}

/** When an ad runs, short enough for a list: its hours, else its dates, else "-". */
export function adSchedule(ad: Pick<Advertisement, 'start_date' | 'end_date' | 'start_hour' | 'end_hour'>): string {
  if (ad.start_hour && ad.end_hour) return `${ad.start_hour} - ${ad.end_hour}`
  return openDateRange(ad.start_date ?? '', ad.end_date ?? '') ?? '-'
}

/** The day an ad was added, "01-12-2026"; the API sends WIB wall-clock time as an ISO string. */
export const adCreatedOn = (ad: Pick<Advertisement, 'created_at'>): string =>
  ad.created_at?.split(/[ T]/)[0].split('-').reverse().join('-') || '-'

/** What's wrong with a schedule, or null. An empty date or pair of hours is no limit on that side, as in the API. */
export function scheduleError(s: { startDate: string; endDate: string; startHour: string; endHour: string }): string | null {
  if (!s.startDate && !s.endDate && !s.startHour && !s.endHour) return 'Isi tanggal atau jam tayang, atau matikan jadwal.'
  if (s.startDate && s.endDate && s.endDate < s.startDate) return 'Tanggal berakhir tidak boleh sebelum tanggal mulai.'
  if (!s.startHour !== !s.endHour) return 'Isi jam mulai dan jam berakhir, atau kosongkan keduanya.'
  return null
}

/** Empty values don't filter. */
export interface AdFilter {
  /** Part of the advertiser, description or a machine code. */
  search: string
  advertiser: string
  spot: string
}

export function filterAds(ads: Advertisement[], filter: AdFilter): Advertisement[] {
  const query = filter.search.trim().toLowerCase()
  return ads.filter(
    (ad) =>
      (!filter.advertiser || ad.advertiser === filter.advertiser) &&
      (!filter.spot || ad.spot === filter.spot) &&
      (!query || [ad.advertiser, ad.description, ...ad.vmcode].some((text) => text?.toLowerCase().includes(query))),
  )
}
