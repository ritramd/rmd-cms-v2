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

/** The API sends the file as a path in storage ("advertisement/images/…"); the screens need its address. */
const withFileUrl = <T extends { file: string }>(ad: T): T => ({ ...ad, file: storageUrl(ad.file) ?? '' })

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
      ...withFileUrl(ad),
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
  return { ...withFileUrl(resp.data), vmcode: resp.data.vmcode ?? [], vmid: resp.data.vmid ?? [] }
}

export async function updateAdvertisement(id: number, payload: UpdateAdvertisementPayload): Promise<void> {
  await apiSendJson(`/advertisements/${id}`, 'PUT', payload)
}

export async function deleteAdvertisement(id: number): Promise<void> {
  await apiDelete(`/advertisements/${id}`)
}
