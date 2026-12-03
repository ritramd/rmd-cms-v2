<script setup lang="ts">
// Penjualan › Vending Sales Membership, one machine (v1 pages/vending-sales-membership/[machine].vue): sales
// paid with a member card. Not in Figma; filters follow Vending Sales detail and apply as they change.
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHeader from '@/components/layout/PageHeader.vue'
import LogDownloadButton from '@/components/log/LogDownloadButton.vue'
import LogFilterSelect from '@/components/log/LogFilterSelect.vue'
import MemberSalesTable from '@/components/membership/MemberSalesTable.vue'
import DateField from '@/components/sales/DateField.vue'
import ProductSearchField from '@/components/sales/ProductSearchField.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppToast from '@/components/ui/AppToast.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ApiError } from '@/services/api'
import { downloadMemberSales, fetchMemberSales } from '@/services/membership'
import { fetchSoldProducts } from '@/services/sales'
import type { MemberPaymentType, MemberSale, MemberSalesFilter } from '@/types/membership'
import type { Pagination } from '@/types/product'
import type { SoldProduct } from '@/types/sales'

const props = defineProps<{
  machine: string
}>()

const route = useRoute()
const router = useRouter()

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
const page = ref(Number(queryText('page')) || 1)
const pageSize = ref(Number(queryText('itemPerPage')) || 10)

const sales = shallowRef<MemberSale[]>([])
const products = shallowRef<SoldProduct[]>([])
const pagination = ref<Pagination>({ page: 1, itemPerPage: 10, totalItem: 0, totalPage: 1 })
const loading = ref(true)
const error = ref<string | null>(null)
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

function syncQuery() {
  const query: Record<string, string> = {}
  if (productIds.value.length) query.productId = productIds.value.join(',')
  if (paymentType.value) query.paymentType = paymentType.value
  if (startDate.value) query.startDate = startDate.value
  if (endDate.value) query.endDate = endDate.value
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
    const result = await fetchMemberSales(props.machine, { ...filter.value, page: page.value, itemPerPage: pageSize.value })
    if (id !== requestId) return // a newer request superseded this one
    sales.value = result.data
    pagination.value = result.pagination
  } catch (err) {
    if (id !== requestId) return
    error.value = err instanceof ApiError ? err.message : 'Gagal memuat transaksi.'
  } finally {
    if (id === requestId) loading.value = false
  }
}

function reloadFromFirstPage() {
  if (page.value === 1) void load()
  else page.value = 1
}

watch([productIds, paymentType, startDate, endDate, pageSize], reloadFromFirstPage)
watch(page, () => void load())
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
