// Tools › Test MID, same calls as v1 (pages/tools/test-mid). Failures carry the gateway's response in
// ApiError.body ({ status, message, details }).
import type { TestMidQr, TestMidRequest, TestMidSettlement } from '@/types/testMid'
import { ApiError, apiSendJson } from './api'

interface Envelope<T> {
  status?: string
  message?: string
  data?: T
  details?: unknown
}

function unwrap<T>(body: Envelope<T> | undefined, fallback: string): T {
  if (body?.status === 'success' && body.data) return body.data
  throw new ApiError(502, body?.message ?? fallback, body?.details ?? body)
}

export async function generateTestQr(request: TestMidRequest): Promise<TestMidQr> {
  const body = await apiSendJson<Envelope<TestMidQr>>('/tools/test-mid/generate', 'POST', request)
  const qr = unwrap(body, 'Payment gateway tidak mengembalikan QR code.')
  if (!qr.qr) throw new ApiError(502, 'Payment gateway tidak mengembalikan QR code.', body)
  return qr
}

export async function checkTestSettlement(qr: TestMidQr): Promise<TestMidSettlement> {
  const body = await apiSendJson<Envelope<TestMidSettlement>>('/tools/test-mid/check', 'POST', {
    provider: qr.provider,
    orderId: qr.orderId,
    mid: qr.mid,
    tid: qr.tid,
    transactionId: qr.transactionId,
  })
  return unwrap(body, 'Gagal mendapatkan status settlement.')
}

/** The gateway details of a failed call, for the debug panel. */
export function failureDetails(err: unknown): unknown {
  if (!(err instanceof ApiError)) return err instanceof Error ? err.message : err
  const body = err.body as { details?: unknown } | undefined
  return body?.details ?? body ?? err.message
}
