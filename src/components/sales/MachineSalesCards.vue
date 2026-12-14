<script setup lang="ts">
// Figma mobile: transactions on Vending Sales detail (1097:61085). Phones only, rendered by MachineSalesTable.
// A row shows what identifies a sale; tapping it adds the remaining columns of the table.
import { ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import EntriesMore from '@/components/ui/EntriesMore.vue'
import type { SaleRecord } from '@/types/sales'
import { formatSaleAmount, formatSaleTime } from '@/utils/sales'

defineProps<{
  sales: SaleRecord[]
  total: number
  totalPages: number
  loading?: boolean
  error?: string | null
  /** Shown when the filtered list is empty. */
  emptyText: string
  /** Instax: adds the phone number the buyer verified. */
  showOtp?: boolean
}>()

defineEmits<{ retry: [] }>()

const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })

const saleKey = (sale: SaleRecord) => sale.order_id ?? String(sale.id)
const opened = ref(new Set<string>())

function toggle(key: string) {
  if (!opened.value.delete(key)) opened.value.add(key)
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <div v-if="error" class="rounded-2xl bg-surface px-4 py-12 text-center text-sm text-ink-muted shadow-card">
      {{ error }}
      <button type="button" class="min-h-11 px-3 font-bold text-primary-hover hover:underline" @click="$emit('retry')">
        Coba lagi
      </button>
    </div>
    <div v-else-if="loading && !sales.length" class="divide-y divide-line-soft rounded-2xl bg-surface shadow-card" aria-busy="true">
      <div v-for="i in 6" :key="i" class="p-4"><div class="h-14 animate-pulse rounded-lg bg-surface-muted" /></div>
    </div>
    <p v-else-if="!sales.length" class="rounded-2xl bg-surface px-4 py-12 text-center text-sm text-ink-muted shadow-card">
      {{ emptyText }}
    </p>
    <ul
      v-else
      aria-label="Daftar transaksi"
      class="divide-y divide-line-soft overflow-clip rounded-2xl bg-surface shadow-card transition-opacity"
      :class="loading && 'opacity-60'"
      :aria-busy="loading"
    >
      <li v-for="sale in sales" :key="saleKey(sale)">
        <button
          type="button"
          :aria-expanded="opened.has(saleKey(sale))"
          class="flex w-full items-start gap-3 p-4 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
          @click="toggle(saleKey(sale))"
        >
          <span class="min-w-0 flex-1">
            <span class="block text-sm font-bold break-words text-ink-strong">{{ sale.product || '-' }}</span>
            <span class="mt-1 block text-xs break-all text-ink">ID: {{ sale.transaction_id || '-' }}</span>
            <span class="mt-1 block text-xs text-ink-muted">{{ formatSaleTime(sale.transaction_time).join(' ') }}</span>
          </span>
          <span class="flex max-w-[45%] shrink-0 flex-col items-end gap-1">
            <span class="text-sm font-bold text-ink-strong">{{ formatSaleAmount(sale.gross_amount) }}</span>
            <span class="rounded-full bg-primary-soft px-2.5 py-0.5 text-right text-xs font-medium break-words text-primary-hover">
              {{ sale.payment_type || '-' }}
            </span>
            <AppIcon
              name="line-chevron-down"
              class="size-4 transition-transform"
              :class="opened.has(saleKey(sale)) && 'rotate-180'"
            />
          </span>
        </button>
        <dl v-if="opened.has(saleKey(sale))" class="mx-4 mb-4 grid grid-cols-2 gap-3 rounded-xl bg-surface-muted p-3 text-sm">
          <div class="min-w-0">
            <dt class="text-xs text-ink-muted">SKU</dt>
            <dd class="font-semibold break-all text-ink-strong">{{ sale.sku || '-' }}</dd>
          </div>
          <div class="min-w-0">
            <dt class="text-xs text-ink-muted">Slot</dt>
            <dd class="font-semibold text-ink-strong">{{ sale.slot ?? '-' }}</dd>
          </div>
          <div class="min-w-0">
            <dt class="text-xs text-ink-muted">Harga SKU</dt>
            <dd class="font-semibold text-ink-strong">{{ formatSaleAmount(sale.price) }}</dd>
          </div>
          <div v-if="showOtp" class="min-w-0">
            <dt class="text-xs text-ink-muted">Nomor OTP</dt>
            <dd class="font-semibold break-all text-ink-strong">{{ sale.otp_phone_number || '-' }}</dd>
          </div>
        </dl>
      </li>
    </ul>
    <EntriesMore
      v-if="!error && sales.length"
      v-model:page="page"
      v-model:page-size="pageSize"
      :count="sales.length"
      :total="total"
      :total-pages="totalPages"
      :loading="loading"
    />
  </div>
</template>
