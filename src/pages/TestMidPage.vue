<script setup lang="ts">
// Tools › Test MID (v1 pages/tools/test-mid): generate a small QRIS on a gateway with a merchant's MID/TID,
// pay it, then check settlement (by hand or every 5 seconds). The gateway's raw responses show in the debug
// panel. For dev, ops, ts and ops_sv. Not in Figma.
import { onBeforeUnmount, ref, watch } from 'vue'
import TestMidForm from '@/components/tools/TestMidForm.vue'
import TestMidResult from '@/components/tools/TestMidResult.vue'
import AppToast from '@/components/ui/AppToast.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ApiError } from '@/services/api'
import { checkTestSettlement, failureDetails, generateTestQr } from '@/services/testMid'
import type { TestMidFailure, TestMidQr, TestMidRequest } from '@/types/testMid'

const AUTO_CHECK_MS = 5000

const qr = ref<TestMidQr | null>(null)
const status = ref('pending')
const settled = ref(false)
const generating = ref(false)
const checking = ref(false)
const autoCheck = ref(false)
const failure = ref<TestMidFailure | null>(null)
/** Last raw gateway response (generate or check). */
const raw = ref<unknown>(null)
const success = ref<string | null>(null)
const toastError = ref<string | null>(null)

const now = () => new Date().toLocaleTimeString('id-ID')

function fail(title: string, err: unknown, fallback: string) {
  const message = err instanceof ApiError ? err.message : fallback
  failure.value = { title, message, details: failureDetails(err), at: now() }
  raw.value = failure.value.details
  return message
}

async function generate(request: TestMidRequest) {
  generating.value = true
  autoCheck.value = false
  try {
    qr.value = await generateTestQr(request)
    status.value = 'pending'
    settled.value = false
    failure.value = null
    raw.value = qr.value.details ?? null
    success.value = `Test QR dibuat. Order ID: ${qr.value.orderId}`
  } catch (err) {
    toastError.value = fail('Gagal Generate QR', err, 'Gagal menghubungi server untuk generate QR.')
  } finally {
    generating.value = false
  }
}

async function check(silent = false) {
  const target = qr.value
  if (!target) return
  if (!silent) checking.value = true
  try {
    const result = await checkTestSettlement(target)
    if (qr.value !== target) return // reset, or a new QR since: this is about the old one
    settled.value = result.isSettlement
    status.value = result.transactionStatus ?? 'unknown'
    raw.value = result.details ?? null
    if (settled.value) {
      autoCheck.value = false
      failure.value = null
      if (!silent) success.value = `Pembayaran ${target.orderId} settled.`
    } else if (!silent) {
      toastError.value = `Status ${status.value.toUpperCase()}: belum ada settlement dari gateway.`
    }
  } catch (err) {
    if (qr.value !== target) return
    const message = fail('Gagal Cek Settlement', err, 'Gagal mengecek status settlement.')
    if (!silent) toastError.value = message
  } finally {
    if (!silent) checking.value = false
  }
}

let timer: ReturnType<typeof setInterval> | undefined
watch(autoCheck, (on) => {
  clearInterval(timer)
  if (on && qr.value) timer = setInterval(() => void check(true), AUTO_CHECK_MS)
})
onBeforeUnmount(() => clearInterval(timer))

function reset() {
  autoCheck.value = false
  qr.value = null
  status.value = 'pending'
  settled.value = false
  failure.value = null
  raw.value = null
}

async function copy(text: string, label: string) {
  try {
    await navigator.clipboard.writeText(text)
    success.value = `${label} disalin.`
  } catch {
    toastError.value = `Gagal menyalin ${label}.`
  }
}

const pretty = (value: unknown) => (typeof value === 'string' ? value : JSON.stringify(value, null, 2))
</script>

<template>
  <DashboardLayout title="Test MID" subtitle="Uji MID/TID merchant dengan QRIS kecil, lalu cek settlement-nya.">
    <div class="grid items-start gap-6 xl:grid-cols-[minmax(0,26rem)_1fr]">
      <TestMidForm data-tour="page-content" :busy="generating" :has-result="!!qr" @generate="generate" @reset="reset" />

      <div class="flex flex-col gap-6">
        <TestMidResult
          v-if="qr"
          v-model:auto-check="autoCheck"
          :qr="qr"
          :status="status"
          :settled="settled"
          :checking="checking"
          @check="check()"
          @copy="copy"
        />

        <section v-if="failure" class="rounded-2xl border border-offline-accent/30 bg-surface p-6 shadow-card">
          <h2 class="text-base font-bold text-offline-text">{{ failure.title }}</h2>
          <p class="mt-1 text-sm text-ink">{{ failure.message }}</p>
          <p class="mt-1 text-xs text-ink">{{ failure.at }}</p>
        </section>

        <details v-if="raw !== null" class="rounded-2xl bg-surface p-6 shadow-card" open>
          <summary class="cursor-pointer text-sm font-bold text-ink-black">Debug response payment gateway</summary>
          <pre class="mt-3 max-h-96 overflow-auto rounded-xl bg-surface-muted p-4 font-mono text-xs text-ink">{{ pretty(raw) }}</pre>
        </details>
      </div>
    </div>

    <AppToast v-model="success" variant="success" />
    <AppToast v-model="toastError" variant="error" />
  </DashboardLayout>
</template>
