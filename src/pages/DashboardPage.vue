<script setup lang="ts">
// Figma: 1.7-D-Final Homepage (1097:42239)
import { computed, ref } from 'vue'
import AttentionCard from '@/components/dashboard/AttentionCard.vue'
import MachineTable from '@/components/dashboard/MachineTable.vue'
import RevenueCard from '@/components/dashboard/RevenueCard.vue'
import RevenueTargetModal from '@/components/dashboard/RevenueTargetModal.vue'
import VendingStatusCard from '@/components/dashboard/VendingStatusCard.vue'
import AppToast from '@/components/ui/AppToast.vue'
import { useAsyncData } from '@/composables/useAsyncData'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ApiError } from '@/services/api'
import { getSession } from '@/services/auth'
import { fetchRecapSales, fetchRevenueTarget, saveRevenueTarget } from '@/services/sales'
import { fetchVendingMachines, fetchVendingStatus } from '@/services/vending'
import type { AttentionItem } from '@/types/dashboard'
import type { RevenueTargetProgress } from '@/types/sales'
import type { MachineFilterOptions } from '@/types/vending'
import { canEditRevenueTarget } from '@/utils/access'
import { buildAttentionItems } from '@/utils/attention'
import { downloadCsv } from '@/utils/csv'
import { formatDateRange, formatRupiah } from '@/utils/format'
import { currentWibPeriod, defaultRevenueTarget } from '@/utils/revenueTarget'

const search = ref('')
const filters = ref<MachineFilterOptions>({
  status: 'all',
  stockRange: 'all',
  type: 'all',
})
const userName = getSession()?.name
const greeting = userName ? `Selamat datang kembali, ${userName}.` : 'Selamat datang kembali.'

const recap = useAsyncData(fetchRecapSales, 'Gagal memuat total pendapatan.') // GET /recap-sales
const revenueTarget = useAsyncData(fetchRevenueTarget, 'Gagal memuat target pendapatan.') // GET /client/revenue-target
const status = useAsyncData(fetchVendingStatus, 'Gagal memuat status mesin.') // GET /status-vending/resume
const list = useAsyncData(fetchVendingMachines, 'Gagal memuat daftar mesin.') // GET /status-vending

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

const filteredMachines = computed(() => {
  const q = search.value.trim().toLowerCase()
  return machines.value.filter((m) => {
    if (q) {
      const matchQuery = [m.name, m.location, m.id].some((field) => field?.toLowerCase().includes(q))
      if (!matchQuery) return false
    }

    if (filters.value.status !== 'all' && m.status !== filters.value.status) {
      return false
    }

    if (filters.value.stockRange !== 'all') {
      const stock = m.stock ?? 0
      if (filters.value.stockRange === 'critical' && stock >= 40) return false
      if (filters.value.stockRange === 'medium' && (stock < 40 || stock > 70)) return false
      if (filters.value.stockRange === 'safe' && stock <= 70) return false
    }

    if (filters.value.type !== 'all' && m.type !== filters.value.type) {
      return false
    }

    return true
  })
})

function onSelectStatus(status: 'online' | 'offline') {
  filters.value.status = filters.value.status === status ? 'all' : status
}

function onSelectAttention(item: AttentionItem) {
  if (item.kind === 'low-stock') {
    filters.value.stockRange = filters.value.stockRange === 'critical' ? 'all' : 'critical'
  } else if (item.kind === 'disconnected') {
    filters.value.status = filters.value.status === 'offline' ? 'all' : 'offline'
  }
}

function exportMachines() {
  downloadCsv(
    `daftar-mesin-${new Date().toISOString().slice(0, 10)}.csv`,
    ['Kode Mesin', 'Nama Mesin', 'Status', 'Kapasitas Stok (%)', 'Penjualan Hari Ini'],
    filteredMachines.value.map((m) => [m.id, m.name, m.status, m.stock ?? '', m.revenue ?? '']),
  )
}
</script>

<template>
  <DashboardLayout v-model:search="search" searchable title="Ringkasan Bisnis" :subtitle="greeting">
    <div class="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
      <!-- Growth from /recap-sales (month to date vs. the same days last month); target from /client/revenue-target, main clients set it by clicking it. -->
      <RevenueCard
        data-tour="dashboard-revenue"
        class="md:col-span-2 xl:col-span-2"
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
      <AttentionCard
        data-tour="dashboard-attention"
        class="xl:col-span-1"
        :items="attention"
        :loading="list.loading.value"
        :error="list.error.value"
        @retry="list.reload"
        @select-item="onSelectAttention"
      />
    </div>

    <MachineTable
      data-tour="dashboard-machines"
      v-model:filters="filters"
      :machines="filteredMachines"
      :loading="list.loading.value"
      :error="list.error.value"
      :empty-text="machines.length ? 'Tidak ada mesin yang cocok.' : 'Belum ada mesin yang terdaftar di akun kamu.'"
      @retry="list.reload"
      @download="exportMachines"
    >
      <template #subtitle>
        {{ list.loading.value ? 'Memuat data mesin…' : machines.length ? `Memantau performa ${machines.length} mesin aktif hari ini` : 'Belum ada mesin yang terdaftar di akun kamu' }}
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
