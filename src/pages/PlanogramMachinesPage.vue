<script setup lang="ts">
// Machine list entry point for Kelola Vending -> Planogram (/planogram -> /planogram/:machine).
// Reuses SalesMachineTable and MachineSearchField so machine picking stays consistent across modules.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import PageHeader from '@/components/layout/PageHeader.vue'
import MachineSearchField from '@/components/sales/MachineSearchField.vue'
import SalesMachineTable from '@/components/sales/SalesMachineTable.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { usePagedList } from '@/composables/usePagedList'
import { fetchSalesMachines } from '@/services/sales'

const route = useRoute()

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
      data-tour="page-content"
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
