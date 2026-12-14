<script setup lang="ts">
// Voucher uses at the machines (v1 pages/sales-voucher-usages): code, transaction, machine, amounts and status.
import EntriesFooter from '@/components/ui/EntriesFooter.vue'
import EntriesSelect from '@/components/ui/EntriesSelect.vue'
import TableSkeletonRows from '@/components/ui/TableSkeletonRows.vue'
import type { VoucherUsage } from '@/types/salesVoucher'
import { formatRupiah, formatWibDateTime } from '@/utils/format'

defineProps<{
  rows: VoucherUsage[]
  total: number
  totalPages: number
  loading?: boolean
  error?: string | null
  emptyText: string
}>()

defineEmits<{ retry: [] }>()

const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })

const money = (value: number | string | null) => formatRupiah(Number(value ?? 0))

const thClass = 'px-3 py-4 text-xs font-semibold tracking-[0.6px] whitespace-nowrap text-ink-placeholder uppercase 2xl:px-6'
const tdClass = 'px-3 py-4 align-top 2xl:px-6'
const pillClass = 'inline-flex rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap'
/** "20 Nov 2026, 16.00 WIB" → ["20 Nov 2026,", "16.00 WIB"], so the column stays narrow. */
function timeLines(value: string | null): string[] {
  const text = formatWibDateTime(value)
  const cut = text.indexOf(', ')
  return cut < 0 ? [text] : [text.slice(0, cut + 1), text.slice(cut + 2)]
}

const columnCount = 8
</script>

<template>
  <section class="rounded-2xl border border-line-faint/50 bg-surface px-4 pt-4 pb-5 md:px-8 md:pt-[29px] md:pb-6 font-inter shadow-card">
    <EntriesSelect v-model="pageSize" />

    <div class="mt-6 overflow-x-auto">
      <table class="w-full min-w-[960px] text-left">
        <thead>
          <tr class="border-b border-line-faint">
            <th scope="col" :class="thClass">Kode Voucher</th>
            <th scope="col" :class="thClass">Transaction ID</th>
            <th scope="col" :class="thClass">Mesin</th>
            <th scope="col" :class="thClass" class="text-right">Nominal Asli</th>
            <th scope="col" :class="thClass" class="text-right">Diskon</th>
            <th scope="col" :class="thClass" class="text-right">Dibayar</th>
            <th scope="col" :class="thClass">Status</th>
            <th scope="col" :class="thClass">Waktu</th>
          </tr>
        </thead>
        <tbody :aria-busy="loading" class="text-sm">
          <TableSkeletonRows v-if="loading" :columns="columnCount" />
          <tr v-else-if="error">
            <td :colspan="columnCount" class="py-16 text-center text-ink-muted">
              {{ error }}
              <button type="button" class="ml-2 font-medium text-link hover:underline" @click="$emit('retry')">Coba lagi</button>
            </td>
          </tr>
          <tr v-else-if="!rows.length">
            <td :colspan="columnCount" class="py-16 text-center text-ink-muted">{{ emptyText }}</td>
          </tr>
          <tr
            v-for="row in rows"
            v-else
            :key="row.id"
            class="border-t border-row-line text-ink transition-colors first:border-t-0 hover:bg-row-line"
          >
            <td :class="tdClass" class="whitespace-nowrap">
              <span class="font-mono font-bold text-primary">{{ row.voucher_code }}</span>
              <span v-if="row.owner_name" class="block text-xs text-ink-muted">{{ row.owner_name }}</span>
            </td>
            <td :class="tdClass" class="font-mono text-xs break-all">{{ row.transaction_id ?? '-' }}</td>
            <td :class="tdClass" class="min-w-44">
              <span class="font-semibold text-ink-deep">{{ row.machine_code_snapshot ?? '-' }}</span>
              <span v-if="row.machine_name_snapshot" class="block text-xs text-ink-muted">{{ row.machine_name_snapshot }}</span>
              <span v-if="row.machine_location_snapshot" class="block text-xs text-ink-subtle">{{ row.machine_location_snapshot }}</span>
            </td>
            <td :class="tdClass" class="text-right whitespace-nowrap">{{ money(row.original_amount) }}</td>
            <td :class="tdClass" class="text-right font-semibold whitespace-nowrap text-success-strong">
              -{{ money(row.discount_amount) }}
            </td>
            <td :class="tdClass" class="text-right font-bold whitespace-nowrap">{{ money(row.final_amount) }}</td>
            <td :class="tdClass">
              <span
                :class="[pillClass, row.status === 'applied' ? 'bg-success-soft text-success-strong' : 'bg-danger-soft text-danger-strong']"
              >
                {{ row.status === 'applied' ? 'Terpakai' : 'Dibatalkan' }}
              </span>
            </td>
            <td :class="tdClass" class="whitespace-nowrap">
              <span v-for="line in timeLines(row.created_at)" :key="line" class="block">{{ line }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <EntriesFooter
      v-model:page="page"
      :page-size="pageSize"
      :count="rows.length"
      :total="total"
      :total-pages="totalPages"
      :hidden="loading || !!error"
    />
  </section>
</template>
