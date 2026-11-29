<script setup lang="ts">
// Purchases made with one member card (v1 pages/membership-redeem).
import type { MemberRedeem } from '@/types/membership'
import { formatWibDateTime } from '@/utils/format'

defineProps<{
  rows: MemberRedeem[]
  loading?: boolean
  error?: string | null
  emptyText: string
}>()

const thClass = 'px-3 py-4 text-xs font-semibold tracking-[0.6px] whitespace-nowrap text-ink-placeholder uppercase 2xl:px-6'
const tdClass = 'px-3 py-4 2xl:px-6'
</script>

<template>
  <section class="rounded-2xl border border-line-faint/50 bg-surface px-8 py-6 font-inter shadow-card">
    <div class="overflow-x-auto">
      <table class="w-full min-w-[640px] text-left">
        <thead>
          <tr class="border-b border-line-faint">
            <th scope="col" :class="thClass">No</th>
            <th scope="col" :class="thClass">Produk</th>
            <th scope="col" :class="thClass">Mesin</th>
            <th scope="col" :class="thClass">Waktu Transaksi</th>
          </tr>
        </thead>
        <tbody :aria-busy="loading" class="text-sm">
          <tr v-if="loading">
            <td colspan="4" class="py-16 text-center text-ink-muted">Mencari transaksi…</td>
          </tr>
          <tr v-else-if="error">
            <td colspan="4" class="py-16 text-center text-ink-muted">{{ error }}</td>
          </tr>
          <tr v-else-if="!rows.length">
            <td colspan="4" class="py-16 text-center text-ink-muted">{{ emptyText }}</td>
          </tr>
          <tr
            v-for="(row, i) in rows"
            v-else
            :key="i"
            class="border-t border-row-line text-ink transition-colors first:border-t-0 hover:bg-row-line"
          >
            <td :class="tdClass" class="text-ink-muted">{{ i + 1 }}</td>
            <td :class="tdClass" class="font-semibold text-ink-deep">{{ row.product ?? '-' }}</td>
            <td :class="tdClass">
              {{ row.vending ?? '-' }}
              <span v-if="row.vmcode" class="block text-xs text-ink-muted">{{ row.vmcode }}</span>
            </td>
            <td :class="tdClass" class="whitespace-nowrap">{{ formatWibDateTime(row.transaction_time) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
