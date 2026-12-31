<script setup lang="ts">
// Log Refill Vending of one machine (v1 pages/refill-history/[machine].vue): date range, sort, and a search by
// product, SKU or slot. Not in Figma; header and table follow the Log pages. Filters apply as they change.
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import BarDownloadButton from '@/components/layout/BarDownloadButton.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import SearchInput from '@/components/layout/SearchInput.vue'
import LogDownloadButton from '@/components/log/LogDownloadButton.vue'
import LogFilterSelect from '@/components/log/LogFilterSelect.vue'
import DateField from '@/components/sales/DateField.vue'
import DateRangeButton from '@/components/sales/DateRangeButton.vue'
import RefillHistoryTable from '@/components/stock/RefillHistoryTable.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppToast from '@/components/ui/AppToast.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { usePagedList } from '@/composables/usePagedList'
import { ApiError } from '@/services/api'
import { downloadRefillHistory, fetchRefillHistory } from '@/services/refillHistory'
import type { RefillFilter, RefillSearchBy, RefillSortBy } from '@/types/refillHistory'

const props = defineProps<{
  machine: string
}>()

const route = useRoute()

type SortValue = `${RefillSortBy}:${'asc' | 'desc'}`
const SORT_OPTIONS: { label: string; value: SortValue }[] = [
  { label: 'Terbaru', value: 'syncTime:desc' },
  { label: 'Terlama', value: 'syncTime:asc' },
  { label: 'Produk A-Z', value: 'product:asc' },
  { label: 'Produk Z-A', value: 'product:desc' },
  { label: 'Stok Terkecil', value: 'stock:asc' },
  { label: 'Stok Terbesar', value: 'stock:desc' },
  { label: 'Slot Terkecil', value: 'slot:asc' },
  { label: 'Slot Terbesar', value: 'slot:desc' },
]
const SEARCH_BY_OPTIONS: { label: string; value: RefillSearchBy }[] = [
  { label: 'Produk', value: 'product' },
  { label: 'SKU', value: 'sku' },
  { label: 'Slot', value: 'slot' },
]
const DEFAULT_SORT: SortValue = 'syncTime:desc'

const queryText = (key: string) => (typeof route.query[key] === 'string' ? (route.query[key] as string) : '')
const startDate = ref(queryText('startDate'))
const endDate = ref(queryText('endDate'))
const initialSort = `${queryText('sortBy')}:${queryText('sortOrder')}`
const sort = ref<SortValue | ''>(SORT_OPTIONS.some((o) => o.value === initialSort) ? (initialSort as SortValue) : DEFAULT_SORT)
const searchBy = ref<RefillSearchBy | ''>(
  SEARCH_BY_OPTIONS.some((o) => o.value === queryText('searchBy')) ? (queryText('searchBy') as RefillSearchBy) : 'product',
)
const search = ref(queryText('search'))

const toast = ref<string | null>(null)

const rangeError = computed(() =>
  startDate.value && endDate.value && endDate.value < startDate.value
    ? 'Tanggal awal tidak boleh setelah tanggal akhir.'
    : null,
)
const filter = computed<RefillFilter>(() => {
  const [sortBy, sortOrder] = (sort.value || DEFAULT_SORT).split(':') as [RefillSortBy, 'asc' | 'desc']
  return {
    startDate: startDate.value || undefined,
    endDate: endDate.value || undefined,
    search: search.value.trim() || undefined,
    searchBy: searchBy.value || 'product',
    sortBy,
    sortOrder,
  }
})
const hasFilters = computed(() => Boolean(startDate.value || endDate.value || search.value.trim()))

const {
  rows,
  pagination,
  page,
  pageSize,
  loading,
  error,
  load,
} = usePagedList({
  fetch: (page, itemPerPage) => fetchRefillHistory(props.machine, { ...filter.value, page, itemPerPage }),
  fallbackError: 'Gagal memuat log refill vending.',
  query: () => {
    const f = filter.value
    const sorted = sort.value && sort.value !== DEFAULT_SORT
    return {
      startDate: f.startDate,
      endDate: f.endDate,
      search: f.search,
      searchBy: f.searchBy !== 'product' ? (f.searchBy ?? 'product') : undefined,
      sortBy: sorted ? (f.sortBy ?? 'syncTime') : undefined,
      sortOrder: sorted ? (f.sortOrder ?? 'desc') : undefined,
    }
  },
  filters: [startDate, endDate, sort, searchBy],
  typed: [search],
  beforeLoad: () => {
    if (!rangeError.value) return true
    toast.value = rangeError.value
    return false
  },
})
onMounted(() => void load())

function resetFilters() {
  startDate.value = ''
  endDate.value = ''
  search.value = ''
}

const downloading = ref(false)
async function download() {
  if (rangeError.value) {
    toast.value = rangeError.value
    return
  }
  downloading.value = true
  try {
    await downloadRefillHistory(props.machine, filter.value)
  } catch (err) {
    toast.value = err instanceof ApiError ? err.message : 'Gagal mengunduh log refill vending.'
  } finally {
    downloading.value = false
  }
}

const emptyText = computed(() =>
  hasFilters.value ? 'Tidak ada data yang cocok dengan filter.' : 'Belum ada log refill di mesin ini.',
)
</script>

<template>
  <DashboardLayout :title="`Log Refill Vending ${machine}`">
    <template #header>
      <PageHeader :title="`Log Refill Vending ${machine}`">
        <template #actions><BarDownloadButton :busy="downloading" @click="download" /></template>
        <template #mobile>
          <div data-tour="page-filters" class="flex flex-col gap-3">
            <div class="grid grid-cols-2 gap-3">
              <LogFilterSelect v-model="sort" label="Urutkan" :options="SORT_OPTIONS" />
              <LogFilterSelect v-model="searchBy" label="Cari Berdasarkan" :options="SEARCH_BY_OPTIONS" />
            </div>
            <SearchInput v-model="search" :label="`Cari ${searchBy || 'produk'}`" placeholder="Cari…" />
            <div class="flex items-center justify-between gap-3">
              <DateRangeButton v-model:start-date="startDate" v-model:end-date="endDate" />
              <button v-if="hasFilters" type="button" class="min-h-11 shrink-0 px-1 text-sm font-bold text-action-hover focus-visible:outline-2 focus-visible:outline-action-hover" @click="resetFilters">Hapus Semua</button>
            </div>
          </div>
        </template>
        <div class="flex flex-wrap items-end gap-6 xl:flex-nowrap">
          <div class="flex flex-wrap gap-6 sm:flex-nowrap">
            <DateField v-model="startDate" label="Tanggal Awal" :max="endDate || undefined" />
            <DateField v-model="endDate" label="Tanggal Akhir" :min="startDate || undefined" />
          </div>
          <LogFilterSelect v-model="sort" label="Urutkan" :options="SORT_OPTIONS" />
          <div class="flex items-end gap-3">
            <LogFilterSelect v-model="searchBy" label="Cari Berdasarkan" :options="SEARCH_BY_OPTIONS" />
            <SearchInput v-model="search" :label="`Cari ${searchBy || 'produk'}`" placeholder="Cari…" class="w-56" />
          </div>
          <div class="ml-auto flex shrink-0 items-center gap-4">
            <AppButton v-if="hasFilters" icon="line-rotate-ccw" @click="resetFilters">Reset</AppButton>
            <LogDownloadButton :busy="downloading" @click="download" />
          </div>
        </div>
      </PageHeader>
    </template>

    <RefillHistoryTable
      data-tour="page-content"
      v-model:page="page"
      v-model:page-size="pageSize"
      :rows="rows"
      :total="pagination.totalItem"
      :total-pages="pagination.totalPage"
      :loading="loading"
      :error="error"
      :empty-text="emptyText"
      @retry="load"
    />

    <AppToast v-model="toast" variant="error" />
  </DashboardLayout>
</template>
