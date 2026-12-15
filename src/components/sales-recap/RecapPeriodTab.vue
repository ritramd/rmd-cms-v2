<script setup lang="ts">
// Per Periode: sales of all machines summed per day, month or year (v1 components/sales-recap/period-tab).
import { computed, ref } from 'vue'
import RecapPanel from '@/components/sales-recap/RecapPanel.vue'
import RecapStatCard from '@/components/sales-recap/RecapStatCard.vue'
import RecapTrendChart from '@/components/sales-recap/RecapTrendChart.vue'
import SalesRecapTable from '@/components/sales-recap/SalesRecapTable.vue'
import AppSwitch from '@/components/ui/AppSwitch.vue'
import StatePanel from '@/components/ui/StatePanel.vue'
import { useQueryData } from '@/composables/useQueryData'
import { fetchSalesRecap } from '@/services/salesRecap'
import type { SalesRecapGroupBy } from '@/types/salesRecap'
import { formatRupiah } from '@/utils/format'
import { formatCount, RECAP_GROUPS } from '@/utils/salesRecap'

const props = defineProps<{
  startDate: string
  endDate: string
  groupBy: SalesRecapGroupBy
}>()

defineEmits<{ 'update:groupBy': [groupBy: SalesRecapGroupBy] }>()

const { data, loading, error, reload } = useQueryData(
  () => ({ groupBy: props.groupBy, startDate: props.startDate, endDate: props.endDate }),
  fetchSalesRecap,
  'Gagal memuat rekap penjualan.',
)

const hideEmpty = ref(false)
const rows = computed(() => data.value?.data ?? [])
const sellingRows = computed(() => rows.value.filter((row) => row.transactions > 0))
const group = computed(() => RECAP_GROUPS[props.groupBy])

const stats = computed(() => {
  const summary = data.value?.summary
  if (!summary) return null
  const { unit } = group.value
  const idle = summary.totalMachines - summary.machines
  const average = (count: number) => formatRupiah(count ? Math.round(summary.gross / count) : 0)
  return {
    gross: { value: formatRupiah(summary.gross), hint: `Rata-rata ${average(rows.value.length)} / ${unit}` },
    transactions: { value: formatCount(summary.transactions), hint: `± ${average(summary.transactions)} / transaksi` },
    qty: {
      value: formatCount(summary.qty),
      hint: `${formatCount(sellingRows.value.length)} dari ${formatCount(rows.value.length)} ${unit} ada penjualan`,
    },
    machines: {
      value: `${formatCount(summary.machines)} / ${formatCount(summary.totalMachines)}`,
      hint: idle > 0 ? `${formatCount(idle)} mesin tanpa penjualan` : 'Semua mesin bertransaksi',
      warn: idle > 0,
    },
  }
})
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-wrap items-center gap-3 font-inter" data-tour="recap-group">
      <span id="recap-group-label" class="text-sm text-ink">Kelompokkan per</span>
      <div role="group" aria-labelledby="recap-group-label" class="flex rounded-lg border border-line bg-surface p-0.5">
        <button
          v-for="(item, id) in RECAP_GROUPS"
          :key="id"
          type="button"
          :aria-pressed="groupBy === id"
          class="min-h-11 rounded-md px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary-hover lg:min-h-9"
          :class="groupBy === id ? 'bg-primary-soft text-primary-hover' : 'text-ink hover:bg-surface-muted'"
          @click="$emit('update:groupBy', id)"
        >
          {{ item.label }}
        </button>
      </div>
    </div>

    <RecapPanel :loading="loading" :error="error" error-title="Gagal memuat rekap" @retry="reload">
      <div v-if="stats" class="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <RecapStatCard class="max-md:col-span-2" label="Total Penjualan (Gross)" v-bind="stats.gross" />
        <RecapStatCard label="Transaksi" v-bind="stats.transactions" />
        <RecapStatCard label="Qty Terjual" v-bind="stats.qty" />
        <RecapStatCard class="max-md:col-span-2" label="Mesin Bertransaksi" v-bind="stats.machines" />
      </div>

      <StatePanel
        v-if="!sellingRows.length"
        title="Belum ada penjualan"
        description="Tidak ada transaksi settlement pada rentang tanggal ini. Coba pilih rentang lain."
      />
      <template v-else>
        <RecapTrendChart :rows="rows" :group-by="groupBy" />
        <label class="flex w-fit cursor-pointer items-center gap-3 text-sm text-ink max-lg:min-h-11">
          <AppSwitch v-model="hideEmpty" label="Sembunyikan periode tanpa penjualan" />
          Sembunyikan periode tanpa penjualan
        </label>
        <SalesRecapTable
          data-tour="recap-table"
          :rows="hideEmpty ? sellingRows : rows"
          :summary="data?.summary ?? null"
          :group-by="groupBy"
          :group-label="group.label"
        />
      </template>
    </RecapPanel>
  </div>
</template>
