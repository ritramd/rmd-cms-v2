<script setup lang="ts">
// OTP numbers issued to Instax buyers and the transactions they were used for (v1 pages/instax-otp-number),
// in the v2 table style (ChangeLogTable). Below lg (phones, tablets) one card per number.
import { computed } from 'vue'
import CardList from '@/components/ui/CardList.vue'
import EntriesFooter from '@/components/ui/EntriesFooter.vue'
import EntriesSelect from '@/components/ui/EntriesSelect.vue'
import TableSkeletonRows from '@/components/ui/TableSkeletonRows.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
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

const { isDesktop } = useBreakpoint()
const firstIndex = computed(() => (page.value - 1) * pageSize.value + 1)

const STATUS_PILL: Record<InstaxTransactionStatus, string> = {
  settlement: 'bg-online-bg text-online-text',
  refund: 'bg-neutral-bg text-neutral-text',
  pending: 'bg-info-bg text-info-text',
}

const thClass = 'px-3 py-4 text-xs font-semibold tracking-[0.6px] whitespace-nowrap text-ink uppercase 2xl:px-6'
const tdClass = 'px-3 py-4 align-top 2xl:px-6'
const pillClass = 'inline-flex rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap'
const columnCount = 6
</script>

<template>
  <CardList
    v-if="!isDesktop"
    v-model:page="page"
    v-model:page-size="pageSize"
    :items="rows"
    :item-key="(row) => row.id"
    label="Nomor OTP"
    :total="total"
    :total-pages="totalPages"
    :loading="loading"
    :error="error"
    :empty-text="emptyText"
    @retry="$emit('retry')"
  >
    <template #default="{ item: row }">
      <div class="flex flex-col gap-2 p-4 text-sm">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="font-bold break-all text-ink-black">{{ row.phone_number ?? '-' }}</p>
            <p class="mt-0.5 text-xs text-ink">OTP <span class="font-mono font-semibold text-ink-black">{{ row.otp }}</span> · {{ row.created_at ?? '-' }}</p>
          </div>
          <span :class="[pillClass, Number(row.redeemed) === 1 ? 'bg-online-bg text-online-text' : 'bg-surface-muted text-ink']">
            {{ Number(row.redeemed) === 1 ? 'Sudah dipakai' : 'Belum dipakai' }}
          </span>
        </div>
        <ul v-if="row.transactions.length" class="flex flex-col gap-2 rounded-xl bg-surface-muted p-3">
          <li v-for="trx in row.transactions" :key="trx.transactionId" class="flex flex-wrap items-center gap-2 text-xs">
            <span class="font-medium break-all text-ink-black">{{ trx.transactionId }}</span>
            <span :class="[pillClass, STATUS_PILL[trx.status] ?? STATUS_PILL.pending]">{{ trx.status }}</span>
            <span class="text-ink">{{ trx.transactionTime ?? '-' }}</span>
          </li>
        </ul>
      </div>
    </template>
  </CardList>
  <section v-else class="rounded-2xl border border-line/50 bg-surface px-4 pt-4 pb-5 md:px-8 md:pt-[29px] md:pb-6 font-inter shadow-card">
    <EntriesSelect v-model="pageSize" />

    <div class="mt-6 overflow-x-auto">
      <table class="w-full min-w-[900px] text-left">
        <thead>
          <tr class="border-b border-line">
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
            <td :colspan="columnCount" class="py-16 text-center text-ink">
              {{ error }}
              <button type="button" class="ml-2 font-medium text-action-hover hover:underline" @click="$emit('retry')">Coba lagi</button>
            </td>
          </tr>
          <tr v-else-if="!rows.length">
            <td :colspan="columnCount" class="py-16 text-center text-ink">{{ emptyText }}</td>
          </tr>
          <tr
            v-for="(row, i) in rows"
            v-else
            :key="row.id"
            class="border-t border-line text-ink transition-colors first:border-t-0 hover:bg-canvas"
          >
            <td :class="tdClass" class="text-ink">{{ firstIndex + i }}</td>
            <td :class="tdClass" class="font-semibold whitespace-nowrap text-ink-black">{{ row.phone_number ?? '-' }}</td>
            <td :class="tdClass" class="font-mono whitespace-nowrap">{{ row.otp }}</td>
            <td :class="tdClass">
              <span
                :class="[pillClass, Number(row.redeemed) === 1 ? 'bg-online-bg text-online-text' : 'bg-surface-muted text-ink']"
              >
                {{ Number(row.redeemed) === 1 ? 'Ya' : 'Tidak' }}
              </span>
            </td>
            <td :class="tdClass" class="whitespace-nowrap">{{ row.created_at ?? '-' }}</td>
            <td :class="tdClass" class="min-w-72">
              <span v-if="!row.transactions.length">-</span>
              <span v-for="trx in row.transactions" v-else :key="trx.transactionId" class="flex flex-wrap items-center gap-2 py-0.5">
                <span class="font-medium break-all text-ink-black">{{ trx.transactionId }}</span>
                <span :class="[pillClass, STATUS_PILL[trx.status] ?? STATUS_PILL.pending]">{{ trx.status }}</span>
                <span class="text-xs text-ink">{{ trx.transactionTime ?? '-' }}</span>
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
