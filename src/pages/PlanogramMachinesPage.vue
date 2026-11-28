<script setup lang="ts">
// Machine list entry point for Kelola Vending -> Planogram (/planogram -> /planogram/:machine).
// Reuses SalesMachineTable and MachineSearchField so machine picking stays consistent across modules.
import { ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHeader from '@/components/layout/PageHeader.vue'
import MachineSearchField from '@/components/sales/MachineSearchField.vue'
import SalesMachineTable from '@/components/sales/SalesMachineTable.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ApiError } from '@/services/api'
import { fetchSalesMachines } from '@/services/sales'
import type { Pagination } from '@/types/product'
import type { SalesMachine } from '@/types/sales'

const route = useRoute()
const router = useRouter()

const queryText = (key: string) => (typeof route.query[key] === 'string' ? (route.query[key] as string) : '')
const search = ref(queryText('search'))
const page = ref(Number(queryText('page')) || 1)
const pageSize = ref(Number(queryText('itemPerPage')) || 10)

const machines = shallowRef<SalesMachine[]>([])
const pagination = ref<Pagination>({ page: 1, itemPerPage: 10, totalItem: 0, totalPage: 1 })
const loading = ref(true)
const error = ref<string | null>(null)

function syncQuery() {
  const query: Record<string, string> = {}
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
    if (id !== requestId) return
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
void load()

const detailPath = (code: string) => `/planogram/${encodeURIComponent(code)}`
</script>

<template>
  <DashboardLayout title="Planogram">
    <template #header>
      <PageHeader
        title="Planogram"
        subtitle="Pilih mesin vending untuk melihat, menambah, atau mengubah susunan slot produk"
      >
        <div class="flex flex-wrap items-end gap-6">
          <MachineSearchField v-model="search" :machines="machines" placeholder="Cari kode atau nama mesin" />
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
      :selectable="false"
      :downloadable="false"
      :loading="loading"
      :error="error"
      @retry="load"
    />
  </DashboardLayout>
</template>
