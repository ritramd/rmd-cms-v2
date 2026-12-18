<script setup lang="ts">
// Penjualan › Vending Sales Membership, one machine (v1 pages/vending-sales-membership/[machine].vue): sales
// paid with a member card. Not in Figma; filters follow Vending Sales detail and apply as they change.
import { computed, onMounted, ref, shallowRef } from 'vue'
import { useRoute } from 'vue-router'
import BarDownloadButton from '@/components/layout/BarDownloadButton.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import LogDownloadButton from '@/components/log/LogDownloadButton.vue'
import LogFilterSelect from '@/components/log/LogFilterSelect.vue'
import MemberSalesTable from '@/components/membership/MemberSalesTable.vue'
import DateField from '@/components/sales/DateField.vue'
import DateRangeButton from '@/components/sales/DateRangeButton.vue'
import ProductSearchField from '@/components/sales/ProductSearchField.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppToast from '@/components/ui/AppToast.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { usePagedList } from '@/composables/usePagedList'
import { ApiError } from '@/services/api'
import { downloadMemberSales, fetchMemberSales } from '@/services/membership'
import { fetchSoldProducts } from '@/services/sales'
import type { MemberPaymentType, MemberSalesFilter } from '@/types/membership'
import type { SoldProduct } from '@/types/sales'

const props = defineProps<{
  machine: string
}>()

const route = useRoute()

const PAYMENT_OPTIONS: { label: string; value: MemberPaymentType }[] = [
  { label: 'Semua', value: '' },
  { label: 'Tunai', value: 'Tunai' },
  { label: 'Non-tunai', value: 'Non-tunai' },
]

const queryText = (key: string) => (typeof route.query[key] === 'string' ? (route.query[key] as string) : '')
const productIds = ref<number[]>(
  queryText('productId')
    .split(',')
    .map(Number)
    .filter((id) => id > 0),
)
const paymentType = ref<MemberPaymentType>(
  PAYMENT_OPTIONS.some((o) => o.value === queryText('paymentType')) ? (queryText('paymentType') as MemberPaymentType) : '',
)
const startDate = ref(queryText('startDate'))
const endDate = ref(queryText('endDate'))

const products = shallowRef<SoldProduct[]>([])
const toast = ref<string | null>(null)

const rangeError = computed(() =>
  startDate.value && endDate.value && endDate.value < startDate.value
    ? 'Tanggal akhir tidak boleh sebelum tanggal awal.'
    : null,
)
const filter = computed<MemberSalesFilter>(() => ({
  startDate: startDate.value || undefined,
  endDate: endDate.value || undefined,
  paymentType: paymentType.value,
  productIds: productIds.value,
}))
const hasFilters = computed(() =>
  Boolean(productIds.value.length || paymentType.value || startDate.value || endDate.value),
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
  fetch: (page, itemPerPage) => fetchMemberSales(props.machine, { ...filter.value, page, itemPerPage }),
  fallbackError: 'Gagal memuat transaksi.',
  query: () => ({
    productId: productIds.value.join(','),
    paymentType: paymentType.value,
    startDate: startDate.value,
    endDate: endDate.value,
  }),
  filters: [productIds, paymentType, startDate, endDate],
  beforeLoad: () => {
    if (!rangeError.value) return true
    toast.value = rangeError.value
    return false
  },
})
onMounted(() => {
  void load()
  fetchSoldProducts(props.machine)
    .then((list) => (products.value = list))
    .catch(() => (products.value = [])) // the product search just stays empty
})

function resetFilters() {
  productIds.value = []
  paymentType.value = ''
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
    await downloadMemberSales(props.machine, filter.value)
  } catch (err) {
    toast.value = err instanceof ApiError ? err.message : 'Gagal mengunduh data penjualan.'
  } finally {
    downloading.value = false
  }
}

const emptyText = computed(() =>
  hasFilters.value ? 'Tidak ada transaksi yang cocok dengan filter.' : 'Belum ada transaksi member di mesin ini.',
)
</script>

<template>
  <DashboardLayout :title="`Vending Sales Membership ${machine}`">
    <template #header>
      <PageHeader :title="`Sales Membership ${machine}`">
        <template #actions><BarDownloadButton :busy="downloading" @click="download" /></template>
        <template #mobile>
          <div data-tour="page-filters" class="flex flex-col gap-3">
            <ProductSearchField v-model="productIds" :products="products" />
            <LogFilterSelect v-model="paymentType" label="Metode Bayar" :options="PAYMENT_OPTIONS" />
            <div class="flex items-center justify-between gap-3">
              <DateRangeButton v-model:start-date="startDate" v-model:end-date="endDate" />
              <button v-if="hasFilters" type="button" class="min-h-11 shrink-0 px-1 text-sm font-bold text-action-hover focus-visible:outline-2 focus-visible:outline-action-hover" @click="resetFilters">Hapus Semua</button>
            </div>
          </div>
        </template>
        <div class="flex flex-wrap items-end gap-6 lg:flex-nowrap">
          <ProductSearchField v-model="productIds" :products="products" />
          <LogFilterSelect v-model="paymentType" label="Metode Bayar" :options="PAYMENT_OPTIONS" />
          <div class="flex flex-wrap gap-6 sm:flex-nowrap">
            <DateField v-model="startDate" label="Start Date" :max="endDate || undefined" />
            <DateField v-model="endDate" label="End Date" :min="startDate || undefined" />
          </div>
          <div class="ml-auto flex shrink-0 items-center gap-4">
            <AppButton v-if="hasFilters" icon="line-rotate-ccw" @click="resetFilters">Reset</AppButton>
            <LogDownloadButton :busy="downloading" @click="download" />
          </div>
        </div>
      </PageHeader>
    </template>

    <MemberSalesTable
      data-tour="page-content"
      v-model:page="page"
      v-model:page-size="pageSize"
      :sales="sales"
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
