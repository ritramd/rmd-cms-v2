<script setup lang="ts">
// Figma: 7.10-D-Vending Sales-almost expired (1097:27019)
// Main Almost Expired vending machines list orchestrator
// Mirrored from legacy rmd-cms (pages/diskon-kedaluarsa/index.vue)
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import PageHeader from '@/components/layout/PageHeader.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import EntriesFooter from '@/components/ui/EntriesFooter.vue'
import EntriesSelect from '@/components/ui/EntriesSelect.vue'
import AlmostExpiredMachineTable from '@/components/almost-expired/AlmostExpiredMachineTable.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { usePagedList } from '@/composables/usePagedList'
import { fetchAlmostExpiredMachines } from '@/services/almostExpired'
import type { AlmostExpiredMachine } from '@/types/almostExpired'

const route = useRoute()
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
        search-placeholder="Cari mesin..."
        @submit="reloadFromFirstPage"
      >
        <!-- Secondary Search bar matching Figma 1097:27135 -->
        <div class="flex items-center gap-6">
          <div class="relative w-[480px] max-w-full">
            <span class="sr-only">Cari produk apa</span>
            <AppIcon
              name="search-sm"
              class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-placeholder"
            />
            <input
              v-model="searchQuery"
              type="search"
              placeholder="Cari produk apa"
              class="w-full rounded-lg border border-line bg-surface py-2.5 pr-3.5 pl-9 text-sm text-ink-strong outline-none placeholder:text-ink-subtle focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
              @keydown.enter="reloadFromFirstPage"
            />
          </div>
        </div>
      </PageHeader>
    </template>

    <div class="rounded-2xl border border-line-faint bg-surface p-4 md:p-8 shadow-card font-inter">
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
