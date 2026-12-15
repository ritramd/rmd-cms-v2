<script setup lang="ts">
// OTP numbers issued to Instax buyers and the transactions they were used for (v1 pages/instax-otp-number),
// in the v2 table style (ChangeLogTable).
import { computed } from 'vue'
import EntriesFooter from '@/components/ui/EntriesFooter.vue'
import EntriesSelect from '@/components/ui/EntriesSelect.vue'
import TableSkeletonRows from '@/components/ui/TableSkeletonRows.vue'
import type { InstaxOtp, InstaxTransactionStatus } from '@/types/instax'

defineProps<{
  rows: InstaxOtp[]
  total: number
  totalPages: number
  loading?: boolean
  error?: string | null
  emptyText: string
}>()

defineEmits<{ retry: [] }>()

const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })

const firstIndex = computed(() => (page.value - 1) * pageSize.value + 1)

const STATUS_PILL: Record<InstaxTransactionStatus, string> = {
  settlement: 'bg-success-soft text-success-strong',
  refund: 'bg-danger-soft text-danger-strong',
  pending: 'bg-surface-muted text-ink',
}

const thClass = 'px-3 py-4 text-xs font-semibold tracking-[0.6px] whitespace-nowrap text-ink-placeholder uppercase 2xl:px-6'
const tdClass = 'px-3 py-4 align-top 2xl:px-6'
const pillClass = 'inline-flex rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap'
const columnCount = 6
</script>

<template>
  <section class="rounded-2xl border border-line-faint/50 bg-surface px-4 pt-4 pb-5 md:px-8 md:pt-[29px] md:pb-6 font-inter shadow-card">
    <EntriesSelect v-model="pageSize" />

    <div class="mt-6 overflow-x-auto">
      <table class="w-full min-w-[900px] text-left">
        <thead>
          <tr class="border-b border-line-faint">
            <th scope="col" :class="thClass">No</th>
            <th scope="col" :class="thClass">Nomor HP</th>
            <th scope="col" :class="thClass">OTP</th>
            <th scope="col" :class="thClass">Redeemed</th>
            <th scope="col" :class="thClass">Dibuat</th>
            <th scope="col" :class="thClass">Transaksi</th>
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
            v-for="(row, i) in rows"
            v-else
            :key="row.id"
            class="border-t border-row-line text-ink transition-colors first:border-t-0 hover:bg-row-line"
          >
            <td :class="tdClass" class="text-ink-muted">{{ firstIndex + i }}</td>
            <td :class="tdClass" class="font-semibold whitespace-nowrap text-ink-deep">{{ row.phone_number ?? '-' }}</td>
            <td :class="tdClass" class="font-mono whitespace-nowrap">{{ row.otp }}</td>
            <td :class="tdClass">
              <span
                :class="[pillClass, Number(row.redeemed) === 1 ? 'bg-success-soft text-success-strong' : 'bg-surface-muted text-ink']"
              >
                {{ Number(row.redeemed) === 1 ? 'Ya' : 'Tidak' }}
              </span>
            </td>
            <td :class="tdClass" class="whitespace-nowrap">{{ row.created_at ?? '-' }}</td>
            <td :class="tdClass" class="min-w-72">
              <span v-if="!row.transactions.length">-</span>
              <span v-for="trx in row.transactions" v-else :key="trx.transactionId" class="flex flex-wrap items-center gap-2 py-0.5">
                <span class="font-medium break-all text-ink-strong">{{ trx.transactionId }}</span>
                <span :class="[pillClass, STATUS_PILL[trx.status] ?? STATUS_PILL.pending]">{{ trx.status }}</span>
                <span class="text-xs text-ink-muted">{{ trx.transactionTime ?? '-' }}</span>
              </span>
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
