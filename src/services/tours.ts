// Product tour state per user (rmd-api-cms /tours, added for CMS v2; no v1 equivalent).
import type { TourState } from '@/types/tour'
import { apiDelete, apiGet, apiSendJson } from './api'

/** GET /tours: the tours this user finished and whether page tours start on their own. */
export async function fetchTourState(): Promise<TourState> {
  const body = await apiGet<{ data?: Partial<TourState> } | undefined>('/tours')
  return {
    completed: Array.isArray(body?.data?.completed) ? body.data.completed : [],
    pageToursEnabled: body?.data?.pageToursEnabled ?? true,
  }
}

/** PUT /tours/:key/complete */
export async function completeTour(key: string): Promise<void> {
  await apiSendJson(`/tours/${encodeURIComponent(key)}/complete`, 'PUT', {})
}

/** PUT /tours/settings */
export async function savePageToursEnabled(enabled: boolean): Promise<void> {
  await apiSendJson('/tours/settings', 'PUT', { pageToursEnabled: enabled })
}

/** DELETE /tours: forget every finished tour and turn page tours back on. */
export async function resetTours(): Promise<void> {
  await apiDelete('/tours')
}
