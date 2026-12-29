<script setup lang="ts">
// Per Periode: sales of all machines summed per day, month or year (v1 components/sales-recap/period-tab).
import { computed, ref, watch } from 'vue'
import RecapDetailHeader from '@/components/sales-recap/RecapDetailHeader.vue'
import RecapPanel from '@/components/sales-recap/RecapPanel.vue'
import RecapStatCard from '@/components/sales-recap/RecapStatCard.vue'
import RecapTrendChart from '@/components/sales-recap/RecapTrendChart.vue'
import SalesRecapTable from '@/components/sales-recap/SalesRecapTable.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppSwitch from '@/components/ui/AppSwitch.vue'
import StatePanel from '@/components/ui/StatePanel.vue'
import { useQueryData } from '@/composables/useQueryData'
import { fetchSalesRecap } from '@/services/salesRecap'
import type { SalesRecapGroupBy, SalesRecapRow } from '@/types/salesRecap'
import { formatRupiah } from '@/utils/format'
import { downloadRecapXlsx, recapExcelInfo, type RecapExcelColumn } from '@/utils/recapExcel'
import { downloadRecapPdf } from '@/utils/recapPdf'
import { formatCount, formatLoadedAt, formatRecapPeriodShort, formatRecapRange, RECAP_GROUPS } from '@/utils/salesRecap'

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
const visibleRows = computed(() => (hideEmpty.value ? sellingRows.value : rows.value))
const group = computed(() => RECAP_GROUPS[props.groupBy])

// ── Chart: long ranges by day are shown a window at a time, 0 is the newest; the table has the whole range ──
const CHART_DAYS = 90
const chartPage = ref(0)
const chartPages = computed(() => (props.groupBy === 'day' ? Math.ceil(rows.value.length / CHART_DAYS) : 1))
const chartRows = computed(() => {
  if (chartPages.value <= 1) return rows.value
  const end = rows.value.length - chartPage.value * CHART_DAYS
  return rows.value.slice(Math.max(0, end - CHART_DAYS), end)
})

const loadedAt = ref('')
watch(data, (recap) => {
  if (recap) loadedAt.value = formatLoadedAt()
  chartPage.value = 0
})

/** Both files hold the same rows. */
function report() {
  if (!data.value) return null
  return {
    file: `Rekap_Periode_${props.startDate}_${props.endDate}.xlsx`,
    info: recapExcelInfo(props.startDate, props.endDate, loadedAt.value, [
      ['Kelompok', group.value.label],
      ['Periode kosong', hideEmpty.value ? 'Disembunyikan' : 'Ditampilkan'],
    ]),
    columns: [
      { header: 'Periode', key: 'period', width: 18 },
      { header: 'Transaksi', key: 'transactions', width: 12 },
      { header: 'Qty', key: 'qty', width: 10 },
      { header: 'Total (Gross)', key: 'gross', width: 18, rupiah: true },
      { header: 'Mesin Bertransaksi', key: 'machines', width: 18 },
    ] satisfies RecapExcelColumn<keyof SalesRecapRow>[],
    rows: visibleRows.value,
    total: { ...data.value.summary, period: 'TOTAL' },
  }
}

async function downloadRows() {
  const table = report()
  if (table) await downloadRecapXlsx(table)
}

async function downloadPdf() {
  const table = report()
  if (!table) return
  await downloadRecapPdf({
    ...table,
    title: 'Rekap Penjualan per Periode',
    chart: {
      title: `Tren Penjualan (Gross) per ${group.value.unit}`,
      kind: 'columns',
      points: visibleRows.value.map((row) => ({ label: formatRecapPeriodShort(row.period, props.groupBy), value: row.gross })),
    },
  })
}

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
          class="min-h-11 rounded-md px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-action-hover lg:min-h-9"
          :class="groupBy === id ? 'bg-selected-bg text-selected-text' : 'text-ink hover:bg-surface-muted'"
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
        <div v-if="chartPages > 1" class="flex items-center justify-end gap-2 font-inter text-sm text-ink">
          <AppButton
            class="min-h-11 justify-center lg:min-h-9"
            :aria-label="`${CHART_DAYS} hari sebelumnya`"
            :disabled="chartPage >= chartPages - 1"
            @click="chartPage++"
          >
            ‹
          </AppButton>
          <span aria-live="polite">{{ formatRecapRange(chartRows[0].period, chartRows[chartRows.length - 1].period) }}</span>
          <AppButton
            class="min-h-11 justify-center lg:min-h-9"
            :aria-label="`${CHART_DAYS} hari berikutnya`"
            :disabled="chartPage === 0"
            @click="chartPage--"
          >
            ›
          </AppButton>
        </div>
        <RecapTrendChart :key="chartPage" data-tour="recap-chart" :rows="chartRows" :group-by="groupBy" />
        <RecapDetailHeader
          title="Rincian per periode"
          :subtitle="`${formatRecapRange(startDate, endDate)} · ${formatCount(visibleRows.length)} ${group.unit} · Dimuat ${loadedAt}`"
          :download="downloadRows"
          :download-pdf="downloadPdf"
        />
        <label class="flex w-fit cursor-pointer items-center gap-3 text-sm text-ink max-lg:min-h-11">
          <AppSwitch v-model="hideEmpty" label="Sembunyikan periode tanpa penjualan" />
          Sembunyikan periode tanpa penjualan
        </label>
        <SalesRecapTable
          data-tour="recap-table"
          :rows="visibleRows"
          :summary="data?.summary ?? null"
          :group-by="groupBy"
          :group-label="group.label"
        />
      </template>
    </RecapPanel>
  </div>
</template>
