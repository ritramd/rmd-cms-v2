<script setup lang="ts">
// Figma: 1.7-D-Final Homepage (1097:42239); mobile 1097:56298
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import AttentionCard from '@/components/dashboard/AttentionCard.vue'
import MachineTable from '@/components/dashboard/MachineTable.vue'
import RevenueCard from '@/components/dashboard/RevenueCard.vue'
import RevenueTargetModal from '@/components/dashboard/RevenueTargetModal.vue'
import StatusChips from '@/components/dashboard/StatusChips.vue'
import TodaySalesCard from '@/components/dashboard/TodaySalesCard.vue'
import VendingStatusCard from '@/components/dashboard/VendingStatusCard.vue'
import AppToast from '@/components/ui/AppToast.vue'
import { useAsyncData } from '@/composables/useAsyncData'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { useTodayRecap } from '@/composables/useTodayRecap'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ApiError } from '@/services/api'
import { getSession } from '@/services/auth'
import { fetchRecapSales, fetchRevenueTarget, saveRevenueTarget } from '@/services/sales'
import { fetchVendingMachines, fetchVendingStatus } from '@/services/vending'
import type { AttentionItem } from '@/types/dashboard'
import type { RevenueTargetProgress } from '@/types/sales'
import type { MachineFilterOptions, StockFilterRange } from '@/types/vending'
import { canEditRevenueTarget } from '@/utils/access'
import { buildAttentionItems } from '@/utils/attention'
import { downloadCsv } from '@/utils/csv'
import { formatDateRange, formatRupiah } from '@/utils/format'
import { currentWibPeriod, defaultRevenueTarget } from '@/utils/revenueTarget'
import { wibDate } from '@/utils/salesRecap'
import { stockBand } from '@/utils/stock'

const search = ref('')
const filters = ref<MachineFilterOptions>({
  status: 'all',
  stockRange: 'all',
})
const userName = getSession()?.name
const greeting = userName ? `Selamat datang kembali, ${userName}.` : 'Selamat datang kembali.'

const recap = useAsyncData(fetchRecapSales, 'Gagal memuat total pendapatan.') // GET /recap-sales
const revenueTarget = useAsyncData(fetchRevenueTarget, 'Gagal memuat target pendapatan.') // GET /client/revenue-target
const status = useAsyncData(fetchVendingStatus, 'Gagal memuat status mesin.') // GET /status-vending/resume
const list = useAsyncData(fetchVendingMachines, 'Gagal memuat daftar mesin.') // GET /status-vending

const { isMobile } = useBreakpoint()
const { days, transactions } = useTodayRecap(isMobile) // GET /sales/recap, /sales/recap/machine

/** "2026-11-01 sampai 2026-11-03" → "Bulan ini · 1–3 Nov 2026" */
const revenuePeriod = computed(() => {
  const [start, end] = recap.data.value?.time.monthlySales.split(' sampai ') ?? []
  return start && end ? `Bulan ini · ${formatDateRange(start, end)}` : 'Bulan ini'
})

const revenueGrowth = computed(() => recap.data.value?.growth?.monthlySales.percentage)

/** "2026-10-01 00:00:00 sampai 2026-10-21 14:30:00" → "Dibanding 1–21 Okt 2026" */
const growthCompare = computed(() => {
  const period = recap.data.value?.growth?.monthlySales.previousPeriod
  const [start, end] = period?.split(' sampai ').map((part) => part.slice(0, 10)) ?? []
  return start && end ? `Dibanding ${formatDateRange(start, end)}` : undefined
})

/** Machines the client runs, for the default target; /status-vending/resume when the list failed. */
const machineCount = computed(() => list.data.value?.length || Number(status.data.value?.total ?? 0))
const defaultTarget = computed(() => defaultRevenueTarget(machineCount.value))

/**
 * The month's saved target (0 means none); otherwise Rp 10 jt per machine, marked as the default.
 * Waits for everything it depends on so no sample or partial figure flashes in first.
 */
const revenueTargetView = computed<{ amount: number; isDefault: boolean } | null>(() => {
  const saved = revenueTarget.data.value?.target_amount
  if (saved) return { amount: saved, isDefault: false }
  if (revenueTarget.loading.value || recap.loading.value || list.loading.value || status.loading.value) return null
  return { amount: defaultTarget.value, isDefault: true }
})

const canEditTarget = canEditRevenueTarget(getSession())
const targetPeriod = computed(() => {
  const data = revenueTarget.data.value
  return data ? { year: data.year, month: data.month } : currentWibPeriod()
})
/** { year: 2026, month: 11 } → "November 2026" */
const targetPeriodLabel = computed(() =>
  new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(
    new Date(targetPeriod.value.year, targetPeriod.value.month - 1, 1),
  ),
)

const targetModalOpen = ref(false)
const savingTarget = ref(false)
const targetError = ref<string | null>(null)
const toastMessage = ref<string | null>(null)

function openTargetModal() {
  targetError.value = null
  targetModalOpen.value = true
}

async function onSaveTarget(amount: number) {
  savingTarget.value = true
  targetError.value = null
  const period = targetPeriod.value
  try {
    await saveRevenueTarget({ ...period, target_amount: amount })
    // Show the new target right away; the reload keeps it while it fetches the fresh progress.
    const current = revenueTarget.data.value
    const next: RevenueTargetProgress = current
      ? { ...current, target_amount: amount }
      : { target_amount: amount, current_revenue: 0, percentage_achieved: 0, remaining_gap: amount, ...period }
    revenueTarget.data.value = next
    targetModalOpen.value = false
    toastMessage.value = `Target ${targetPeriodLabel.value} disimpan: ${formatRupiah(amount)}.`
    void revenueTarget.reload()
  } catch (err) {
    targetError.value = err instanceof ApiError ? err.message : 'Gagal menyimpan target. Silakan coba lagi.'
  } finally {
    savingTarget.value = false
  }
}

const machines = computed(() => list.data.value ?? [])
const attention = computed(() => buildAttentionItems(machines.value))

/** False until either source of the counts below has answered. */
const summaryKnown = computed(() => Boolean(status.data.value || list.data.value))
const vendingSummary = computed(() => {
  const apiTotal = Number(status.data.value?.total ?? 0)
  const apiOnline = Number(status.data.value?.online ?? 0)
  const apiOffline = Number(status.data.value?.offline ?? 0)

  if (apiTotal > 0) {
    return { total: apiTotal, online: apiOnline, offline: apiOffline }
  }

  const total = machines.value.length
  const online = machines.value.filter((m) => m.status === 'online').length
  const offline = machines.value.filter((m) => m.status === 'offline').length
  return { total, online, offline }
})

const STOCK_RANGE = { low: 'critical', mid: 'medium', high: 'safe' } as const satisfies Record<string, StockFilterRange>

const filteredMachines = computed(() => {
  const q = search.value.trim().toLowerCase()
  return machines.value.filter((m) => {
    if (q) {
      const matchQuery = [m.name, m.id].some((field) => field.toLowerCase().includes(q))
      if (!matchQuery) return false
    }

    if (filters.value.status !== 'all' && m.status !== filters.value.status) {
      return false
    }

    if (filters.value.stockRange !== 'all') {
      // Unknown stock is in no band, as in "Perlu Perhatian" and on the stock bar.
      if (m.stock === null || STOCK_RANGE[stockBand(m.stock)] !== filters.value.stockRange) return false
    }

    return true
  })
})

const attentionSection = useTemplateRef('attentionSection')
const machineSection = useTemplateRef('machineSection')

/** On phones the filtered list is further down the page than the chip or card that filters it. */
async function scrollToSection(name: 'attention' | 'machines') {
  if (!isMobile.value) return
  await nextTick()
  const element: unknown = (name === 'attention' ? attentionSection : machineSection).value?.$el
  if (!(element instanceof HTMLElement)) return
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  element.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' })
}

function onSelectStatus(status: 'online' | 'offline') {
  const turnOn = filters.value.status !== status
  filters.value.status = turnOn ? status : 'all'
  if (turnOn) void scrollToSection('machines')
}

function onSelectAttention(item: AttentionItem) {
  if (item.kind === 'low-stock') {
    filters.value.stockRange = filters.value.stockRange === 'critical' ? 'all' : 'critical'
  } else if (item.kind === 'disconnected') {
    filters.value.status = filters.value.status === 'offline' ? 'all' : 'offline'
  }
  void scrollToSection('machines')
}

function exportMachines() {
  downloadCsv(
    `daftar-mesin-${wibDate()}.csv`,
    ['Kode Mesin', 'Nama Mesin', 'Suhu (°C)', 'Status', 'Kapasitas Stok (%)', 'Penjualan Hari Ini'],
    filteredMachines.value.map((m) => [m.id, m.name, m.temperature ?? '', m.status, m.stock ?? '', m.revenue ?? '']),
  )
}
</script>

<template>
  <DashboardLayout v-model:search="search" searchable title="Ringkasan Bisnis" :subtitle="greeting">
    <template #strip>
      <StatusChips
        :online="summaryKnown ? vendingSummary.online : null"
        :offline="summaryKnown ? vendingSummary.offline : null"
        :attention="attention.length"
        :active-status="filters.status"
        @select-status="onSelectStatus"
        @show-attention="scrollToSection('attention')"
      />
    </template>

    <div class="grid grid-cols-2 gap-3 md:gap-6 xl:grid-cols-4">
      <!-- Growth from /recap-sales (month to date vs. the same days last month); target from /client/revenue-target, main clients set it by clicking it. -->
      <RevenueCard
        data-tour="dashboard-revenue"
        class="col-span-2"
        :revenue="recap.data.value?.total.monthlySales ?? null"
        :loading="recap.loading.value"
        :error="recap.error.value"
        :period-label="revenuePeriod"
        :target="revenueTargetView?.amount"
        :target-is-default="revenueTargetView?.isDefault"
        :target-editable="canEditTarget"
        :growth="revenueGrowth"
        :growth-compare="growthCompare"
        @retry="recap.reload"
        @edit-target="openTargetModal"
      />
      <VendingStatusCard
        data-tour="dashboard-status"
        class="xl:col-span-1"
        :total="vendingSummary.total"
        :online="vendingSummary.online"
        :offline="vendingSummary.offline"
        :active-status="filters.status"
        :loading="status.loading.value && list.loading.value"
        :error="status.error.value && list.error.value"
        @retry="status.reload"
        @select-status="onSelectStatus"
      />
      <TodaySalesCard
        v-if="isMobile"
        :total="recap.data.value?.total.dailySales ?? null"
        :growth="recap.data.value?.growth?.dailySales.percentage"
        :loading="recap.loading.value"
        :error="recap.error.value"
        :days="days"
        @retry="recap.reload"
      />
      <AttentionCard
        ref="attentionSection"
        data-tour="dashboard-attention"
        class="max-md:col-span-2 xl:col-span-1"
        :items="attention"
        :loading="list.loading.value"
        :error="list.error.value"
        @retry="list.reload"
        @select-item="onSelectAttention"
      />
    </div>

    <MachineTable
      ref="machineSection"
      data-tour="dashboard-machines"
      v-model:filters="filters"
      :machines="filteredMachines"
      :transactions="transactions"
      :loading="list.loading.value"
      :error="list.error.value"
      :empty-text="machines.length ? 'Tidak ada mesin yang cocok.' : 'Belum ada mesin yang terdaftar di akun kamu.'"
      @retry="list.reload"
      @download="exportMachines"
    >
      <template #subtitle>
        {{ list.loading.value ? 'Memuat data mesin…' : list.error.value && !list.data.value ? 'Data mesin gagal dimuat' : machines.length ? `Memantau performa ${machines.length} mesin aktif hari ini` : 'Belum ada mesin yang terdaftar di akun kamu' }}
      </template>
    </MachineTable>

    <RevenueTargetModal
      :open="targetModalOpen"
      :current="revenueTarget.data.value?.target_amount || undefined"
      :default-target="defaultTarget"
      :machine-count="machineCount"
      :period-label="targetPeriodLabel"
      :busy="savingTarget"
      :error="targetError"
      @close="targetModalOpen = false"
      @submit="onSaveTarget"
    />
    <AppToast v-model="toastMessage" variant="success" />
  </DashboardLayout>
</template>
