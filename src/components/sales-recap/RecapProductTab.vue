<script setup lang="ts">
// Per Produk: what sold, over all machines or one of them (v1 components/sales-recap/product-tab).
import { computed, ref, shallowRef, useTemplateRef, watch } from 'vue'
import HeaderSearchField from '@/components/layout/HeaderSearchField.vue'
import RecapDetailHeader from '@/components/sales-recap/RecapDetailHeader.vue'
import RecapPanel from '@/components/sales-recap/RecapPanel.vue'
import RecapProductDonut from '@/components/sales-recap/RecapProductDonut.vue'
import RecapRankList from '@/components/sales-recap/RecapRankList.vue'
import RecapStatCard from '@/components/sales-recap/RecapStatCard.vue'
import MachineSearchField from '@/components/sales/MachineSearchField.vue'
import StatePanel from '@/components/ui/StatePanel.vue'
import { useQueryData } from '@/composables/useQueryData'
import { fetchMachineRecap, fetchProductRecap } from '@/services/salesRecap'
import type { RecapRankRow, RecapRankSort } from '@/types/salesRecap'
import type { SalesMachine } from '@/types/sales'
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

/** Only this machine's products; its code is unknown when it comes from the URL. */
const machineId = defineModel<number | null>('machineId', { required: true })

const { data, loading, error, reload } = useQueryData(
  () => ({ startDate: props.startDate, endDate: props.endDate, machineId: machineId.value ?? undefined }),
  fetchProductRecap,
  'Gagal memuat rekap penjualan per produk.',
)

// The machine list is only needed to pick one, or to name the one in the URL.
const machines = shallowRef<SalesMachine[]>([])
let machinesRequested = false
async function loadMachines() {
  if (machinesRequested) return
  machinesRequested = true
  try {
    const recap = await fetchMachineRecap({ startDate: props.startDate, endDate: props.endDate })
    machines.value = (recap?.data ?? [])
      .filter((machine) => machine.code !== '-') // sales of a machine that no longer exists
      .map((machine) => ({ id: machine.machine_id, code: machine.code, name: machine.name }))
      .sort((a, b) => a.code.localeCompare(b.code, 'id'))
  } catch {
    machinesRequested = false // the next focus tries again
  }
}

const machine = computed(() => machines.value.find((item) => item.id === machineId.value))
const machineSearch = ref('')
watch(machineId, (id) => id && void loadMachines(), { immediate: true })
watch([machineId, machine], () => (machineSearch.value = machine.value?.code ?? ''), { immediate: true })
watch(machineSearch, (text) => {
  if (!text && machine.value) machineId.value = null
})

const loadedAt = ref('')
watch(data, (recap) => recap && (loadedAt.value = formatLoadedAt()))

const keyword = ref('')
const sort = ref<RecapRankSort>('gross-desc')
const rows = computed<RecapRankRow[]>(() =>
  (data.value?.data ?? []).map((row, i) => ({
    id: `${row.product_id}-${row.product}`,
    rank: i + 1, // the API sends best sellers first
    name: row.product,
    detail: row.sku,
    transactions: row.transactions,
    qty: row.qty,
    gross: row.gross,
  })),
)
const visibleRows = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  const matches = q
    ? rows.value.filter((row) => row.name.toLowerCase().includes(q) || row.detail?.toLowerCase().includes(q))
    : rows.value
  return sortRankRows(matches, sort.value)
})

/** Totals of the table: the report's, or of the products found while searching. */
const totals = computed(() => {
  const summary = data.value?.summary
  if (!summary) return null
  if (!keyword.value.trim()) {
    const { transactions, qty, gross } = summary
    return { label: `TOTAL (${formatCount(summary.products)} produk)`, transactions: transactions as number | null, qty, gross }
  }
  const sum = (key: 'qty' | 'gross') => visibleRows.value.reduce((total, row) => total + row[key], 0)
  // One transaction can hold several products, so those can't be added up.
  return { label: 'Total hasil tabel', transactions: null, qty: sum('qty'), gross: sum('gross') }
})

const machineLabel = computed(() => (machineId.value ? (machine.value?.code ?? `Mesin #${machineId.value}`) : 'Semua mesin'))

/** Both files hold the same rows. */
function report() {
  if (!totals.value) return null
  const machinePart = machineId.value ? `_${machine.value?.code ?? machineId.value}` : ''
  return {
    file: `Rekap_Produk${machinePart}_${props.startDate}_${props.endDate}.xlsx`,
    info: recapExcelInfo(props.startDate, props.endDate, loadedAt.value, [
      ['Mesin', machineLabel.value],
      ['Pencarian', keyword.value.trim() || '-'],
    ]),
    columns: [
      { header: 'Produk', key: 'name', width: 40 },
      { header: 'SKU', key: 'detail', width: 20 },
      { header: 'Transaksi', key: 'transactions', width: 12 },
      { header: 'Qty', key: 'qty', width: 10 },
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
    title: 'Rekap Penjualan per Produk',
    chart: {
      title: `${top.length} Produk dengan Penjualan Tertinggi (Gross)`,
      kind: 'bars',
      points: top.map((row) => ({ label: row.name, value: row.gross })),
    },
  })
}

const detail = useTemplateRef('detail')
function showAll() {
  keyword.value = ''
  ;(detail.value?.$el as HTMLElement | undefined)?.scrollIntoView({ behavior: 'smooth' })
}

/** How many of the best sellers make up 80% of sales. */
const paretoCount = computed(() => {
  const target = (data.value?.summary.gross ?? 0) * 0.8
  let sum = 0
  const index = rows.value.findIndex((row) => (sum += row.gross) >= target)
  return target > 0 ? index + 1 : 0
})

const stats = computed(() => {
  const summary = data.value?.summary
  if (!summary) return null
  // Most units sold, which can be another product than the one with the highest sales.
  const top = rows.value.reduce<RecapRankRow | null>((best, row) => (row.qty > (best?.qty ?? 0) ? row : best), null)
  return {
    gross: { value: formatRupiah(summary.gross), hint: `${formatCount(summary.transactions)} transaksi` },
    qty: { value: formatCount(summary.qty) },
    products: {
      value: formatCount(summary.products),
      hint:
        paretoCount.value && summary.products > 1
          ? `${formatCount(paretoCount.value)} produk teratas = 80% penjualan`
          : undefined,
    },
    top: {
      value: top?.name ?? '-',
      hint: top
        ? `${formatCount(top.qty)} qty · ${formatRecapPercent(recapPercent(top.qty, summary.qty))} dari total unit`
        : undefined,
    },
  }
})
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-col gap-3 font-inter md:flex-row md:items-center" data-tour="recap-machine" @focusin="loadMachines">
      <MachineSearchField
        v-model="machineSearch"
        :machines="machines"
        placeholder="Semua mesin"
        class="md:max-w-96 md:flex-1"
        @select="machineId = $event.id"
      />
      <p v-if="!machineId" class="text-sm text-ink">Gabungan semua mesin. Pilih satu mesin untuk menyaringnya.</p>
      <div v-else class="flex min-w-0 flex-1 items-center gap-3 text-sm text-ink">
        <p class="min-w-0">
          Produk terjual di mesin <strong>{{ machine?.code ?? `#${machineId}` }}</strong>
          <template v-if="machine?.name"> — {{ machine.name }}</template>
        </p>
        <button
          type="button"
          class="min-h-11 shrink-0 rounded-lg px-2 font-semibold text-action-hover hover:underline focus-visible:outline-2 focus-visible:outline-action-hover lg:min-h-9"
          @click="machineId = null"
        >
          Hapus filter
        </button>
      </div>
    </div>

    <RecapPanel :loading="loading" :error="error" error-title="Gagal memuat rekap per produk" @retry="reload">
      <div v-if="stats" class="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <RecapStatCard class="max-md:col-span-2" label="Total Penjualan (Gross)" v-bind="stats.gross" />
        <RecapStatCard label="Qty Terjual" v-bind="stats.qty" />
        <RecapStatCard label="Jenis Produk Terjual" v-bind="stats.products" />
        <RecapStatCard class="max-md:col-span-2" label="Terlaris menurut Qty" v-bind="stats.top" />
      </div>

      <StatePanel
        v-if="!rows.length"
        title="Belum ada produk terjual"
        :description="
          machineId
            ? 'Mesin ini tidak punya transaksi settlement pada rentang tanggal ini.'
            : 'Tidak ada transaksi settlement pada rentang tanggal ini.'
        "
      />
      <template v-else-if="data && totals">
        <RecapProductDonut :products="data.data" :gross="data.summary.gross" @show-all="showAll" />
        <RecapDetailHeader
          ref="detail"
          title="Rincian per produk"
          :subtitle="`${formatRecapRange(startDate, endDate)} · ${machineLabel} · Dimuat ${loadedAt}`"
          :disabled="!visibleRows.length"
          :download="downloadRows"
          :download-pdf="downloadPdf"
        />
        <HeaderSearchField v-model="keyword" placeholder="Cari nama produk / SKU" class="md:w-80" />
        <RecapRankList
          v-model:sort="sort"
          data-tour="recap-table"
          :rows="visibleRows"
          :total-rows="rows.length"
          noun="produk"
          name-label="Produk"
          :total-label="totals.label"
          :totals="totals"
          :report-gross="data.summary.gross"
        />
      </template>
    </RecapPanel>
  </div>
</template>
