<script setup lang="ts">
// Voucher › Riwayat Penggunaan Voucher (v1 pages/sales-voucher-usages): where and how vouchers were used,
// searchable, and per owner for dev. Not in Figma; header and table follow the other list pages.
import { computed, onMounted, ref, shallowRef } from 'vue'
import { useRoute } from 'vue-router'
import PageHeader from '@/components/layout/PageHeader.vue'
import LogFilterSelect from '@/components/log/LogFilterSelect.vue'
import VoucherUsageTable from '@/components/voucher/VoucherUsageTable.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { usePagedList } from '@/composables/usePagedList'
import { getSession } from '@/services/auth'
import { fetchMineClients, fetchVoucherUsages } from '@/services/salesVoucher'
import type { MineClient } from '@/types/salesVoucher'

const route = useRoute()
const isDev = (getSession()?.subRole ?? '').includes('dev')

const queryText = (key: string) => (typeof route.query[key] === 'string' ? (route.query[key] as string) : '')
const search = ref(queryText('search'))
const ownerFilter = ref(Number(queryText('ownerUserId')) || 0)

const clients = shallowRef<MineClient[]>([])

const ownerOptions = computed(() => [
  { label: 'Semua owner', value: '' },
  ...clients.value.map((c) => ({ label: c.name, value: String(c.id) })),
])
const ownerText = computed({
  get: () => (ownerFilter.value ? String(ownerFilter.value) : ''),
  set: (v: string) => (ownerFilter.value = Number(v) || 0),
})

const {
  rows,
  pagination,
  page,
  pageSize,
  loading,
  error,
  load,
} = usePagedList({
  fetch: (page, itemPerPage) =>
    fetchVoucherUsages({
      page,
      itemPerPage,
      search: search.value.trim() || undefined,
      ownerUserId: ownerFilter.value || undefined,
    }),
  fallbackError: 'Gagal memuat riwayat voucher.',
  query: () => ({ search: search.value.trim(), ownerUserId: ownerFilter.value ? String(ownerFilter.value) : undefined }),
  filters: [ownerFilter],
  typed: [search],
})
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
          <LogFilterSelect v-model="ownerText" label="Owner" :options="ownerOptions" />
        </div>
      </PageHeader>
    </template>

    <VoucherUsageTable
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
  </DashboardLayout>
</template>
