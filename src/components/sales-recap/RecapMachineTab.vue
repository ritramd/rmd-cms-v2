<script setup lang="ts">
// Per Mesin: every machine the account has, also those without sales (v1 components/sales-recap/machine-tab).
import { computed, ref } from 'vue'
import HeaderSearchField from '@/components/layout/HeaderSearchField.vue'
import RecapPanel from '@/components/sales-recap/RecapPanel.vue'
import RecapRankList from '@/components/sales-recap/RecapRankList.vue'
import RecapStatCard from '@/components/sales-recap/RecapStatCard.vue'
import AppSwitch from '@/components/ui/AppSwitch.vue'
import StatePanel from '@/components/ui/StatePanel.vue'
import { useQueryData } from '@/composables/useQueryData'
import { fetchMachineRecap } from '@/services/salesRecap'
import type { RecapRankRow } from '@/types/salesRecap'
import { formatRupiah } from '@/utils/format'
import { formatCount, formatRecapPercent, recapPercent } from '@/utils/salesRecap'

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

const keyword = ref('')
const hideEmpty = ref(false)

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
  return rows.value.filter(
    (row) =>
      (!hideEmpty.value || row.transactions > 0) &&
      (!q || row.name.toLowerCase().includes(q) || row.detail?.toLowerCase().includes(q)),
  )
})

const stats = computed(() => {
  const summary = data.value?.summary
  if (!summary) return null
  const idle = rows.value.filter((row) => !row.transactions).length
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
    <template v-else-if="data">
      <div class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <HeaderSearchField v-model="keyword" placeholder="Cari kode / lokasi mesin" class="md:w-80" />
        <label class="flex w-fit cursor-pointer items-center gap-3 font-inter text-sm text-ink max-lg:min-h-11">
          <AppSwitch v-model="hideEmpty" label="Sembunyikan mesin tanpa penjualan" />
          Sembunyikan mesin tanpa penjualan
        </label>
      </div>
      <RecapRankList
        data-tour="recap-table"
        :rows="visibleRows"
        :total-rows="rows.length"
        noun="mesin"
        name-label="Mesin"
        :total-label="`TOTAL (${formatCount(data.summary.machines)}/${formatCount(data.summary.totalMachines)} mesin aktif)`"
        :totals="data.summary"
        open-label="Lihat produk"
        @open="emit('drill', Number($event.id))"
      />
    </template>
  </RecapPanel>
</template>
