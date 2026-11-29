<script setup lang="ts">
// Refill History of one machine (v1 pages/refill-history/[machine].vue): date range, sort, and a search by
// product, SKU or slot. Not in Figma; header and table follow the Log pages. Filters apply as they change.
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHeader from '@/components/layout/PageHeader.vue'
import SearchInput from '@/components/layout/SearchInput.vue'
import LogDownloadButton from '@/components/log/LogDownloadButton.vue'
import LogFilterSelect from '@/components/log/LogFilterSelect.vue'
import DateField from '@/components/sales/DateField.vue'
import RefillHistoryTable from '@/components/stock/RefillHistoryTable.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppToast from '@/components/ui/AppToast.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ApiError } from '@/services/api'
import { downloadRefillHistory, fetchRefillHistory } from '@/services/refillHistory'
import type { Pagination } from '@/types/product'
import type { RefillFilter, RefillRecord, RefillSearchBy, RefillSortBy } from '@/types/refillHistory'

const props = defineProps<{
  machine: string
}>()

const route = useRoute()
const router = useRouter()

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
const page = ref(Number(queryText('page')) || 1)
const pageSize = ref(Number(queryText('itemPerPage')) || 10)

const rows = shallowRef<RefillRecord[]>([])
const pagination = ref<Pagination>({ page: 1, itemPerPage: 10, totalItem: 0, totalPage: 1 })
const loading = ref(true)
const error = ref<string | null>(null)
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

function syncQuery() {
  const query: Record<string, string> = {}
  const f = filter.value
  if (f.startDate) query.startDate = f.startDate
  if (f.endDate) query.endDate = f.endDate
  if (f.search) query.search = f.search
  if (f.searchBy !== 'product') query.searchBy = f.searchBy ?? 'product'
  if (sort.value && sort.value !== DEFAULT_SORT) {
    query.sortBy = f.sortBy ?? 'syncTime'
    query.sortOrder = f.sortOrder ?? 'desc'
  }
  if (page.value !== 1) query.page = String(page.value)
  if (pageSize.value !== 10) query.itemPerPage = String(pageSize.value)
  void router.replace({ query })
}

let requestId = 0
async function load() {
  if (rangeError.value) {
    toast.value = rangeError.value
    return
  }
  const id = ++requestId
  loading.value = true
  error.value = null
  syncQuery()
  try {
    const result = await fetchRefillHistory(props.machine, { ...filter.value, page: page.value, itemPerPage: pageSize.value })
    if (id !== requestId) return // a newer request superseded this one
    rows.value = result.data
    pagination.value = result.pagination
  } catch (err) {
    if (id !== requestId) return
    error.value = err instanceof ApiError ? err.message : 'Gagal memuat refill history.'
  } finally {
    if (id === requestId) loading.value = false
  }
}

function reloadFromFirstPage() {
  if (page.value === 1) void load()
  else page.value = 1
}

watch([startDate, endDate, sort, searchBy, pageSize], reloadFromFirstPage)
let searchTimer: ReturnType<typeof setTimeout> | undefined
watch(search, () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(reloadFromFirstPage, 300)
})
watch(page, () => void load())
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
    toast.value = err instanceof ApiError ? err.message : 'Gagal mengunduh refill history.'
  } finally {
    downloading.value = false
  }
}

const emptyText = computed(() =>
  hasFilters.value ? 'Tidak ada data yang cocok dengan filter.' : 'Belum ada refill history di mesin ini.',
)
</script>

<template>
  <DashboardLayout :title="`Refill History ${machine}`">
    <template #header>
      <PageHeader :title="`Refill History ${machine}`">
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
