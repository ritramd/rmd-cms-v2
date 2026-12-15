<script setup lang="ts">
// Vouchers made so far (v1 pages/billing-custom, "Riwayat Tagihan Custom"): voucher, package, client, months,
// amount. Cards on phones.
import EntriesFooter from '@/components/ui/EntriesFooter.vue'
import EntriesMore from '@/components/ui/EntriesMore.vue'
import EntriesSelect from '@/components/ui/EntriesSelect.vue'
import TableSkeletonRows from '@/components/ui/TableSkeletonRows.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import type { CustomVoucherRecord } from '@/types/billing'
import { formatRupiah, formatWibDateTime } from '@/utils/format'

defineProps<{
  rows: CustomVoucherRecord[]
  total: number
  totalPages: number
  loading?: boolean
  error?: string | null
}>()

defineEmits<{ retry: [] }>()

const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })

const { isMobile } = useBreakpoint()
const used = (row: CustomVoucherRecord) => Boolean(Number(row.isUsed))

const thClass = 'px-3 py-4 text-xs font-semibold tracking-[0.6px] whitespace-nowrap text-ink uppercase 2xl:px-6'
const tdClass = 'px-3 py-4 2xl:px-6'
const pillClass = 'inline-flex rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap'
const columnCount = 7
</script>

<template>
  <section v-if="isMobile" class="flex flex-col gap-4">
    <h2 class="text-lg font-bold text-ink-black">Voucher yang sudah dibuat</h2>
    <p v-if="error" role="alert" class="rounded-2xl bg-surface px-4 py-12 text-center text-sm text-ink shadow-card">
      {{ error }}
      <button type="button" class="min-h-11 px-3 font-bold text-action-hover hover:underline" @click="$emit('retry')">Coba lagi</button>
    </p>
    <div v-else-if="loading && !rows.length" class="divide-y divide-line rounded-2xl bg-surface shadow-card" aria-busy="true">
      <div v-for="i in 5" :key="i" class="p-4"><div class="h-14 animate-pulse rounded-lg bg-surface-muted" /></div>
    </div>
    <p v-else-if="!rows.length" class="rounded-2xl bg-surface px-4 py-12 text-center text-sm text-ink shadow-card">
      Belum ada voucher yang dibuat.
    </p>
    <template v-else>
      <ul aria-label="Voucher" class="divide-y divide-line overflow-clip rounded-2xl bg-surface shadow-card" :aria-busy="loading">
        <li v-for="row in rows" :key="row.id ?? row.voucher" class="flex flex-col gap-1 p-4">
          <span class="flex items-start justify-between gap-3">
            <span class="min-w-0 text-sm font-bold break-words text-ink-black">{{ row.client ?? '-' }}</span>
            <span :class="[pillClass, 'shrink-0', used(row) ? 'bg-neutral-bg text-neutral-text' : 'bg-online-bg text-online-text']">
              {{ used(row) ? 'Terpakai' : 'Belum dipakai' }}
            </span>
          </span>
          <span class="font-mono text-sm font-bold break-all text-ink-black">{{ row.voucher }}</span>
          <span class="flex items-baseline justify-between gap-3 text-xs text-ink">
            <span>{{ row.subscription_level ?? '-' }} · {{ row.duration ?? '-' }} bulan</span>
            <span class="text-sm font-bold whitespace-nowrap text-ink-black tabular-nums">{{ formatRupiah(row.billingAmount) }}</span>
          </span>
          <span class="text-xs text-ink">{{ formatWibDateTime(row.updated_at) }}</span>
        </li>
      </ul>
      <EntriesMore
        v-model:page="page"
        v-model:page-size="pageSize"
        :count="rows.length"
        :total="total"
        :total-pages="totalPages"
        :loading="loading"
      />
    </template>
  </section>
  <section v-else class="min-w-0 rounded-2xl border border-line/50 bg-surface px-4 pt-4 pb-5 md:px-8 md:pt-[29px] md:pb-6 font-inter shadow-card">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <h2 class="text-lg font-bold text-ink-black">Voucher yang sudah dibuat</h2>
      <EntriesSelect v-model="pageSize" />
    </div>

    <div class="mt-6 overflow-x-auto">
      <table class="w-full min-w-[820px] text-left">
        <thead>
          <tr class="border-b border-line">
            <th scope="col" :class="thClass">Voucher</th>
            <th scope="col" :class="thClass">Status</th>
            <th scope="col" :class="thClass">Paket</th>
            <th scope="col" :class="thClass">Client</th>
            <th scope="col" :class="thClass" class="text-center">Durasi</th>
            <th scope="col" :class="thClass" class="text-right">Jumlah</th>
            <th scope="col" :class="thClass">Diperbarui</th>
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
            <td :colspan="columnCount" class="py-16 text-center text-ink">Belum ada voucher yang dibuat.</td>
          </tr>
          <tr
            v-for="row in rows"
            v-else
            :key="row.id ?? row.voucher"
            class="border-t border-line text-ink transition-colors first:border-t-0 hover:bg-canvas"
          >
            <td :class="tdClass" class="font-mono font-bold whitespace-nowrap text-ink-black">{{ row.voucher }}</td>
            <td :class="tdClass">
              <span :class="[pillClass, used(row) ? 'bg-neutral-bg text-neutral-text' : 'bg-online-bg text-online-text']">
                {{ used(row) ? 'Terpakai' : 'Belum dipakai' }}
              </span>
            </td>
            <td :class="tdClass">{{ row.subscription_level ?? '-' }}</td>
            <td :class="tdClass" class="min-w-48">{{ row.client ?? '-' }}</td>
            <td :class="tdClass" class="text-center">{{ row.duration ?? '-' }} bln</td>
            <td :class="tdClass" class="text-right font-semibold whitespace-nowrap text-ink-black tabular-nums">{{ formatRupiah(row.billingAmount) }}</td>
            <td :class="tdClass" class="whitespace-nowrap">{{ formatWibDateTime(row.updated_at) }}</td>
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
