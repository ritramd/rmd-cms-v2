// Technical Support report, same calls as v1 (pages/technical-support).
import type { TsCategory, TsReportPayload } from '@/types/technicalSupport'
import { apiGet, apiSendJson } from './api'

export async function fetchTsCategories(): Promise<TsCategory[]> {
  const body = await apiGet<{ data?: TsCategory[] } | undefined>('/ts-categories')
  return body?.data ?? []
}

/** Returns the backend's confirmation message. */
export async function sendTsReport(payload: TsReportPayload): Promise<string | undefined> {
  const body = await apiSendJson<{ message?: string }>('/ts-report', 'POST', payload)
  return body?.message
}
