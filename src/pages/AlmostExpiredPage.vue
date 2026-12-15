<script setup lang="ts">
// Figma: 7.10-D-Vending Sales-almost expired (1097:27019); on phones one search and a switch to Flashsale (1097:71976)
// Main Almost Expired vending machines list orchestrator
// Mirrored from legacy rmd-cms (pages/diskon-kedaluarsa/index.vue)
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import HeaderSearchField from '@/components/layout/HeaderSearchField.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import EntriesFooter from '@/components/ui/EntriesFooter.vue'
import EntriesSelect from '@/components/ui/EntriesSelect.vue'
import SegmentedLinks from '@/components/ui/SegmentedLinks.vue'
import SalesMachineCards from '@/components/sales/SalesMachineCards.vue'
import AlmostExpiredMachineTable from '@/components/almost-expired/AlmostExpiredMachineTable.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { PROMO_PAGES } from '@/config/promo'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { usePagedList } from '@/composables/usePagedList'
import { fetchAlmostExpiredMachines } from '@/services/almostExpired'
import type { AlmostExpiredMachine } from '@/types/almostExpired'

const route = useRoute()
const { isMobile } = useBreakpoint()
const searchQuery = ref(typeof route.query.search === 'string' ? route.query.search : '')

const {
  rows: machines,
  pagination,
  page,
  pageSize,
  loading,
  error,
  load: loadData,
  reloadFromFirstPage,
} = usePagedList<AlmostExpiredMachine>({
  fetch: (p, itemPerPage) =>
    fetchAlmostExpiredMachines({ page: p, itemPerPage, search: searchQuery.value.trim() || undefined }),
  fallbackError: 'Gagal memuat daftar vending machine.',
  query: () => ({ search: searchQuery.value.trim() || undefined }),
  typed: [searchQuery],
})

// Phones: the same machine cards as the other machine pickers.
const cardMachines = computed(() => machines.value.map(({ id, code, location }) => ({ id, code, name: location })))
const detailPath = (code: string) => `/almost-expired/${encodeURIComponent(code)}`
const noPicks = new Set<number>()

const startIndex = computed(() => (page.value - 1) * pageSize.value + 1)

onMounted(() => {
  void loadData()
})
</script>

<template>
  <DashboardLayout title="Almost Expired Item">
    <template #header>
      <PageHeader
        v-model:search="searchQuery"
        title="Almost Expired Item"
        mobile-title="Almost Expired"
        :search-placeholder="isMobile ? '' : 'Cari mesin...'"
        @submit="reloadFromFirstPage"
      >
        <template #mobile>
          <SegmentedLinks label="Atur Promo" :items="PROMO_PAGES" />
          <HeaderSearchField v-model="searchQuery" data-tour="page-search" placeholder="Cari kode atau nama mesin" />
        </template>
        <!-- Secondary Search bar matching Figma 1097:27135 -->
        <div class="flex items-center gap-6">
          <div class="relative w-[480px] max-w-full">
            <span class="sr-only">Cari produk apa</span>
            <AppIcon
              name="search-sm"
              class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink"
            />
            <input
              v-model="searchQuery"
              type="search"
              placeholder="Cari produk apa"
              class="w-full rounded-lg border border-control-border bg-surface py-2.5 pr-3.5 pl-9 text-sm text-ink-black outline-none placeholder:text-control-border focus:border-action-hover focus:ring-2 focus:ring-action-hover/20 transition"
              @keydown.enter="reloadFromFirstPage"
            />
          </div>
        </div>
      </PageHeader>
    </template>

    <SalesMachineCards
      v-if="isMobile"
      data-tour="page-content"
      v-model:page="page"
      v-model:page-size="pageSize"
      :machines="cardMachines"
      :total="pagination.totalItem"
      :total-pages="pagination.totalPage"
      :detail-path="detailPath"
      :selected-ids="noPicks"
      :loading="loading"
      :error="error"
      :empty-text="searchQuery.trim() ? 'Tidak ada vending machine yang cocok dengan pencarian.' : 'Belum ada vending machine di akun kamu.'"
      @retry="loadData"
    />
    <div v-else class="rounded-2xl border border-line bg-surface p-4 md:p-8 shadow-card font-inter">
      <!-- Table top bar: Show Entries -->
      <div class="mb-6 flex flex-wrap items-center justify-between gap-4">
        <EntriesSelect v-model="pageSize" />
      </div>

      <!-- Machines Table -->
      <AlmostExpiredMachineTable
        data-tour="page-content"
        :machines="machines"
        :loading="loading"
        :error="error"
        :filtered="!!searchQuery.trim()"
        :start-index="startIndex"
        @retry="loadData"
      />

      <!-- Table Footer: Showing X to Y of Z entries + Pagination -->
      <EntriesFooter
        v-model:page="page"
        :page-size="pageSize"
        :count="machines.length"
        :total="pagination.totalItem"
        :total-pages="pagination.totalPage"
        :hidden="loading || !!error || machines.length === 0"
      />
    </div>
  </DashboardLayout>
</template>
