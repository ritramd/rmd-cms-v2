<script setup lang="ts">
// Stok › Refill History: machines with their refill (slot sync) history (v1 pages/refill-history/index.vue).
// Not in Figma; the Penjualan machine list layout (1097:20195) is reused. The dates carry over to the
// machine page; the machine search doesn't (it would search products there, as v1 notes).
import { computed, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHeader from '@/components/layout/PageHeader.vue'
import DateField from '@/components/sales/DateField.vue'
import MachineSearchField from '@/components/sales/MachineSearchField.vue'
import SalesMachineTable from '@/components/sales/SalesMachineTable.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppToast from '@/components/ui/AppToast.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ApiError } from '@/services/api'
import { downloadRefillHistory } from '@/services/refillHistory'
import { fetchSalesMachines } from '@/services/sales'
import type { Pagination } from '@/types/product'
import type { SalesMachine } from '@/types/sales'

const route = useRoute()
const router = useRouter()

const queryText = (key: string) => (typeof route.query[key] === 'string' ? (route.query[key] as string) : '')
const startDate = ref(queryText('startDate'))
const endDate = ref(queryText('endDate'))
const search = ref(queryText('search'))
const page = ref(Number(queryText('page')) || 1)
const pageSize = ref(Number(queryText('itemPerPage')) || 10)

const machines = shallowRef<SalesMachine[]>([])
const pagination = ref<Pagination>({ page: 1, itemPerPage: 10, totalItem: 0, totalPage: 1 })
const loading = ref(true)
const error = ref<string | null>(null)
const toast = ref<string | null>(null)

const rangeError = computed(() =>
  startDate.value && endDate.value && endDate.value < startDate.value
    ? 'Tanggal akhir tidak boleh sebelum tanggal awal.'
    : null,
)
const hasFilters = computed(() => Boolean(search.value || startDate.value || endDate.value))

function syncQuery() {
  const query: Record<string, string> = {}
  if (startDate.value) query.startDate = startDate.value
  if (endDate.value) query.endDate = endDate.value
  if (search.value.trim()) query.search = search.value.trim()
  if (page.value !== 1) query.page = String(page.value)
  if (pageSize.value !== 10) query.itemPerPage = String(pageSize.value)
  void router.replace({ query })
}

let requestId = 0
async function load() {
  const id = ++requestId
  loading.value = true
  error.value = null
  syncQuery()
  try {
    const result = await fetchSalesMachines({
      page: page.value,
      itemPerPage: pageSize.value,
      search: search.value.trim() || undefined,
    })
    if (id !== requestId) return // a newer request superseded this one
    machines.value = result.data
    pagination.value = result.pagination
  } catch (err) {
    if (id !== requestId) return
    error.value = err instanceof ApiError ? err.message : 'Gagal memuat daftar mesin.'
  } finally {
    if (id === requestId) loading.value = false
  }
}

function reloadFromFirstPage() {
  if (page.value === 1) void load()
  else page.value = 1
}

let searchTimer: ReturnType<typeof setTimeout> | undefined
watch(search, () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(reloadFromFirstPage, 300)
})
watch(pageSize, reloadFromFirstPage)
watch(page, () => void load())
watch([startDate, endDate], () => {
  if (rangeError.value) toast.value = rangeError.value
  else syncQuery()
})
void load()

function resetFilters() {
  search.value = ''
  startDate.value = ''
  endDate.value = ''
}

function detailPath(code: string) {
  const params = new URLSearchParams()
  if (startDate.value) params.set('startDate', startDate.value)
  if (endDate.value) params.set('endDate', endDate.value)
  const query = params.toString()
  return `/refill-history/${encodeURIComponent(code)}${query ? `?${query}` : ''}`
}

const downloadingId = ref<number | null>(null)
async function download(machine: SalesMachine) {
  if (rangeError.value) {
    toast.value = rangeError.value
    return
  }
  downloadingId.value = machine.id
  try {
    await downloadRefillHistory(machine.code, {
      startDate: startDate.value || undefined,
      endDate: endDate.value || undefined,
    })
  } catch (err) {
    toast.value = err instanceof ApiError ? err.message : 'Gagal mengunduh refill history.'
  } finally {
    downloadingId.value = null
  }
}
</script>

<template>
  <DashboardLayout title="Refill History">
    <template #header>
      <PageHeader title="Refill History">
        <div class="flex flex-wrap items-end gap-6 lg:flex-nowrap">
          <MachineSearchField v-model="search" :machines="machines" placeholder="Cari kode atau nama mesin" />
          <div class="flex flex-wrap gap-6 sm:flex-nowrap">
            <DateField v-model="startDate" label="Tanggal Awal" :max="endDate || undefined" />
            <DateField v-model="endDate" label="Tanggal Akhir" :min="startDate || undefined" />
          </div>
          <div class="ml-auto flex shrink-0 items-center gap-4">
            <AppButton v-if="hasFilters" icon="line-rotate-ccw" @click="resetFilters">Reset</AppButton>
          </div>
        </div>
      </PageHeader>
    </template>

    <SalesMachineTable
      v-model:page="page"
      v-model:page-size="pageSize"
      :machines="machines"
      :total="pagination.totalItem"
      :total-pages="pagination.totalPage"
      :detail-path="detailPath"
      :downloading-id="downloadingId"
      :selectable="false"
      :loading="loading"
      :error="error"
      @retry="load"
      @download="download"
    />

    <AppToast v-model="toast" variant="error" />
  </DashboardLayout>
</template>
