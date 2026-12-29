<script setup lang="ts">
// "Rincian Tagihan", the PPh option for companies, and "Bayar Sekarang" of v1 pages/subscription-end.vue.
import AppButton from '@/components/ui/AppButton.vue'
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import { formatRupiah } from '@/utils/format'
import { DPP_LABEL, dppNilaiLain, PPH_LABEL, PPN_LABEL, PPN_NOTE, type SelfBillingInvoice } from '@/utils/selfBilling'

defineProps<{
  invoice: SelfBillingInvoice
  months: number
  machineCount: number
  /** Company accounts (category "perusahaan") may pay with a PPh deduction. */
  canUsePph: boolean
  canPay: boolean
  /** Shown on the button while a payment is being set up or confirmed. */
  busyLabel?: string | null
}>()

defineEmits<{ pay: [] }>()

const includePPH = defineModel<boolean>('includePph', { required: true })
</script>

<template>
  <section class="flex flex-col gap-4 rounded-2xl bg-surface p-4 md:p-6 shadow-card">
    <h2 class="text-lg font-bold text-ink-black">Rincian Tagihan</h2>

    <dl class="flex flex-col gap-2 text-sm">
      <div v-if="invoice.outstandingBase > 0" class="flex justify-between gap-4 text-critical-text">
        <dt>Tertunggak</dt>
        <dd class="font-semibold whitespace-nowrap">{{ formatRupiah(invoice.outstandingBase) }}</dd>
      </div>
      <div class="flex justify-between gap-4">
        <dt class="text-ink">Langganan baru ({{ months }} bln × {{ machineCount }} mesin)</dt>
        <dd class="whitespace-nowrap text-ink-black">{{ formatRupiah(invoice.newSubscriptionBase) }}</dd>
      </div>
      <div class="flex justify-between gap-4 border-t border-line pt-2">
        <dt class="text-ink">Harga sebelum pajak</dt>
        <dd class="whitespace-nowrap text-ink-black">{{ formatRupiah(invoice.totalBase) }}</dd>
      </div>
      <div class="flex justify-between gap-4">
        <dt class="text-ink">{{ DPP_LABEL }}</dt>
        <dd class="whitespace-nowrap text-ink">{{ formatRupiah(dppNilaiLain(invoice.totalBase)) }}</dd>
      </div>
      <div class="flex justify-between gap-4">
        <dt class="text-ink">{{ PPN_LABEL }}</dt>
        <dd class="whitespace-nowrap text-ink-black">+ {{ formatRupiah(invoice.ppn) }}</dd>
      </div>
      <div v-if="invoice.pph > 0" class="flex justify-between gap-4">
        <dt class="text-ink">{{ PPH_LABEL }}</dt>
        <dd class="whitespace-nowrap text-ink-black">− {{ formatRupiah(invoice.pph) }}</dd>
      </div>
      <div class="flex justify-between gap-4">
        <dt class="text-ink">Biaya transaksi (MDR)</dt>
        <dd class="whitespace-nowrap text-ink-black">+ {{ formatRupiah(invoice.mdr) }}</dd>
      </div>
      <div class="mt-1 flex items-baseline justify-between gap-4 border-t border-line pt-3">
        <dt class="font-bold text-ink-black">Total bayar</dt>
        <dd class="text-xl font-bold whitespace-nowrap text-action-hover">{{ formatRupiah(invoice.total) }}</dd>
      </div>
    </dl>
    <p class="text-xs text-ink">{{ PPN_NOTE }}</p>

    <template v-if="canUsePph">
      <label class="flex items-center gap-2 text-sm text-ink max-md:min-h-11">
        <AppCheckbox v-model="includePPH" label="Potong PPh Pasal 23 (2%)" />
        Potong PPh Pasal 23 (2%)
      </label>
      <p v-if="includePPH" class="rounded-lg border border-info-accent/50 bg-info-bg p-3 text-xs text-info-text">
        PPh Pasal 23 sebesar 2% dari harga sebelum pajak dipotong, disetor, dan dilaporkan oleh perusahaan kamu. Bukti potong wajib dikirim
        ke Smartven melalui email
        <span class="font-bold">accountingtax@ritramd.id</span> paling lambat <span class="font-bold">20 hari</span>
        setelah transaksi berhasil.
      </p>
    </template>

    <!-- Phones: PayBar, pinned to the bottom. -->
    <AppButton variant="primary" class="justify-center max-md:hidden" :disabled="!canPay || !!busyLabel" @click="$emit('pay')">
      {{ busyLabel ?? 'Bayar Sekarang' }}
    </AppButton>
    <p class="text-center text-xs text-ink">Pembayaran diproses dengan aman melalui Midtrans.</p>
  </section>
</template>
