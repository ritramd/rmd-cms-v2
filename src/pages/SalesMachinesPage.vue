<script setup lang="ts">
// Figma: Penjualan → Vending Sales Digital (1097:20195). The same layout serves Vending Sales;
// logic from rmd-cms v1 (pages/vending-sales/index.vue, pages/sales-digital/index.vue).
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import downloadIcon from '@/assets/sales/download.svg'
import HeaderSearchField from '@/components/layout/HeaderSearchField.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import DateField from '@/components/sales/DateField.vue'
import DateRangeSheet from '@/components/sales/DateRangeSheet.vue'
import DownloadConfirmModal from '@/components/sales/DownloadConfirmModal.vue'
import MachineSearchField from '@/components/sales/MachineSearchField.vue'
import SalesMachineTable from '@/components/sales/SalesMachineTable.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppToast from '@/components/ui/AppToast.vue'
import FilterStrip from '@/components/ui/FilterStrip.vue'
import SelectionBar from '@/components/ui/SelectionBar.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { usePagedList } from '@/composables/usePagedList'
import { useQueryData } from '@/composables/useQueryData'
import { ApiError } from '@/services/api'
import { downloadSales, fetchSalesMachines } from '@/services/sales'
import { fetchMachineRecap, PRODUCT_RECAP_MAX_RANGE_DAYS } from '@/services/salesRecap'
import type { MachineSalesSummary, SalesChannel, SalesMachine } from '@/types/sales'
import { dateFilterLabel } from '@/utils/format'
import { recapRangeDays } from '@/utils/salesRecap'

const props = defineProps<{
  channel: SalesChannel
}>()

const route = useRoute()

// Filters live in the URL like v1 (?startDate=&endDate=&page=&itemPerPage=&search=), so "back" from a detail page keeps them.
const queryText = (key: string) => (typeof route.query[key] === 'string' ? (route.query[key] as string) : '')
const startDate = ref(queryText('startDate'))
const endDate = ref(queryText('endDate'))
const search = ref(queryText('search'))

const {
  rows: machines,
  pagination,
  page,
  pageSize,
  loading,
  error,
  load,
  syncQuery,
} = usePagedList({
  fetch: (page, itemPerPage) => fetchSalesMachines({ page, itemPerPage, search: search.value.trim() || undefined }),
  fallbackError: 'Gagal memuat daftar mesin.',
  query: () => ({ startDate: startDate.value, endDate: endDate.value, search: search.value.trim() }),
  typed: [search],
})
const selected = ref<SalesMachine[]>([])
const toast = ref<string | null>(null)
void load()

const rangeError = computed(() =>
  startDate.value && endDate.value && endDate.value < startDate.value
    ? 'Tanggal akhir tidak boleh sebelum tanggal awal.'
    : null,
)

const hasFilters = computed(() => Boolean(search.value || startDate.value || endDate.value))

function resetFilters() {
  search.value = ''
  startDate.value = ''
  endDate.value = ''
}

// With a period chosen the list shows what each machine sold in it. Only Vending Sales: the recap counts
// every sale, not just the digital, OTP or member ones. It needs both dates, at most a year apart.
const periodDays = computed(() => (startDate.value && endDate.value ? recapRangeDays(startDate.value, endDate.value) : -1))
const recapRange = computed(() =>
  props.channel === 'vending' && periodDays.value >= 0 && periodDays.value <= PRODUCT_RECAP_MAX_RANGE_DAYS
    ? { startDate: startDate.value, endDate: endDate.value }
    : null,
)
const {
  data: recap,
  loading: recapLoading,
  error: recapError,
} = useQueryData(
  () => recapRange.value,
  async (range) => (range ? await fetchMachineRecap(range) : null),
  'Gagal memuat penjualan per mesin.',
)
const salesSummary = computed<MachineSalesSummary | undefined>(() =>
  recapRange.value
    ? {
        loading: recapLoading.value,
        byMachine: recapError.value ? null : new Map((recap.value?.data ?? []).map((row) => [row.machine_id, row])),
      }
    : undefined,
)
const periodNote = computed(() => {
  if (props.channel !== 'vending' || rangeError.value) return null
  if (Boolean(startDate.value) !== Boolean(endDate.value))
    return 'Isi tanggal awal dan akhir untuk melihat penjualan setiap mesin.'
  if (periodDays.value > PRODUCT_RECAP_MAX_RANGE_DAYS) return `Penjualan setiap mesin tampil untuk periode paling lama ${PRODUCT_RECAP_MAX_RANGE_DAYS} hari.`
  return recapError.value
})

// No "Apply" button: dates auto-sync and validate as soon as they change.
watch([startDate, endDate], () => {
  if (rangeError.value) {
    toast.value = rangeError.value
    return
  }
  syncQuery()
})

// Phones: the dates are in a sheet, and machines are picked after tapping "Pilih".
const { isMobile } = useBreakpoint()
const dateSheetOpen = ref(false)
const selecting = ref(false)
const periodLabel = computed(() => dateFilterLabel(startDate.value, endDate.value))

function applyDates(start: string, end: string) {
  startDate.value = start
  endDate.value = end
}

function stopSelecting() {
  selecting.value = false
  selected.value = []
}

// On wider screens nothing would show that machines were picked on the narrow one.
watch(isMobile, (mobile) => {
  if (mobile) return
  if (selecting.value) stopSelecting()
  dateSheetOpen.value = false
})

const isConfirmOpen = ref(false)
const pendingMachines = ref<SalesMachine[]>([])
const downloadingId = ref<number | null>(null)
const bulkDownloading = ref(false)
const isConfirmBusy = computed(() => Boolean(downloadingId.value || bulkDownloading.value))

async function runDownload(list: SalesMachine[]) {
  if (rangeError.value) {
    toast.value = rangeError.value
    return
  }
  try {
    await downloadSales(props.channel, list, { startDate: startDate.value, endDate: endDate.value })
  } catch (err) {
    toast.value = err instanceof ApiError ? err.message : 'Gagal mengunduh data penjualan.'
  }
}

function requestDownloadOne(machine: SalesMachine) {
  if (rangeError.value) {
    toast.value = rangeError.value
    return
  }
  pendingMachines.value = [machine]
  isConfirmOpen.value = true
}

function requestDownloadSelected() {
  if (!selected.value.length) {
    toast.value = 'Pilih mesin vending terlebih dahulu untuk mengunduh data penjualan.'
    return
  }
  if (rangeError.value) {
    toast.value = rangeError.value
    return
  }
  pendingMachines.value = [...selected.value]
  isConfirmOpen.value = true
}

function closeConfirm() {
  if (isConfirmBusy.value) return
  isConfirmOpen.value = false
  pendingMachines.value = []
}

async function handleConfirmDownload() {
  if (!pendingMachines.value.length) return
  const list = pendingMachines.value
  const isSingle = list.length === 1
  if (isSingle) {
    downloadingId.value = list[0].id
  } else {
    bulkDownloading.value = true
  }
  try {
    await runDownload(list)
    isConfirmOpen.value = false
    pendingMachines.value = []
  } finally {
    downloadingId.value = null
    bulkDownloading.value = false
  }
}

/** `short` fits the page bar on phones. */
const CHANNELS: Record<SalesChannel, { title: string; heading: string; short: string; base: string }> = {
  vending: { title: 'Vending Sales', heading: 'Daftar Mesin Vending', short: 'Vending Sales', base: '/vending-sales' },
  digital: {
    title: 'Vending Sales Digital',
    heading: 'Vending Sales Digital',
    short: 'Sales Digital',
    base: '/sales-digital',
  },
  'instax-otp': {
    title: 'Sales with OTP Number',
    heading: 'Sales with OTP Number',
    short: 'Sales OTP',
    base: '/instax-sales-otp',
  },
  membership: {
    title: 'Vending Sales Membership',
    heading: 'Vending Sales Membership',
    short: 'Sales Member',
    base: '/vending-sales-membership',
  },
}
const channelInfo = computed(() => CHANNELS[props.channel])
const detailBase = computed(() => channelInfo.value.base)
/** The chosen period goes along, so the detail opens on the same dates. */
function detailPath(code: string) {
  const dates = new URLSearchParams()
  if (startDate.value && !rangeError.value) dates.set('startDate', startDate.value)
  if (endDate.value && !rangeError.value) dates.set('endDate', endDate.value)
  return `${detailBase.value}/${encodeURIComponent(code)}${dates.size ? `?${dates}` : ''}`
}

const buttonClass =
  'inline-flex items-center justify-center gap-2 rounded-lg font-inter text-sm font-medium whitespace-nowrap text-white shadow-hairline transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover disabled:cursor-wait disabled:opacity-70'
</script>

<template>
  <DashboardLayout :title="channelInfo.title">
    <template #header>
      <PageHeader :title="channelInfo.heading" :mobile-title="channelInfo.short">
        <template #actions>
          <button
            type="button"
            data-tour="sales-download"
            class="min-h-11 shrink-0 rounded-lg px-2 text-sm font-bold text-action-hover focus-visible:outline-2 focus-visible:outline-action-hover"
            @click="selecting ? stopSelecting() : (selecting = true)"
          >
            {{ selecting ? 'Batal' : 'Pilih' }}
          </button>
          <button
            type="button"
            aria-label="Filter tanggal"
            data-tour="sales-period"
            class="flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-action-hover"
            @click="dateSheetOpen = true"
          >
            <AppIcon name="tune" class="size-6" />
          </button>
        </template>
        <template v-if="periodLabel" #strip><FilterStrip :text="periodLabel" @clear="applyDates('', '')" /></template>
        <template #mobile>
          <!-- No list of suggestions here: the machines below already follow the search. -->
          <HeaderSearchField v-model="search" data-tour="sales-machine-search" placeholder="Cari kode atau lokasi mesin..." />
        </template>
        <!-- One row on desktop (fields shrink to fit), wrapping on smaller screens. -->
        <div class="flex flex-wrap items-end gap-6 lg:flex-nowrap">
          <MachineSearchField v-model="search" data-tour="sales-machine-search" :machines="machines" placeholder="Cari mesin apa" />
          <div class="flex flex-wrap gap-6 sm:flex-nowrap" data-tour="sales-period">
            <DateField v-model="startDate" label="Start Date" :max="endDate || undefined" />
            <DateField v-model="endDate" label="End Date" :min="startDate || undefined" />
          </div>
          <div class="ml-auto flex shrink-0 items-center gap-4">
            <AppButton v-if="hasFilters" icon="line-rotate-ccw" @click="resetFilters">Reset</AppButton>
            <button
              type="button"
              data-tour="sales-download"
              :class="buttonClass"
              class="border border-line bg-action px-[25px] py-[11px] hover:bg-action-hover active:bg-action-pressed"
              :disabled="bulkDownloading"
              @click="requestDownloadSelected"
            >
              <img :src="downloadIcon" alt="" />
              {{ bulkDownloading ? 'Mengunduh…' : selected.length ? `Download (${selected.length})` : 'Download' }}
            </button>
          </div>
        </div>
      </PageHeader>
    </template>

    <p v-if="periodNote" role="status" class="mb-4 rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink">{{ periodNote }}</p>

    <SalesMachineTable
      data-tour="sales-table"
      v-model:page="page"
      v-model:page-size="pageSize"
      v-model:selected="selected"
      :selecting="selecting"
      :machines="machines"
      :total="pagination.totalItem"
      :total-pages="pagination.totalPage"
      :detail-path="detailPath"
      :sales-summary="salesSummary"
      :downloading-id="downloadingId"
      :loading="loading"
      :error="error"
      :empty-text="search.trim() ? 'Tidak ada mesin yang cocok dengan pencarian.' : 'Belum ada mesin di akun kamu.'"
      @retry="load"
      @download="requestDownloadOne"
    />

    <SelectionBar
      v-if="isMobile && selecting"
      :count="selected.length"
      action-label="Unduh"
      :busy="bulkDownloading"
      @action="requestDownloadSelected"
    />
    <DateRangeSheet
      :open="isMobile && dateSheetOpen"
      :start-date="startDate"
      :end-date="endDate"
      @close="dateSheetOpen = false"
      @apply="applyDates"
    />

    <DownloadConfirmModal
      :open="isConfirmOpen"
      :busy="isConfirmBusy"
      @close="closeConfirm"
      @confirm="handleConfirmDownload"
    />

    <AppToast v-model="toast" variant="error" />
  </DashboardLayout>
</template>
