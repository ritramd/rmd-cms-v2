<script setup lang="ts">
// Figma: Penjualan → Vending Sales detail (1097:33354). Logic from rmd-cms v1 pages/vending-sales/[machine].vue.
// The item filter searches by product, SKU or slot (SalesItemFilter); the header's machine search is gone,
// it didn't belong on one machine's page.
import { computed, onMounted, ref, shallowRef } from 'vue'
import { useRoute } from 'vue-router'
import downloadIcon from '@/assets/sales/download.svg'
import PageHeader from '@/components/layout/PageHeader.vue'
import DateField from '@/components/sales/DateField.vue'
import MachineSalesTable from '@/components/sales/MachineSalesTable.vue'
import SalesItemFilter from '@/components/sales/SalesItemFilter.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppToast from '@/components/ui/AppToast.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { usePagedList } from '@/composables/usePagedList'
import { ApiError } from '@/services/api'
import { downloadMachineSales, fetchSoldProducts, fetchMachineName, fetchMachineSales } from '@/services/sales'
import type { SalesItemFilterBy, SoldProduct, SaleSortKey } from '@/types/sales'

const props = defineProps<{
  /** Machine code from the URL, e.g. "VMENIG010". */
  machine: string
  /** Instax "Sales with OTP Number" (v1 pages/instax-sales-otp/[machine].vue): adds the OTP phone column. */
  withOtp?: boolean
}>()

const route = useRoute()

// Filters live in the URL like v1 (?productId=&startDate=&endDate=&page=&itemPerPage=), plus the sort and
// ?sku= / ?slot=. productId holds one or more ids, comma-separated. One item filter at a time.
const queryText = (key: string) => (typeof route.query[key] === 'string' ? (route.query[key] as string) : '')

const productIds = ref<number[]>(
  queryText('productId')
    .split(',')
    .map(Number)
    .filter((id) => id > 0),
)
const filterBy = ref<SalesItemFilterBy>(queryText('slot') ? 'slot' : queryText('sku') ? 'sku' : 'product')
/** SKU or slot text, per filterBy. */
const filterText = ref(queryText(filterBy.value === 'product' ? '' : filterBy.value))
const sku = computed(() => (filterBy.value === 'sku' ? filterText.value.trim() : ''))
const slot = computed(() => (filterBy.value === 'slot' ? filterText.value.trim() : ''))
const startDate = ref(queryText('startDate'))
const endDate = ref(queryText('endDate'))
const sortBy = ref<SaleSortKey>(queryText('sortBy') === 'payment_type' ? 'payment_type' : 'transaction_time')
const sortDir = ref<'asc' | 'desc'>(queryText('sortDir') === 'asc' ? 'asc' : 'desc')

const products = shallowRef<SoldProduct[]>([])
const machineName = ref<string | null>(null)
const toast = ref<string | null>(null)

const rangeError = computed(() =>
  startDate.value && endDate.value && endDate.value < startDate.value
    ? 'Tanggal akhir tidak boleh sebelum tanggal awal.'
    : null,
)
const hasFilters = computed(() =>
  Boolean(productIds.value.length || sku.value || slot.value || startDate.value || endDate.value),
)

const {
  rows: sales,
  pagination,
  page,
  pageSize,
  loading,
  error,
  load,
} = usePagedList({
  fetch: (page, itemPerPage) =>
    fetchMachineSales(props.machine, {
      page,
      itemPerPage,
      productIds: productIds.value,
      sku: sku.value,
      slot: slot.value,
      startDate: startDate.value,
      endDate: endDate.value,
      sortBy: sortBy.value,
      sortDir: sortDir.value,
      withOtp: props.withOtp,
    }),
  fallbackError: 'Gagal memuat transaksi.',
  query: () => {
    const sorted = sortBy.value !== 'transaction_time' || sortDir.value !== 'desc'
    return {
      productId: productIds.value.join(','),
      sku: sku.value,
      slot: slot.value,
      startDate: startDate.value,
      endDate: endDate.value,
      sortBy: sorted ? sortBy.value : undefined,
      sortDir: sorted ? sortDir.value : undefined,
    }
  },
  // No "Apply" button in this design: filters apply as soon as they change; typed SKU / slot waits for a pause.
  filters: [productIds, startDate, endDate, sortBy, sortDir],
  typed: [sku, slot],
  beforeLoad: () => {
    if (!rangeError.value) return true
    toast.value = rangeError.value
    return false
  },
})

onMounted(() => {
  void load()
  fetchMachineName(props.machine)
    .then((name) => (machineName.value = name))
    .catch(() => (machineName.value = null)) // the title falls back to the code
  fetchSoldProducts(props.machine)
    .then((list) => (products.value = list))
    .catch(() => (products.value = [])) // the product search just stays empty
})

function resetFilters() {
  filterBy.value = 'product'
  filterText.value = ''
  productIds.value = []
  startDate.value = ''
  endDate.value = ''
}

const downloading = ref(false)
async function download() {
  if (rangeError.value) {
    toast.value = rangeError.value
    return
  }
  downloading.value = true
  try {
    await downloadMachineSales(props.machine, {
      productIds: productIds.value,
      sku: sku.value,
      slot: slot.value,
      startDate: startDate.value,
      endDate: endDate.value,
      withOtp: props.withOtp,
    })
  } catch (err) {
    toast.value = err instanceof ApiError ? err.message : 'Gagal mengunduh data penjualan.'
  } finally {
    downloading.value = false
  }
}

const title = computed(() => `Manage ${machineName.value ?? props.machine}`)
const emptyText = computed(() =>
  hasFilters.value ? 'Tidak ada transaksi yang cocok dengan filter.' : 'Belum ada transaksi di mesin ini.',
)
</script>

<template>
  <DashboardLayout :title="`${withOtp ? 'Sales with OTP Number' : 'Vending Sales'} ${machine}`">
    <template #header>
      <PageHeader :title="title">
        <!-- One row on desktop (fields shrink to fit), wrapping on smaller screens. -->
        <div class="flex flex-wrap items-end gap-6 lg:flex-nowrap">
          <SalesItemFilter
            v-model:by="filterBy"
            v-model:product-ids="productIds"
            v-model:text="filterText"
            :products="products"
          />
          <div class="flex flex-wrap gap-6 sm:flex-nowrap">
            <DateField v-model="startDate" label="Start Date" :max="endDate || undefined" />
            <DateField v-model="endDate" label="End Date" :min="startDate || undefined" />
          </div>
          <div class="ml-auto flex shrink-0 items-center gap-4">
            <AppButton v-if="hasFilters" icon="line-rotate-ccw" @click="resetFilters">Reset</AppButton>
            <button
              data-tour="page-download"
              type="button"
              class="inline-flex items-center justify-center gap-2 rounded-lg border border-cta-border bg-cta px-[25px] py-[11px] font-inter text-sm font-medium whitespace-nowrap text-white shadow-hairline transition-colors hover:bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-70"
              :disabled="downloading"
              @click="download"
            >
              <img :src="downloadIcon" alt="" />
              {{ downloading ? 'Mengunduh…' : 'Download' }}
            </button>
          </div>
        </div>
      </PageHeader>
    </template>

    <MachineSalesTable
      data-tour="page-content"
      v-model:page="page"
      v-model:page-size="pageSize"
      v-model:sort-by="sortBy"
      v-model:sort-dir="sortDir"
      :sales="sales"
      :total="pagination.totalItem"
      :total-pages="pagination.totalPage"
      :loading="loading"
      :error="error"
      :empty-text="emptyText"
      :show-otp="withOtp"
      @retry="load"
    />

    <AppToast v-model="toast" variant="error" />
  </DashboardLayout>
</template>
