import { apiGet } from './api'
import { getSession } from './auth'

let cached: { key: string; code: Promise<string> } | null = null

/** Today's "Vending sync" password (GET /sync-code, v1's dashboard card). Every page header asks, so it's kept for the day. */
export function fetchSyncCode(): Promise<string> {
  const key = `${getSession()?.id}:${new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' })}`
  if (cached?.key !== key) {
    const code = apiGet<{ data: { code: string } }>('/sync-code').then((body) => body.data.code)
    cached = { key, code }
    // A failed request is tried again on the next page.
    code.catch(() => (cached = null))
  }
  return cached.code
}
