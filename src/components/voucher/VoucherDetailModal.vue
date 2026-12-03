<script setup lang="ts">
// Voucher detail (v1 pages/sales-voucher showDetail): owner, discount, uses, validity, status and notes.
import AppButton from '@/components/ui/AppButton.vue'
import AppModal from '@/components/ui/AppModal.vue'
import type { SalesVoucher } from '@/types/salesVoucher'
import { formatWibDateTime } from '@/utils/format'
import { isVoucherActive, voucherDiscountText, voucherUntilText } from '@/utils/salesVoucher'

defineProps<{
  voucher: SalesVoucher | null
  loading?: boolean
  error?: string | null
}>()

const emit = defineEmits<{ close: [] }>()
</script>

<template>
  <AppModal
    :open="voucher !== null || !!loading || !!error"
    :title="voucher ? `Voucher ${voucher.code}` : 'Detail Voucher'"
    width="w-[520px]"
    @close="emit('close')"
  >
    <p v-if="loading" class="py-6 text-center text-sm text-ink-muted">Memuat detail…</p>
    <p v-else-if="error" class="py-6 text-center text-sm text-danger-strong">{{ error }}</p>
    <dl v-else-if="voucher" class="grid grid-cols-[9rem_1fr] gap-x-4 gap-y-3 text-sm">
      <dt class="font-semibold text-ink-muted">Owner</dt>
      <dd class="text-ink-strong">{{ voucher.owner_name ?? '-' }}</dd>
      <dt class="font-semibold text-ink-muted">Diskon</dt>
      <dd class="text-ink-strong">{{ voucherDiscountText(voucher) }}</dd>
      <dt class="font-semibold text-ink-muted">Pemakaian</dt>
      <dd class="text-ink-strong">{{ voucher.used_count }} / {{ voucher.max_uses }} kali</dd>
      <dt class="font-semibold text-ink-muted">Berlaku</dt>
      <dd class="text-ink-strong">
        <template v-if="!voucher.valid_from && !voucher.valid_until">Tanpa batas waktu</template>
        <template v-else>
          {{ voucher.valid_from ? formatWibDateTime(voucher.valid_from) : 'Sejak dibuat' }} s/d
          {{ voucherUntilText(voucher.valid_until) }}
        </template>
      </dd>
      <dt class="font-semibold text-ink-muted">Status</dt>
      <dd class="text-ink-strong">{{ isVoucherActive(voucher) ? 'Aktif' : 'Nonaktif' }}</dd>
      <dt class="font-semibold text-ink-muted">Catatan</dt>
      <dd class="text-ink-strong">{{ voucher.notes || '-' }}</dd>
    </dl>
    <div class="mt-6 flex justify-end">
      <AppButton @click="emit('close')">Tutup</AppButton>
    </div>
  </AppModal>
</template>
