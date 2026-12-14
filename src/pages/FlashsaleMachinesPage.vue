<script setup lang="ts">
// Flashsale entry (v1 pages/flashsale/index.vue): pick a machine, then manage its flashsale at /flashsale/:machine.
// Reuses SalesMachineTable and MachineSearchField like the other machine pickers.
// On phones a switch leads to Almost Expired (1097:71544).
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import HeaderSearchField from '@/components/layout/HeaderSearchField.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import MachineSearchField from '@/components/sales/MachineSearchField.vue'
import SalesMachineTable from '@/components/sales/SalesMachineTable.vue'
import SegmentedLinks from '@/components/ui/SegmentedLinks.vue'
import { PROMO_PAGES } from '@/config/promo'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { usePagedList } from '@/composables/usePagedList'
import { fetchSalesMachines } from '@/services/sales'

const route = useRoute()
const search = ref(typeof route.query.search === 'string' ? route.query.search : '')

const { rows: machines, pagination, page, pageSize, loading, error, load } = usePagedList({
  fetch: (page, itemPerPage) => fetchSalesMachines({ page, itemPerPage, search: search.value.trim() || undefined }),
  fallbackError: 'Gagal memuat daftar mesin.',
  query: () => ({ search: search.value.trim() }),
  typed: [search],
})
void load()

const detailPath = (code: string) => `/flashsale/${encodeURIComponent(code)}`
</script>

<template>
  <DashboardLayout title="Flashsale">
    <template #header>
      <PageHeader title="Flashsale" subtitle="Pilih mesin vending untuk mengatur produk flashsale-nya">
        <template #mobile>
          <SegmentedLinks label="Atur Promo" :items="PROMO_PAGES" />
          <HeaderSearchField v-model="search" data-tour="page-search" placeholder="Cari kode atau nama mesin" />
        </template>
        <div class="flex flex-wrap items-end gap-6">
          <MachineSearchField v-model="search" :machines="machines" placeholder="Cari kode atau nama mesin" />
        </div>
      </PageHeader>
    </template>

    <SalesMachineTable
      v-model:page="page"
      v-model:page-size="pageSize"
      data-tour="flashsale-machines"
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
