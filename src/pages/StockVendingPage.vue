<script setup lang="ts">
// Figma: Stok → Stok Vending (1097:23235); mobile 1097:62180. Logic from rmd-cms v1 pages/stok-vending/index.vue.
// The design's product search and date fields aren't used here: stock levels are per machine and current.
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import downloadIcon from '@/assets/sales/download.svg'
import PageHeader from '@/components/layout/PageHeader.vue'
import StockCards from '@/components/stock/StockCards.vue'
import StockLevelTabs from '@/components/stock/StockLevelTabs.vue'
import StockReportModal from '@/components/stock/StockReportModal.vue'
import StockTable from '@/components/stock/StockTable.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppToast from '@/components/ui/AppToast.vue'
import SelectionBar from '@/components/ui/SelectionBar.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { usePagedList } from '@/composables/usePagedList'
import { useStockLevels } from '@/composables/useStockLevels'
import { ApiError } from '@/services/api'
import { downloadStockReport, fetchStockMachines } from '@/services/stock'
import type { StockMachine, StockReportType } from '@/types/stock'

const route = useRoute()

// Filters live in the URL like v1 (?search=&page=&itemPerPage=), plus the stock level order.
const queryText = (key: string) => (typeof route.query[key] === 'string' ? (route.query[key] as string) : '')

const search = ref(queryText('search'))
const sortDir = ref<'asc' | 'desc'>(queryText('sortDir') === 'desc' ? 'desc' : 'asc')

const { isMobile } = useBreakpoint()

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
  fetch: (page, itemPerPage) =>
    fetchStockMachines({ page, itemPerPage, search: search.value.trim() || undefined, sortDir: sortDir.value }),
  fallbackError: 'Gagal memuat stok mesin.',
  query: () => ({ search: search.value.trim(), sortDir: sortDir.value !== 'asc' ? sortDir.value : undefined }),
  filters: [sortDir],
  typed: [search],
  // Phones show every machine in tabs instead (useStockLevels).
  beforeLoad: () => !isMobile.value,
})
const selected = ref<StockMachine[]>([])
const toast = ref<string | null>(null)
void load()

const {
  tab,
  counts,
  rows: levelRows,
  hasMore,
  more,
  loading: levelsLoading,
  error: levelsError,
  load: loadLevels,
} = useStockLevels({ search, sortDir, enabled: isMobile })

// The paged list keeps the URL in step with the filters, but it doesn't load on phones.
watch([search, sortDir], () => {
  if (isMobile.value) syncQuery()
})

const selecting = ref(false)
function stopSelecting() {
  selecting.value = false
  selected.value = []
}

watch(isMobile, (mobile) => {
  if (mobile) return
  // The table would not show that machines were picked on the narrow screen.
  if (selecting.value) stopSelecting()
  // The search and order may have changed since the table last loaded, if it did at all.
  void load()
})

// Download: one machine from its row, or the selection from the header; both ask Ringkasan or Detail first.
const downloadFor = ref<StockMachine[] | null>(null)
const downloading = ref<StockReportType | null>(null)
const downloadError = ref<string | null>(null)

function askDownload(list: StockMachine[]) {
  if (!list.length) {
    toast.value = 'Pilih mesin vending terlebih dahulu untuk mengunduh laporan stok.'
    return
  }
  downloadError.value = null
  downloadFor.value = list
}

async function download(type: StockReportType) {
  if (!downloadFor.value) return
  downloading.value = type
  downloadError.value = null
  try {
    await downloadStockReport(type, downloadFor.value)
    downloadFor.value = null
  } catch (err) {
    downloadError.value = err instanceof ApiError ? err.message : 'Gagal mengunduh laporan stok.'
  } finally {
    downloading.value = null
  }
}

// "Lihat" opens the machine's restock history, like v1's (hidden) "Histori Stok Ulang" column.
const emptyText = computed(() => (search.value.trim() ? 'Tidak ada mesin yang cocok.' : 'Belum ada mesin dengan produk.'))
</script>

<template>
  <DashboardLayout title="Stok Vending">
    <template #header>
      <PageHeader v-model:search="search" title="Stok Vending" search-placeholder="Cari mesin...">
        <template #actions>
          <button
            type="button"
            data-tour="stock-download"
            class="min-h-11 shrink-0 rounded-lg px-2 text-sm font-bold text-action-hover focus-visible:outline-2 focus-visible:outline-action-hover"
            @click="selecting ? stopSelecting() : (selecting = true)"
          >
            {{ selecting ? 'Batal' : 'Pilih' }}
          </button>
          <button
            type="button"
            :aria-label="sortDir === 'asc' ? 'Urutkan: terendah dulu' : 'Urutkan: tertinggi dulu'"
            class="flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-action-hover"
            @click="sortDir = sortDir === 'asc' ? 'desc' : 'asc'"
          >
            <AppIcon name="line-sort" class="size-6 transition-transform" :class="sortDir === 'desc' && '-scale-y-100'" />
          </button>
        </template>
        <template #mobile><StockLevelTabs v-model="tab" :counts="counts" /></template>
        <div class="flex justify-end">
          <button
            type="button"
            data-tour="stock-download"
            class="inline-flex items-center justify-center gap-2 rounded-lg border border-line bg-action px-[25px] py-[11px] font-inter text-sm font-medium whitespace-nowrap text-white shadow-hairline transition-colors hover:bg-action-hover active:bg-action-pressed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover"
            @click="askDownload(selected)"
          >
            <img :src="downloadIcon" alt="" />
            {{ selected.length ? `Download (${selected.length})` : 'Download' }}
          </button>
        </div>
      </PageHeader>
    </template>

    <StockCards
      v-if="isMobile"
      data-tour="stock-table"
      v-model:selected="selected"
      :machines="levelRows"
      :has-more="hasMore"
      :selecting="selecting"
      :loading="levelsLoading"
      :error="levelsError"
      :empty-text="tab === 'all' ? emptyText : 'Tidak ada mesin di level ini.'"
      @retry="loadLevels"
      @more="more"
      @download="askDownload([$event])"
    />
    <StockTable
      v-else
      data-tour="stock-table"
      v-model:page="page"
      v-model:page-size="pageSize"
      v-model:sort-dir="sortDir"
      v-model:selected="selected"
      :machines="machines"
      :total="pagination.totalItem"
      :total-pages="pagination.totalPage"
      :loading="loading"
      :error="error"
      :empty-text="emptyText"
      @retry="load"
      @download="askDownload([$event])"
    />

    <SelectionBar
      v-if="isMobile && selecting"
      :count="selected.length"
      action-label="Unduh"
      @action="askDownload(selected)"
    />

    <StockReportModal
      :machines="downloadFor"
      :busy="downloading"
      :error="downloadError"
      @download="download"
      @close="downloadFor = null"
    />
    <AppToast v-model="toast" variant="error" />
  </DashboardLayout>
</template>
