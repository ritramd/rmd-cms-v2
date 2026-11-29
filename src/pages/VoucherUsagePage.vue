<script setup lang="ts">
// Voucher › Riwayat Penggunaan Voucher (v1 pages/sales-voucher-usages): where and how vouchers were used,
// searchable, and per owner for dev. Not in Figma; header and table follow the other list pages.
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHeader from '@/components/layout/PageHeader.vue'
import { fieldClass, fieldLabelClass, fieldStateClass } from '@/components/products/formStyles'
import VoucherUsageTable from '@/components/voucher/VoucherUsageTable.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ApiError } from '@/services/api'
import { getSession } from '@/services/auth'
import { fetchMineClients, fetchVoucherUsages } from '@/services/salesVoucher'
import type { Pagination } from '@/types/product'
import type { MineClient, VoucherUsage } from '@/types/salesVoucher'

const route = useRoute()
const router = useRouter()
const isDev = (getSession()?.subRole ?? '').includes('dev')

const queryText = (key: string) => (typeof route.query[key] === 'string' ? (route.query[key] as string) : '')
const search = ref(queryText('search'))
const ownerFilter = ref(Number(queryText('ownerUserId')) || 0)
const page = ref(Number(queryText('page')) || 1)
const pageSize = ref(Number(queryText('itemPerPage')) || 10)

const rows = shallowRef<VoucherUsage[]>([])
const clients = shallowRef<MineClient[]>([])
const pagination = ref<Pagination>({ page: 1, itemPerPage: 10, totalItem: 0, totalPage: 1 })
const loading = ref(true)
const error = ref<string | null>(null)

function syncQuery() {
  const query: Record<string, string> = {}
  if (search.value.trim()) query.search = search.value.trim()
  if (ownerFilter.value) query.ownerUserId = String(ownerFilter.value)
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
    const result = await fetchVoucherUsages({
      page: page.value,
      itemPerPage: pageSize.value,
      search: search.value.trim() || undefined,
      ownerUserId: ownerFilter.value || undefined,
    })
    if (id !== requestId) return // a newer request superseded this one
    rows.value = result.data
    pagination.value = result.pagination
  } catch (err) {
    if (id !== requestId) return
    error.value = err instanceof ApiError ? err.message : 'Gagal memuat riwayat voucher.'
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
watch([ownerFilter, pageSize], reloadFromFirstPage)
watch(page, () => void load())
onMounted(() => {
  void load()
  if (isDev) {
    fetchMineClients()
      .then((list) => (clients.value = list))
      .catch(() => (clients.value = []))
  }
})

const emptyText = computed(() =>
  search.value.trim() || ownerFilter.value ? 'Tidak ada pemakaian yang cocok.' : 'Belum ada voucher yang dipakai.',
)
</script>

<template>
  <DashboardLayout title="Riwayat Penggunaan Voucher">
    <template #header>
      <PageHeader v-model:search="search" title="Riwayat Penggunaan Voucher" search-placeholder="Cari kode voucher…">
        <div v-if="clients.length" class="flex flex-wrap items-end gap-6">
          <label class="flex min-w-56 flex-col gap-1">
            <span :class="fieldLabelClass">Owner</span>
            <select v-model="ownerFilter" :class="[fieldClass, fieldStateClass(false), 'h-10 text-sm']">
              <option :value="0">Semua owner</option>
              <option v-for="c in clients" :key="c.id" :value="c.id">{{ c.name }}</option>
            </select>
          </label>
        </div>
      </PageHeader>
    </template>

    <VoucherUsageTable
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
  </DashboardLayout>
</template>
