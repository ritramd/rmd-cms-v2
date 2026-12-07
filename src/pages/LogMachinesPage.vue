<script setup lang="ts">
// Log Transaksi / Log Error: machine list leading to each machine's log (v1 pages/log-transaksi/index.vue,
// pages/log-error/index.vue). No Figma frame; the Penjualan machine list layout (1097:20195) is reused.
// v1's error-log downloads point at /log-error/download, which the backend doesn't have, so there are none here.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import PageHeader from '@/components/layout/PageHeader.vue'
import LogNotice from '@/components/log/LogNotice.vue'
import MachineSearchField from '@/components/sales/MachineSearchField.vue'
import SalesMachineTable from '@/components/sales/SalesMachineTable.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { usePagedList } from '@/composables/usePagedList'
import { getSession } from '@/services/auth'
import { fetchSalesMachines } from '@/services/sales'
import { hasAnyPackage } from '@/utils/access'

const props = defineProps<{
  kind: 'transaction' | 'error'
}>()

const route = useRoute()

const title = computed(() => (props.kind === 'transaction' ? 'Log Transaksi' : 'Log Error'))
const basePath = computed(() => (props.kind === 'transaction' ? '/log-transaksi' : '/log-error'))
const detailPath = (code: string) => `${basePath.value}/${encodeURIComponent(code)}`
/** v1: Log Transaksi needs a package (ALL_CAN); Log Error has no package gate. */
const hasAccess = props.kind === 'error' || hasAnyPackage(getSession())

// Filters live in the URL like v1 (?search=&page=&itemPerPage=), so "back" from a machine keeps them.
const queryText = (key: string) => (typeof route.query[key] === 'string' ? (route.query[key] as string) : '')
const search = ref(queryText('search'))

const {
  rows: machines,
  pagination,
  page,
  pageSize,
  loading,
  error,
  load,
} = usePagedList({
  fetch: (page, itemPerPage) => fetchSalesMachines({ page, itemPerPage, search: search.value.trim() || undefined }),
  fallbackError: 'Gagal memuat daftar mesin.',
  query: () => ({ search: search.value.trim() }),
  typed: [search],
})
if (hasAccess) void load()
</script>

<template>
  <DashboardLayout :title="title">
    <template #header>
      <PageHeader :title="title">
        <div v-if="hasAccess" class="flex flex-wrap items-end gap-6">
          <MachineSearchField v-model="search" :machines="machines" placeholder="Cari kode atau nama mesin" />
        </div>
      </PageHeader>
    </template>

    <LogNotice
      v-if="!hasAccess"
      title="Halaman ini tersedia untuk akun berlangganan."
      message="Aktifkan paket Starter, Pro, atau Priority untuk melihat log transaksi."
    />
    <SalesMachineTable
      data-tour="page-content"
      v-else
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
      :empty-text="search.trim() ? 'Tidak ada mesin yang cocok dengan pencarian.' : 'Belum ada mesin di akun kamu.'"
      @retry="load"
    />
  </DashboardLayout>
</template>
