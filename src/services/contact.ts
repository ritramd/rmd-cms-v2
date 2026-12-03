// Hubungi Kami (v1 components/kontak/*). v1 posted to "/api/kritik-saran" and "/api/bug-report", which the
// backend doesn't serve; rmd-api-cms routes/index.routes.ts has them without the /api prefix.
import type { BugReportPayload, FeedbackPayload } from '@/types/contact'
import { apiSendJson } from './api'

/** Returns the backend's confirmation message. */
export async function sendFeedback(payload: FeedbackPayload): Promise<string | undefined> {
  const body = await apiSendJson<{ message?: string }>('/kritik-saran', 'POST', payload)
  return body?.message
}

/** Returns the backend's confirmation message. */
export async function sendBugReport(payload: BugReportPayload): Promise<string | undefined> {
  const body = await apiSendJson<{ message?: string }>('/bug-report', 'POST', payload)
  return body?.message
}
