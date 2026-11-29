// Admin menu (dev / ops_sv) calls, same as v1 (pages/admin/*, user-package-management, subscription-management,
// client-onboarding).
import { ApiError, apiGet } from './api'

/**
 * Marks a sale as refunded (GET /refund/sales/:orderId). Note: the backend serves this route without
 * authentication (routes/external.routes.ts).
 */
export async function tagSaleRefund(orderId: string): Promise<string | undefined> {
  try {
    const body = await apiGet<{ status?: string; message?: string }>(`/refund/sales/${encodeURIComponent(orderId)}`)
    return body?.message
  } catch (err) {
    // GET errors don't carry the backend message (api.ts); these two are the ones worth explaining.
    if (err instanceof ApiError && err.status === 404) throw new ApiError(404, 'Transaksi dengan order ID itu tidak ditemukan.')
    if (err instanceof ApiError && err.status === 409) throw new ApiError(409, 'Transaksi ini sudah ditandai refund.')
    throw err
  }
}
