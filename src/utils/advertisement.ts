import type { Advertisement } from '@/types/advertisement'

export function isVideoAd(ad: Pick<Advertisement, 'file' | 'file_type'>): boolean {
  if (ad.file_type?.includes('video')) return true
  return /\.(mp4|webm|mov)$/.test(ad.file ?? '')
}

/** When an ad runs, short enough for a list: its hours, else its dates, else "-". */
export function adSchedule(ad: Pick<Advertisement, 'start_date' | 'end_date' | 'start_hour' | 'end_hour'>): string {
  if (ad.start_hour && ad.end_hour) return `${ad.start_hour} - ${ad.end_hour}`
  if (ad.start_date && ad.end_date) return `${ad.start_date} s/d ${ad.end_date}`
  return '-'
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
