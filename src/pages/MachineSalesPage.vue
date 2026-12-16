<script setup lang="ts">
// Figma: Penjualan → Vending Sales detail (1097:33354). Logic from rmd-cms v1 pages/vending-sales/[machine].vue.
// The item filter searches by product, SKU or slot (SalesItemFilter); the header's machine search is gone,
// it didn't belong on one machine's page.
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import calendarIcon from '@/assets/sales/calendar.svg'
import downloadIcon from '@/assets/sales/download.svg'
import PageHeader from '@/components/layout/PageHeader.vue'
import LogFilterSelect from '@/components/log/LogFilterSelect.vue'
import DateField from '@/components/sales/DateField.vue'
import DateRangeSheet from '@/components/sales/DateRangeSheet.vue'
import MachineSalesTable from '@/components/sales/MachineSalesTable.vue'
import SalesItemFilter from '@/components/sales/SalesItemFilter.vue'
import SalesSortSheet from '@/components/sales/SalesSortSheet.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppToast from '@/components/ui/AppToast.vue'
import TintedIcon from '@/components/ui/TintedIcon.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { usePagedList } from '@/composables/usePagedList'
import { ApiError } from '@/services/api'
import { downloadMachineSales, fetchSoldProducts, fetchMachineName, fetchMachineSales } from '@/services/sales'
import type { SalePaymentType, SalesItemFilterBy, SoldProduct, SaleSortKey } from '@/types/sales'
import { openDateRange } from '@/utils/format'

const props = defineProps<{
  /** Machine code from the URL, e.g. "VMENIG010". */
  machine: string
  /** Instax "Sales with OTP Number" (v1 pages/instax-sales-otp/[machine].vue): adds the OTP phone column. */
  withOtp?: boolean
}>()

const route = useRoute()

const PAYMENT_OPTIONS: { label: string; value: SalePaymentType }[] = [
  { label: 'Semua', value: '' },
  { label: 'Tunai', value: 'Tunai' },
  { label: 'Non-tunai', value: 'Non-tunai' },
]

// Filters live in the URL like v1 (?productId=&paymentType=&startDate=&endDate=&page=&itemPerPage=), plus the sort and
// ?sku= / ?slot=. productId holds one or more ids, comma-separated. One item filter at a time.
const queryText = (key: string) => (typeof route.query[key] === 'string' ? (route.query[key] as string) : '')

const productIds = ref<number[]>(
  queryText('productId')
    .split(',')
    .map(Number)
    .filter((id) => id > 0),
)
const paymentType = ref<SalePaymentType>(
  PAYMENT_OPTIONS.some((o) => o.value === queryText('paymentType')) ? (queryText('paymentType') as SalePaymentType) : '',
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
  Boolean(productIds.value.length || paymentType.value || sku.value || slot.value || startDate.value || endDate.value),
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
      paymentType: paymentType.value,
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
      paymentType: paymentType.value,
      sku: sku.value,
      slot: slot.value,
      startDate: startDate.value,
      endDate: endDate.value,
      sortBy: sorted ? sortBy.value : undefined,
      sortDir: sorted ? sortDir.value : undefined,
    }
  },
  // No "Apply" button in this design: filters apply as soon as they change; typed SKU / slot waits for a pause.
  filters: [productIds, paymentType, startDate, endDate, sortBy, sortDir],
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
  paymentType.value = ''
  startDate.value = ''
  endDate.value = ''
}

// Phones: the dates and the order are in sheets.
const { isMobile } = useBreakpoint()
const openSheet = ref<'dates' | 'sort' | null>(null)
// Left open on a narrow screen, a sheet would pop up again on the way back.
watch(isMobile, (mobile) => !mobile && (openSheet.value = null))
const periodText = computed(() => openDateRange(startDate.value, endDate.value))

function applyDates(start: string, end: string) {
  startDate.value = start
  endDate.value = end
}

function applySort(by: SaleSortKey, dir: 'asc' | 'desc') {
  sortBy.value = by
  sortDir.value = dir
}

const barButtonClass =
  'flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-action-hover disabled:cursor-wait disabled:opacity-50'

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
      paymentType: paymentType.value,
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
      <PageHeader :title="title" :mobile-title="machine">
        <template #actions>
          <button type="button" aria-label="Urutkan" :class="barButtonClass" @click="openSheet = 'sort'">
            <AppIcon name="line-sort" class="size-6" />
          </button>
          <button
            type="button"
            aria-label="Download"
            data-tour="page-download"
            :class="barButtonClass"
            :disabled="downloading"
            @click="download"
          >
            <TintedIcon :src="downloadIcon" color="bg-action" class="size-[18px]" />
          </button>
        </template>
        <template v-if="machineName" #strip>
          <p class="bg-selected-bg px-4 py-2.5 text-xs font-semibold break-words text-selected-text">{{ machineName }}</p>
        </template>
        <template #mobile>
          <div data-tour="page-filters" class="flex flex-col gap-3">
            <SalesItemFilter
              v-model:by="filterBy"
              v-model:product-ids="productIds"
              v-model:text="filterText"
              :products="products"
            />
            <LogFilterSelect v-model="paymentType" label="Metode Bayar" :options="PAYMENT_OPTIONS" />
            <div class="flex items-center justify-between gap-3">
              <button
                type="button"
                class="flex min-h-11 min-w-0 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm focus-visible:outline-2 focus-visible:outline-action-hover"
                :class="periodText ? 'font-semibold text-ink-black' : 'text-ink'"
                @click="openSheet = 'dates'"
              >
                <img :src="calendarIcon" alt="" />
                <span class="block truncate first-letter:uppercase">{{ periodText ?? 'Pilih Tanggal' }}</span>
              </button>
              <button
                v-if="hasFilters"
                type="button"
                class="min-h-11 shrink-0 px-1 text-sm font-bold text-action-hover focus-visible:outline-2 focus-visible:outline-action-hover"
                @click="resetFilters"
              >
                Hapus Semua
              </button>
            </div>
          </div>
        </template>
        <!-- Wraps neatly on narrower viewports, single row on wide desktops. -->
        <div class="flex flex-wrap items-end gap-4 xl:flex-nowrap xl:gap-5">
          <SalesItemFilter
            v-model:by="filterBy"
            v-model:product-ids="productIds"
            v-model:text="filterText"
            :products="products"
          />
          <LogFilterSelect v-model="paymentType" label="Metode Bayar" :options="PAYMENT_OPTIONS" />
          <div class="flex flex-wrap gap-4 sm:flex-nowrap xl:gap-5">
            <DateField v-model="startDate" label="Start Date" :max="endDate || undefined" />
            <DateField v-model="endDate" label="End Date" :min="startDate || undefined" />
          </div>
          <div class="ml-auto flex shrink-0 items-center gap-4">
            <AppButton v-if="hasFilters" icon="line-rotate-ccw" @click="resetFilters">Reset</AppButton>
            <button
              data-tour="page-download"
              type="button"
              class="inline-flex items-center justify-center gap-2 rounded-lg border border-line bg-action px-[25px] py-[11px] font-inter text-sm font-medium whitespace-nowrap text-white shadow-hairline transition-colors hover:bg-action-hover active:bg-action-pressed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover disabled:cursor-wait disabled:opacity-70"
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

    <DateRangeSheet
      :open="isMobile && openSheet === 'dates'"
      :start-date="startDate"
      :end-date="endDate"
      @close="openSheet = null"
      @apply="applyDates"
    />
    <SalesSortSheet
      :open="isMobile && openSheet === 'sort'"
      :sort-by="sortBy"
      :sort-dir="sortDir"
      @close="openSheet = null"
      @apply="applySort"
    />

    <AppToast v-model="toast" variant="error" />
  </DashboardLayout>
</template>
