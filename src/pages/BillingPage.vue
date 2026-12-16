<script setup lang="ts">
// Figma: 11.1-D-Billing (1097:27746) & 11.2-D-Konfirmasi Pembayaran (1097:27910)
// Legacy parity: subscription-end.vue (Self Billing + Redeem Voucher tabs), composables/useSelfBilling.ts
// & billingPaymentController.ts. The Self Billing tab has no Figma frame; it follows the v2 cards.
import { computed, nextTick, onMounted, ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import BillingTabs from '@/components/billing/BillingTabs.vue'
import PaymentSuccessModal from '@/components/billing/PaymentSuccessModal.vue'
import PromotionPaymentModal from '@/components/billing/PromotionPaymentModal.vue'
import RedeemVoucherCard from '@/components/billing/RedeemVoucherCard.vue'
import SelfBillingPanel from '@/components/billing/SelfBillingPanel.vue'
import SubscriptionStatusBanner from '@/components/billing/SubscriptionStatusBanner.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import AppToast from '@/components/ui/AppToast.vue'
import { useSelfBillingPayment } from '@/composables/useSelfBillingPayment'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ApiError } from '@/services/api'
import { getSession, refreshSessionAfterPayment } from '@/services/auth'
import {
  confirmPayment,
  fetchBillingMachines,
  fetchOutstandingBilling,
  getPaymentToken,
  validateVoucher,
} from '@/services/billing'
import type {
  BillingMachine,
  BillingTab,
  MidtransSnapResult,
  OutstandingBilling,
  SelfBillingOutcome,
  SelfBillingSessionRequest,
  VoucherData,
} from '@/types/billing'
import { loadMidtransSnap } from '@/utils/midtrans'
import { subscriptionStatus } from '@/utils/subscription'

const router = useRouter()
const user = getSession()

const tab = ref<BillingTab>('self')

/** Early renewal or a required one; read once, the success modal leads away after paying. */
const subscription = subscriptionStatus(user)
const pageTitle = subscription.kind === 'expired' ? 'Subscription Berakhir' : 'Perpanjang Subscription'

// ─── Self billing ────────────────────────────────────────────────────────────
/** The account that pays: the parent for a sub account (same rule as the backend's getPayerUserId). */
const payerId = user?.parentId && user.parentId !== 1 ? user.parentId : (user?.id ?? 0)
const canUsePph = user?.category === 'perusahaan'

const billingMachines = shallowRef<BillingMachine[]>([])
const outstanding = shallowRef<OutstandingBilling | null>(null)
const billingLoading = ref(true)
const billingError = ref<string | null>(null)
const successActiveUntil = ref<string | null>(null)

const { isStarting, isPolling, pay, resumePending } = useSelfBillingPayment()

const payButtonLabel = computed(() =>
  isStarting.value ? 'Menyiapkan pembayaran…' : isPolling.value ? 'Memproses pembayaran…' : null,
)

async function loadSelfBilling() {
  billingLoading.value = true
  billingError.value = null
  try {
    const [machines, outstandingResult] = await Promise.all([fetchBillingMachines(payerId), fetchOutstandingBilling()])
    billingMachines.value = machines
    outstanding.value = outstandingResult
  } catch (err) {
    billingError.value = err instanceof ApiError ? err.message : 'Gagal memuat data tagihan.'
  } finally {
    billingLoading.value = false
  }
}

const FAILED_LABELS: Record<string, string> = {
  expire: 'kedaluwarsa',
  deny: 'ditolak',
  cancel: 'dibatalkan',
  failure: 'gagal',
}

/** Shows how a self billing payment ended (v1 showed these as SweetAlert dialogs). */
function presentOutcome(outcome: SelfBillingOutcome) {
  switch (outcome.kind) {
    case 'settlement':
      paidAmount.value = outcome.amount
      successActiveUntil.value = outcome.subscriptionEndDate
      showSuccessModal.value = true
      break
    case 'failed':
      showToast(`Pembayaran ${FAILED_LABELS[outcome.status] ?? outcome.status}. Silakan coba lagi.`, 'error')
      break
    case 'pending':
      showToast('Pembayaran masih diproses. Silakan cek kembali beberapa saat lagi.', 'success')
      break
    case 'error':
      showToast(outcome.message, 'error')
      break
    case 'closed':
      break // closed without paying: nothing to report (v1)
  }
}

async function handleSelfBillingPay(request: SelfBillingSessionRequest) {
  // Resolves after the popup closes and the result is checked with the server.
  presentOutcome(await pay(request))
}

onMounted(async () => {
  void loadSelfBilling()
  // A payment left unfinished on an earlier visit (v1 checkAndResumePendingSession).
  const resumed = await resumePending()
  if (resumed) presentOutcome(resumed)
})

// Search filters

// State
const loadingVoucher = ref(false)
const voucherError = ref<string | null>(null)
const validatedVoucher = ref<VoucherData | null>(null)
const showConfirmModal = ref(false)
const isPaying = ref(false)
const payError = ref<string | null>(null)
const showSuccessModal = ref(false)
const paidAmount = ref(0)

// Toast notification
const toastMessage = ref<string | null>(null)
const toastVariant = ref<'error' | 'success'>('error')

function showToast(message: string, variant: 'error' | 'success' = 'error') {
  toastVariant.value = variant
  toastMessage.value = message
}

// ─── 1. Voucher Validation Flow ─────────────────────────────────────────────
async function handleRedeemVoucher(code: string) {
  voucherError.value = null
  loadingVoucher.value = true

  const clientId = user?.id ?? 0

  try {
    const data = await validateVoucher({ clientId, voucher: code })
    validatedVoucher.value = data
    payError.value = null
    showConfirmModal.value = true
  } catch (err) {
    const message = err instanceof ApiError || err instanceof Error ? err.message : 'Voucher Tidak Valid!'
    // Shown under the field; a toast as well would repeat it.
    voucherError.value = message
  } finally {
    loadingVoucher.value = false
  }
}

/**
 * The account's new end date after a voucher payment; null when it can't be read. The answer to the confirmation
 * doesn't carry it, so it's worked out as the backend does: the first of the month in which the voucher's machines,
 * which the payment has just extended, end.
 */
async function voucherEndDate(voucher: VoucherData): Promise<string | null> {
  const paidIds = new Set(String(voucher.vmId).split(',').map(Number))
  const dates = (await fetchBillingMachines(payerId).catch((): BillingMachine[] => []))
    .filter((machine) => paidIds.has(machine.id))
    .map((machine) => machine.subscription_end_date?.slice(0, 10) ?? '')
    .sort()
  const last = dates.at(-1)
  return last ? `${last.slice(0, 7)}-01` : null
}

// ─── 2. Payment Initiation & Snap Flow ──────────────────────────────────────
async function handleConfirmPayment() {
  if (!validatedVoucher.value) return
  isPaying.value = true
  payError.value = null

  const voucher = validatedVoucher.value
  const amountNumeric = typeof voucher.billingAmount === 'number'
    ? voucher.billingAmount
    : parseFloat(String(voucher.billingAmount || '0'))

  try {
    const tokenResp = await getPaymentToken({
      duration: voucher.duration,
      candidateUserId: voucher.clientId,
      billingAmount: amountNumeric,
      vmId: String(voucher.vmId),
      voucherCode: voucher.voucher,
    })

    if (!tokenResp?.transaction_token) {
      throw new Error('Gagal mendapatkan token transaksi pembayaran dari server.')
    }

    // Ensure Midtrans Snap script is loaded
    await loadMidtransSnap()

    if (typeof window !== 'undefined' && window.snap?.pay) {
      // Midtrans puts its popup in the page, which an open dialog covers and blocks.
      showConfirmModal.value = false
      await nextTick()
      window.snap.pay(tokenResp.transaction_token, {
        onSuccess: async (result: MidtransSnapResult) => {
          try {
            await confirmPayment({ order_id: result.order_id })
          } catch {
            // Webhook may handle confirmation automatically
          }
          // Without this an account that had expired stays locked out of every page until the next login.
          const endDate = await voucherEndDate(voucher)
          if (endDate && endDate > (getSession()?.subscription_end_date ?? '')) {
            await refreshSessionAfterPayment(endDate)
            successActiveUntil.value = endDate
          }
          paidAmount.value = parseInt(result.gross_amount, 10) || amountNumeric
          showSuccessModal.value = true
        },
        onPending: () => {
          showToast('Pembayaran sedang diproses, silakan selesaikan pembayaran Anda.', 'success')
        },
        onError: () => {
          showToast('Pembayaran gagal, silakan hubungi tim CS kami untuk bantuan.', 'error')
        },
        onClose: () => {
          showToast('Popup ditutup tanpa melakukan pembayaran.', 'error')
        },
      })
    } else {
      // Without Midtrans Snap nothing was paid: say so instead of confirming an order that doesn't exist.
      throw new Error('Halaman pembayaran Midtrans gagal dimuat. Periksa koneksi lalu coba lagi.')
    }
  } catch (err) {
    const message = err instanceof ApiError || err instanceof Error ? err.message : 'Gagal memproses pembayaran.'
    // While the dialog is open it would cover a toast; it stays open to try again.
    if (showConfirmModal.value) payError.value = message
    else showToast(message, 'error')
  } finally {
    isPaying.value = false
  }
}

// ─── 3. Success Redirect ───────────────────────────────────────────────────
function handleSuccessConfirmed() {
  showSuccessModal.value = false
  successActiveUntil.value = null
  void router.push('/')
}
</script>

<template>
  <DashboardLayout :title="pageTitle">
    <!-- No search here: nothing on the billing tabs is searchable. -->
    <template #header>
      <PageHeader :title="pageTitle" />
    </template>

    <div class="flex flex-col items-center gap-6">
      <SubscriptionStatusBanner data-tour="page-info" :status="subscription" />
      <BillingTabs data-tour="billing-tabs" v-model="tab" />
      <p
        v-if="isPolling"
        role="status"
        class="rounded-full bg-warning-bg px-4 py-2 text-sm font-semibold text-warning-text"
      >
        Memproses pembayaran, mohon tunggu…
      </p>

      <SelfBillingPanel
        v-if="tab === 'self'"
        :machines="billingMachines"
        :outstanding="outstanding"
        :loading="billingLoading"
        :error="billingError"
        :can-use-pph="canUsePph"
        :busy-label="payButtonLabel"
        @retry="loadSelfBilling"
        @pay="handleSelfBillingPay"
      />
      <RedeemVoucherCard
        data-tour="page-content"
        v-else
        :loading="loadingVoucher"
        :error="voucherError"
        @submit="handleRedeemVoucher"
      />
    </div>

    <!-- Confirmation Modal matching Figma 11.2-D-Konfirmasi Pembayaran -->
    <PromotionPaymentModal
      :open="showConfirmModal"
      :voucher="validatedVoucher"
      :busy="isPaying"
      :error="payError"
      @close="showConfirmModal = false"
      @confirm="handleConfirmPayment"
    />

    <!-- Success Modal -->
    <PaymentSuccessModal
      :open="showSuccessModal"
      :amount="paidAmount"
      :active-until="successActiveUntil"
      @confirm="handleSuccessConfirmed"
    />

    <!-- Toast Notifications -->
    <AppToast v-model="toastMessage" :variant="toastVariant" />
  </DashboardLayout>
</template>
