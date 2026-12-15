<script setup lang="ts">
// Rekap Penjualan per period with its TOTAL row (v1 components/sales-recap/period-tab ElTable), in the table
// style of Vending Sales detail (MachineSalesTable, Figma 1097:33488). Phones get a list.
import { ref, watch } from 'vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import type { SalesRecapGroupBy, SalesRecapRow, SalesRecapSummary } from '@/types/salesRecap'
import { formatRupiah } from '@/utils/format'
import { formatCount, formatRecapPeriod } from '@/utils/salesRecap'

const props = defineProps<{
  rows: SalesRecapRow[]
  summary: SalesRecapSummary | null
  groupBy: SalesRecapGroupBy
  /** e.g. "Harian", for the period column. */
  groupLabel: string
}>()

/** A month of days. */
const LIST_STEP = 31

const { isMobile } = useBreakpoint()

const listCount = ref(LIST_STEP)
watch(
  () => props.rows,
  () => (listCount.value = LIST_STEP),
)

const thClass = 'px-6 py-4 text-xs font-semibold tracking-[0.6px] whitespace-nowrap text-ink-placeholder uppercase'
const tdClass = 'px-6 py-4 whitespace-nowrap'
</script>

<template>
  <div v-if="isMobile" class="flex flex-col gap-3 font-inter">
    <ul
      aria-label="Rincian per periode"
      class="divide-y divide-line-soft overflow-clip rounded-2xl bg-surface text-sm shadow-card"
    >
      <li
        v-for="row in rows.slice(0, listCount)"
        :key="row.period"
        class="flex items-start justify-between gap-3 px-4 py-3"
      >
        <span :class="row.transactions ? 'text-ink-strong' : 'text-ink-muted'">
          {{ formatRecapPeriod(row.period, groupBy) }}
        </span>
        <span class="shrink-0 text-right">
          <span class="block font-semibold" :class="row.transactions ? 'text-ink-strong' : 'text-ink-muted'">
            {{ formatRupiah(row.gross) }}
          </span>
          <span class="block text-xs text-ink-muted">
            {{ formatCount(row.transactions) }} trx · {{ formatCount(row.qty) }} qty
          </span>
        </span>
      </li>
    </ul>
    <button
      v-if="rows.length > listCount"
      type="button"
      class="min-h-11 w-full rounded-xl border border-line bg-surface text-sm font-bold text-primary-hover focus-visible:outline-2 focus-visible:outline-primary"
      @click="listCount += LIST_STEP"
    >
      Tampilkan lebih banyak ({{ formatCount(rows.length - listCount) }} lagi)
    </button>
  </div>
  <section v-else class="rounded-2xl border border-line-faint/50 bg-surface px-8 pt-4 pb-6 font-inter shadow-card">
    <div class="max-h-[600px] overflow-auto">
      <table class="w-full min-w-[720px] text-left">
        <thead class="sticky top-0 bg-surface">
          <tr class="border-b border-line-faint">
            <th scope="col" :class="thClass">Periode ({{ groupLabel }})</th>
            <th scope="col" :class="thClass" class="text-right">Transaksi</th>
            <th scope="col" :class="thClass" class="text-right">Qty</th>
            <th scope="col" :class="thClass" class="text-right">Total (Gross)</th>
            <th scope="col" :class="thClass" class="text-right">Mesin Bertransaksi</th>
          </tr>
        </thead>
        <tbody class="text-sm">
          <tr
            v-for="row in rows"
            :key="row.period"
            class="border-t border-row-line transition-colors first:border-t-0 hover:bg-row-line"
            :class="row.transactions ? 'text-ink' : 'text-ink-muted'"
          >
            <td :class="tdClass">{{ formatRecapPeriod(row.period, groupBy) }}</td>
            <td :class="tdClass" class="text-right">{{ formatCount(row.transactions) }}</td>
            <td :class="tdClass" class="text-right">{{ formatCount(row.qty) }}</td>
            <td :class="tdClass" class="text-right font-semibold">{{ formatRupiah(row.gross) }}</td>
            <td :class="tdClass" class="text-right">{{ formatCount(row.machines) }}</td>
          </tr>
        </tbody>
        <tfoot v-if="summary" class="sticky bottom-0 bg-surface text-sm font-bold text-ink-strong">
          <tr class="border-t-2 border-line-faint">
            <th scope="row" :class="tdClass" class="text-left">TOTAL</th>
            <td :class="tdClass" class="text-right">{{ formatCount(summary.transactions) }}</td>
            <td :class="tdClass" class="text-right">{{ formatCount(summary.qty) }}</td>
            <td :class="tdClass" class="text-right">{{ formatRupiah(summary.gross) }}</td>
            <td :class="tdClass" class="text-right">
              {{ formatCount(summary.machines) }} / {{ formatCount(summary.totalMachines) }}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  </section>
</template>
