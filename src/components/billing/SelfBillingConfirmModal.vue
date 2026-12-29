<script setup lang="ts">
// "Konfirmasi Pembayaran" of v1 pages/subscription-end.vue (a SweetAlert table there), on AppModal.
import AppButton from '@/components/ui/AppButton.vue'
import AppModal from '@/components/ui/AppModal.vue'
import type { OutstandingMachine } from '@/types/billing'
import { formatRupiah } from '@/utils/format'
import { DPP_LABEL, dppNilaiLain, PPH_LABEL, PPN_LABEL, PPN_NOTE, type SelfBillingInvoice } from '@/utils/selfBilling'

defineProps<{
  open: boolean
  invoice: SelfBillingInvoice
  machineCount: number
  packageLabel: string
  months: number
  outstanding: OutstandingMachine[]
  busy?: boolean
}>()

defineEmits<{
  close: []
  confirm: []
}>()

const rowClass = 'flex justify-between gap-4 border-b border-line py-2'
</script>

<template>
  <AppModal :open="open" title="Konfirmasi Pembayaran" width="w-[560px]" :busy="busy" @close="$emit('close')">
    <dl class="flex flex-col text-sm">
      <div :class="rowClass"><dt class="text-ink">Mesin dipilih</dt><dd class="font-semibold">{{ machineCount }} unit</dd></div>
      <div :class="rowClass"><dt class="text-ink">Paket baru</dt><dd class="font-semibold">{{ packageLabel }}</dd></div>
      <div :class="rowClass"><dt class="text-ink">Durasi baru</dt><dd class="font-semibold">{{ months }} bulan</dd></div>

      <template v-if="outstanding.length">
        <div class="mt-2 rounded-lg bg-critical-bg px-3 py-2">
          <dt class="mb-1 text-xs font-bold text-critical-text">Tagihan tertunggak</dt>
          <dd class="flex flex-col gap-1">
            <span v-for="m in outstanding" :key="m.machine_id" class="flex justify-between gap-4 text-xs">
              <span class="text-ink">{{ m.code }} · {{ m.periods.join(', ') }}</span>
              <span class="font-semibold whitespace-nowrap text-critical-text">{{ formatRupiah(m.amount) }}</span>
            </span>
          </dd>
        </div>
      </template>

      <div :class="rowClass"><dt class="text-ink">Langganan baru</dt><dd>{{ formatRupiah(invoice.newSubscriptionBase) }}</dd></div>
      <div :class="rowClass"><dt class="text-ink">Harga sebelum pajak</dt><dd>{{ formatRupiah(invoice.totalBase) }}</dd></div>
      <div :class="rowClass"><dt class="text-ink">{{ DPP_LABEL }}</dt><dd class="text-ink">{{ formatRupiah(dppNilaiLain(invoice.totalBase)) }}</dd></div>
      <div :class="rowClass"><dt class="text-ink">{{ PPN_LABEL }}</dt><dd class="text-ink-black">+ {{ formatRupiah(invoice.ppn) }}</dd></div>
      <div v-if="invoice.pph > 0" :class="rowClass">
        <dt class="text-ink">{{ PPH_LABEL }}</dt><dd class="text-ink-black">− {{ formatRupiah(invoice.pph) }}</dd>
      </div>
      <div :class="rowClass"><dt class="text-ink">Biaya transaksi (MDR)</dt><dd>+ {{ formatRupiah(invoice.mdr) }}</dd></div>
      <div class="mt-2 flex items-baseline justify-between gap-4 rounded-lg bg-selected-bg px-3 py-3">
        <dt class="font-bold text-ink-black">Total yang dibayar</dt>
        <dd class="text-lg font-bold text-selected-text">{{ formatRupiah(invoice.total) }}</dd>
      </div>
    </dl>
    <p class="text-xs text-ink">
      {{ PPN_NOTE }} Pembayaran diproses melalui Midtrans; langganan
      aktif setelah transaksi berhasil.
    </p>
    <div class="sheet-footer flex justify-end gap-3 max-md:mt-4">
      <AppButton :disabled="busy" @click="$emit('close')">Batal</AppButton>
      <AppButton variant="primary" :disabled="busy" data-autofocus @click="$emit('confirm')">
        {{ busy ? 'Memproses…' : 'Lanjutkan Pembayaran' }}
      </AppButton>
    </div>
  </AppModal>
</template>
