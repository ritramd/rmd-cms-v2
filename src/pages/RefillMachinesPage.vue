<script setup lang="ts">
// Log › Log Refill Vending: machines with their refill (slot sync) history (v1 pages/refill-history/index.vue).
// Not in Figma; the Penjualan machine list layout (1097:20195) is reused. The dates carry over to the
// machine page; the machine search doesn't (it would search products there, as v1 notes).
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import PageHeader from '@/components/layout/PageHeader.vue'
import DateField from '@/components/sales/DateField.vue'
import MachineSearchField from '@/components/sales/MachineSearchField.vue'
import SalesMachineTable from '@/components/sales/SalesMachineTable.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppToast from '@/components/ui/AppToast.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { usePagedList } from '@/composables/usePagedList'
import { ApiError } from '@/services/api'
import { downloadRefillHistory } from '@/services/refillHistory'
import { fetchSalesMachines } from '@/services/sales'
import type { SalesMachine } from '@/types/sales'

const route = useRoute()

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
const toast = ref<string | null>(null)

const rangeError = computed(() =>
  startDate.value && endDate.value && endDate.value < startDate.value
    ? 'Tanggal akhir tidak boleh sebelum tanggal awal.'
    : null,
)
const hasFilters = computed(() => Boolean(search.value || startDate.value || endDate.value))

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
    toast.value = err instanceof ApiError ? err.message : 'Gagal mengunduh log refill vending.'
  } finally {
    downloadingId.value = null
  }
}
</script>

<template>
  <DashboardLayout title="Log Refill Vending">
    <template #header>
      <PageHeader title="Log Refill Vending">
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
      data-tour="page-content"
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
      :empty-text="search.trim() ? 'Tidak ada mesin yang cocok dengan pencarian.' : 'Belum ada mesin di akun kamu.'"
      @retry="load"
      @download="download"
    />

    <AppToast v-model="toast" variant="error" />
  </DashboardLayout>
</template>
