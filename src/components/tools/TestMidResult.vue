<script setup lang="ts">
// The test QR, its order / transaction ids and the settlement check (v1 pages/tools/test-mid result card).
// The QR is drawn locally with uqr, as v1 does; its SVG never contains user text.
import { computed } from 'vue'
import { renderSVG } from 'uqr'
import AppButton from '@/components/ui/AppButton.vue'
import AppSwitch from '@/components/ui/AppSwitch.vue'
import type { TestMidQr } from '@/types/testMid'
import { formatRupiah } from '@/utils/format'

const props = defineProps<{
  qr: TestMidQr
  status: string
  settled: boolean
  checking?: boolean
}>()

const emit = defineEmits<{
  check: []
  copy: [text: string, label: string]
}>()

const autoCheck = defineModel<boolean>('autoCheck', { required: true })

const svg = computed(() => {
  try {
    return renderSVG(props.qr.qr)
  } catch {
    return ''
  }
})

const rows = computed(() => [
  { label: 'Order ID', value: props.qr.orderId },
  { label: 'Transaction ID', value: props.qr.transactionId },
  { label: 'MID', value: props.qr.mid },
  { label: 'TID', value: props.qr.tid || '-' },
])
</script>

<template>
  <section class="flex flex-col gap-5 rounded-2xl bg-surface p-6 shadow-card">
    <header class="flex items-center justify-between gap-4">
      <h2 class="text-lg font-bold text-ink-strong">Test QR · {{ formatRupiah(qr.amount) }}</h2>
      <span
        class="rounded-lg px-2.5 py-1 text-xs font-bold uppercase"
        :class="settled ? 'bg-success-soft text-success-strong' : 'bg-warning-soft text-warning-strong'"
      >
        {{ settled ? 'Settled' : status || 'pending' }}
      </span>
    </header>

    <div class="flex flex-wrap items-start gap-6">
      <!-- SVG generated locally by uqr. -->
      <div v-if="svg" class="size-56 shrink-0 rounded-xl border border-line-soft bg-white p-3 [&_svg]:size-full" v-html="svg" />
      <p v-else class="text-sm text-danger-strong">QR tidak bisa digambar dari data gateway.</p>

      <dl class="flex min-w-60 flex-1 flex-col gap-3 text-sm">
        <div v-for="row in rows" :key="row.label" class="flex flex-col gap-0.5">
          <dt class="text-xs font-semibold text-ink-muted">{{ row.label }}</dt>
          <dd class="flex items-center gap-2 font-mono break-all text-ink-strong">
            {{ row.value }}
            <button
              v-if="row.value !== '-'"
              type="button"
              class="shrink-0 font-sans text-xs font-medium text-link hover:underline"
              @click="emit('copy', row.value, row.label)"
            >
              Salin
            </button>
          </dd>
        </div>
        <button type="button" class="self-start text-xs font-medium text-link hover:underline" @click="emit('copy', qr.qr, 'QR string')">
          Salin QR string
        </button>
      </dl>
    </div>

    <div class="flex flex-wrap items-center justify-between gap-4 border-t border-line-soft pt-4">
      <label class="flex items-center gap-3 text-sm text-ink">
        <AppSwitch v-model="autoCheck" label="Cek otomatis tiap 5 detik" :disabled="settled" />
        Cek otomatis tiap 5 detik
      </label>
      <AppButton variant="primary" :disabled="checking || settled" @click="emit('check')">
        {{ checking ? 'Mengecek…' : 'Cek Settlement' }}
      </AppButton>
    </div>
  </section>
</template>
