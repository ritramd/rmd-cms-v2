// v1: rmd-cms/pages/ui-material/index.vue (getAds, getClient, tambah, update, hapus).
import type {
  Advertisement,
  AdvertisementClient,
  AdvertisementQuery,
  UpdateAdvertisementPayload,
  VendingAdvertisement,
} from '@/types/advertisement'
import { storageUrl } from '@/config/env'
import { apiDelete, apiGet, apiSendForm, apiSendJson } from './api'

interface AdsResponse {
  data: {
    vendingDetail: Advertisement[]
    vendingAssignment: VendingAdvertisement[]
  }
}

/**
 * An ad as the screens need it: the file's address instead of its path in storage ("advertisement/images/…"), and
 * dates and hours as the date and time inputs write them. The API sends "2026-12-01T00:00:00.000Z" for a date
 * column, WIB wall-clock time despite the Z, and "08:00:00" for an hour.
 */
const toScreen = <T extends Pick<Advertisement, 'file' | 'start_date' | 'end_date' | 'start_hour' | 'end_hour'>>(ad: T): T => ({
  ...ad,
  file: storageUrl(ad.file) ?? '',
  start_date: ad.start_date?.slice(0, 10) || null,
  end_date: ad.end_date?.slice(0, 10) || null,
  start_hour: ad.start_hour?.slice(0, 5) || null,
  end_hour: ad.end_hour?.slice(0, 5) || null,
})

/** Ads with the machines each one runs on. 204 (no ads yet) is an empty list. */
export async function fetchAdvertisements(
  query?: AdvertisementQuery,
): Promise<{ data: Advertisement[]; clients: AdvertisementClient[] }> {
  const params = new URLSearchParams()
  if (query?.advertiser) params.set('advertiser', query.advertiser)
  if (query?.spot) params.set('spot', query.spot)
  if (query?.vmcode) params.set('vmcode', query.vmcode)
  if (query?.startDate) params.set('startDate', query.startDate)
  if (query?.endDate) params.set('endDate', query.endDate)
  const qs = params.size ? `?${params}` : ''

  // The client list only feeds the advertiser picker (Pro/Priority); v1 ignores its failure too.
  const [resp, clients] = await Promise.all([
    apiGet<AdsResponse | undefined>(`/advertisements${qs}`),
    fetchClients().catch((): AdvertisementClient[] => []),
  ])

  const details = resp?.data?.vendingDetail ?? []
  const assignments = resp?.data?.vendingAssignment ?? []
  const data = details.map((ad) => {
    const adAssignments = assignments.filter((a) => a.advertisement_id === ad.id)
    return {
      ...toScreen(ad),
      vmcode: adAssignments.map((a) => a.code),
      vmid: adAssignments.map((a) => a.vending_machine_id),
    }
  })
  return { data, clients }
}

export async function fetchClients(): Promise<AdvertisementClient[]> {
  const resp = await apiGet<{ data: AdvertisementClient[] } | undefined>('/client/mine')
  return resp?.data ?? []
}

export async function createAdvertisement(formData: FormData): Promise<Advertisement> {
  const resp = await apiSendForm<{ data: Advertisement }>('/advertisements', 'POST', formData)
  return { ...toScreen(resp.data), vmcode: resp.data.vmcode ?? [], vmid: resp.data.vmid ?? [] }
}

export async function updateAdvertisement(id: number, payload: UpdateAdvertisementPayload): Promise<void> {
  await apiSendJson(`/advertisements/${id}`, 'PUT', payload)
}

export async function deleteAdvertisement(id: number): Promise<void> {
  await apiDelete(`/advertisements/${id}`)
}
