<script setup lang="ts">
// Admin › Tag Transaction Refund (v1 pages/admin/tag-transaction-refund.vue): mark a sale as refunded by its
// order ID. Not in Figma.
import { ref } from 'vue'
import { fieldLabelClass } from '@/components/products/formStyles'
import AppButton from '@/components/ui/AppButton.vue'
import AppToast from '@/components/ui/AppToast.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ApiError } from '@/services/api'
import { tagSaleRefund } from '@/services/admin'

const orderId = ref('')
const confirmOpen = ref(false)
const busy = ref(false)
const error = ref<string | null>(null)
const success = ref<string | null>(null)

function ask() {
  if (!orderId.value.trim()) return
  error.value = null
  confirmOpen.value = true
}

async function confirm() {
  const id = orderId.value.trim()
  busy.value = true
  error.value = null
  try {
    const message = await tagSaleRefund(id)
    confirmOpen.value = false
    orderId.value = ''
    success.value = message ?? `Transaksi ${id} ditandai refund.`
  } catch (err) {
    error.value = err instanceof ApiError ? err.message : 'Gagal menandai refund.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <DashboardLayout title="Tag Transaction Refund" subtitle="Tandai transaksi sebagai refund berdasarkan order ID.">
    <form data-tour="page-content" class="flex max-w-xl flex-wrap items-end gap-3 rounded-2xl bg-surface p-6 shadow-card" @submit.prevent="ask">
      <label class="flex min-w-64 flex-1 flex-col gap-2">
        <span :class="fieldLabelClass">Order ID</span>
        <input
          v-model="orderId"
          type="text"
          placeholder="Contoh: SMARTVEN_123456789"
          class="h-10 w-full rounded-lg border border-control-border bg-surface-muted px-[13px] font-inter text-sm text-ink outline-none focus:border-action-hover focus:ring-2 focus:ring-action-hover/20"
        />
      </label>
      <AppButton variant="primary" type="submit" :disabled="!orderId.trim()">Tag Refund</AppButton>
    </form>

    <ConfirmDialog
      :open="confirmOpen"
      title="Tandai sebagai refund?"
      :message="`Transaksi ${orderId.trim()} akan ditandai refund.`"
      confirm-label="Ya, Tandai Refund"
      :busy="busy"
      :error="error"
      @confirm="confirm"
      @close="confirmOpen = false"
    />
    <AppToast v-model="success" variant="success" />
  </DashboardLayout>
</template>
