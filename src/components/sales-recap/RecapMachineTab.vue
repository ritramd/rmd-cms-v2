<script setup lang="ts">
// Per Mesin: every machine the account has, also those without sales (v1 components/sales-recap/machine-tab).
import { computed, ref, useTemplateRef, watch } from 'vue'
import HeaderSearchField from '@/components/layout/HeaderSearchField.vue'
import RecapDetailHeader from '@/components/sales-recap/RecapDetailHeader.vue'
import RecapMachineBars from '@/components/sales-recap/RecapMachineBars.vue'
import RecapPanel from '@/components/sales-recap/RecapPanel.vue'
import RecapRankList from '@/components/sales-recap/RecapRankList.vue'
import RecapStatCard from '@/components/sales-recap/RecapStatCard.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import StatePanel from '@/components/ui/StatePanel.vue'
import { useQueryData } from '@/composables/useQueryData'
import { fetchMachineRecap } from '@/services/salesRecap'
import type { RecapRankRow, RecapRankSort } from '@/types/salesRecap'
import { formatRupiah } from '@/utils/format'
import { downloadRecapXlsx, recapExcelInfo, type RecapExcelColumn } from '@/utils/recapExcel'
import { downloadRecapPdf } from '@/utils/recapPdf'
import {
  formatCount,
  formatLoadedAt,
  formatRecapPercent,
  formatRecapRange,
  recapPercent,
  sortRankRows,
} from '@/utils/salesRecap'

const props = defineProps<{
  startDate: string
  endDate: string
}>()

const emit = defineEmits<{
  /** Show this machine's products. */
  drill: [machineId: number]
}>()

const { data, loading, error, reload } = useQueryData(
  () => ({ startDate: props.startDate, endDate: props.endDate }),
  fetchMachineRecap,
  'Gagal memuat rekap penjualan per mesin.',
)

const loadedAt = ref('')
watch(data, (recap) => recap && (loadedAt.value = formatLoadedAt()))

const FILTERS = { all: 'Semua mesin', active: 'Hanya yang ada penjualan', idle: 'Hanya tanpa penjualan' }
const keyword = ref('')
const show = ref<keyof typeof FILTERS>('all')
const sort = ref<RecapRankSort>('gross-desc')

const rows = computed<RecapRankRow[]>(() =>
  (data.value?.data ?? []).map((row, i) => ({
    id: row.machine_id,
    rank: i + 1, // the API sends best sellers first
    name: row.code,
    detail: row.name,
    transactions: row.transactions,
    qty: row.qty,
    products: row.products,
    gross: row.gross,
    canOpen: row.transactions > 0,
  })),
)
const visibleRows = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  const matches = rows.value.filter(
    (row) =>
      (show.value === 'all' || row.transactions > 0 === (show.value === 'active')) &&
      (!q || row.name.toLowerCase().includes(q) || row.detail?.toLowerCase().includes(q)),
  )
  return sortRankRows(matches, sort.value)
})
const idleCount = computed(() => rows.value.filter((row) => !row.transactions).length)

/** Totals of the table: the report's, or of the rows left after searching and filtering. */
const filtered = computed(() => Boolean(keyword.value.trim()) || show.value !== 'all')
const totals = computed(() => {
  const summary = data.value?.summary
  if (!summary) return null
  if (!filtered.value) {
    const label = `TOTAL (${formatCount(summary.machines)}/${formatCount(summary.totalMachines)} mesin aktif)`
    return { label, ...summary, products: summary.products as number | null }
  }
  const sum = (key: 'transactions' | 'qty' | 'gross') => visibleRows.value.reduce((total, row) => total + row[key], 0)
  // Machines sell the same products, so those can't be added up.
  return { label: 'Total hasil tabel', transactions: sum('transactions'), qty: sum('qty'), gross: sum('gross'), products: null }
})

/** Both files hold the same rows. */
function report() {
  if (!totals.value) return null
  return {
    file: `Rekap_Mesin_${props.startDate}_${props.endDate}.xlsx`,
    info: recapExcelInfo(props.startDate, props.endDate, loadedAt.value, [
      ['Mesin', FILTERS[show.value]],
      ['Pencarian', keyword.value.trim() || '-'],
    ]),
    columns: [
      { header: 'Kode Mesin', key: 'name', width: 28 },
      { header: 'Nama / Lokasi', key: 'detail', width: 40 },
      { header: 'Transaksi', key: 'transactions', width: 12 },
      { header: 'Qty', key: 'qty', width: 10 },
      { header: 'Jenis Produk', key: 'products', width: 14 },
      { header: 'Total (Gross)', key: 'gross', width: 18, rupiah: true },
    ] satisfies RecapExcelColumn<keyof RecapRankRow>[],
    rows: visibleRows.value,
    total: { ...totals.value, name: totals.value.label },
  }
}

async function downloadRows() {
  const table = report()
  if (table) await downloadRecapXlsx(table)
}

async function downloadPdf() {
  const table = report()
  if (!table) return
  const top = sortRankRows(visibleRows.value.filter((row) => row.gross > 0), 'gross-desc').slice(0, 10)
  await downloadRecapPdf({
    ...table,
    title: 'Rekap Penjualan per Mesin',
    chart: {
      title: `${top.length} Mesin dengan Penjualan Tertinggi (Gross)`,
      kind: 'bars',
      points: top.map((row) => ({ label: row.name, value: row.gross })),
    },
  })
}

const detail = useTemplateRef('detail')
function showIdle() {
  keyword.value = ''
  show.value = 'idle'
  ;(detail.value?.$el as HTMLElement | undefined)?.scrollIntoView({ behavior: 'smooth' })
}

const stats = computed(() => {
  const summary = data.value?.summary
  if (!summary) return null
  const idle = idleCount.value
  const top = rows.value[0]?.gross ? rows.value[0] : null
  return {
    gross: {
      value: formatRupiah(summary.gross),
      hint: `${formatCount(summary.transactions)} transaksi · ${formatCount(summary.qty)} qty`,
    },
    machines: {
      value: `${formatCount(summary.machines)} / ${formatCount(summary.totalMachines)}`,
      hint: idle ? `${formatCount(idle)} mesin tanpa penjualan` : 'Semua mesin bertransaksi',
      warn: idle > 0,
    },
    average: { value: formatRupiah(summary.machines ? Math.round(summary.gross / summary.machines) : 0) },
    top: {
      value: top?.name ?? '-',
      hint: top ? `${top.detail} · ${formatRecapPercent(recapPercent(top.gross, summary.gross))} dari total` : undefined,
    },
  }
})
</script>

<template>
  <RecapPanel :loading="loading" :error="error" error-title="Gagal memuat rekap per mesin" @retry="reload">
    <div v-if="stats" class="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <RecapStatCard class="max-md:col-span-2" label="Total Penjualan (Gross)" v-bind="stats.gross" />
      <RecapStatCard label="Mesin Bertransaksi" v-bind="stats.machines" />
      <RecapStatCard label="Rata-rata per Mesin Aktif" v-bind="stats.average" />
      <RecapStatCard class="max-md:col-span-2" label="Mesin Terlaris" v-bind="stats.top" />
    </div>

    <StatePanel
      v-if="!rows.length"
      title="Belum ada mesin"
      description="Akun Anda belum memiliki vending machine yang bisa direkap."
    />
    <template v-else-if="data && totals">
      <RecapMachineBars
        :machines="data.data"
        :idle-count="idleCount"
        @drill="emit('drill', $event)"
        @show-idle="showIdle"
      />
      <RecapDetailHeader
        ref="detail"
        title="Rincian per mesin"
        :subtitle="`${formatRecapRange(startDate, endDate)} · Dimuat ${loadedAt}`"
        :disabled="!visibleRows.length"
        :download="downloadRows"
        :download-pdf="downloadPdf"
      />
      <div class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <HeaderSearchField v-model="keyword" placeholder="Cari kode / lokasi mesin" class="md:w-80" />
        <div class="md:w-64">
          <AppSelect
            v-model="show"
            aria-label="Tampilkan mesin"
            class="h-11 w-full rounded-lg border border-control-border bg-surface px-3 font-inter text-sm text-ink-black outline-none focus:border-action-hover focus:ring-2 focus:ring-action-hover/20"
          >
            <option v-for="(label, value) in FILTERS" :key="value" :value="value">{{ label }}</option>
          </AppSelect>
        </div>
      </div>
      <RecapRankList
        v-model:sort="sort"
        data-tour="recap-table"
        :rows="visibleRows"
        :total-rows="rows.length"
        noun="mesin"
        name-label="Mesin"
        :total-label="totals.label"
        :totals="totals"
        :report-gross="data.summary.gross"
        open-label="Lihat produk"
        @open="emit('drill', Number($event.id))"
      />
    </template>
  </RecapPanel>
</template>
