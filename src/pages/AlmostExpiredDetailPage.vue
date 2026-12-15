<script setup lang="ts">
// Figma: 7.11-D-Vending Sales-almost expired-detail (1097:30280); mobile 1097:72109–1097:72318
// Detail view for almost expired items of a specific vending machine
// Mirrored from legacy rmd-cms (pages/diskon-kedaluarsa/[machine].vue)
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import HeaderSearchField from '@/components/layout/HeaderSearchField.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import AppBreadcrumb from '@/components/ui/AppBreadcrumb.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppToast from '@/components/ui/AppToast.vue'
import EntriesFooter from '@/components/ui/EntriesFooter.vue'
import EntriesSelect from '@/components/ui/EntriesSelect.vue'
import SelectionBar from '@/components/ui/SelectionBar.vue'
import AlmostExpiredItemCards from '@/components/almost-expired/AlmostExpiredItemCards.vue'
import AlmostExpiredItemTable from '@/components/almost-expired/AlmostExpiredItemTable.vue'
import EditAlmostExpiredModal from '@/components/almost-expired/EditAlmostExpiredModal.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { useReadOnly } from '@/composables/useReadOnly'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { usePagedList } from '@/composables/usePagedList'
import { fetchAlmostExpiredItems, saveAlmostExpiredRules, toggleAlmostExpiredStatus } from '@/services/almostExpired'
import { ApiError } from '@/services/api'
import type { AlmostExpiredItem } from '@/types/almostExpired'

const route = useRoute()

const machineCode = computed(() => String(route.params.machine ?? ''))
const searchQuery = ref(typeof route.query.search === 'string' ? route.query.search : '')

const {
  rows: items,
  pagination,
  page,
  pageSize,
  loading,
  error,
  load: loadData,
  reloadFromFirstPage,
} = usePagedList<AlmostExpiredItem>({
  fetch: (p, itemPerPage) =>
    fetchAlmostExpiredItems(machineCode.value, { page: p, itemPerPage, search: searchQuery.value.trim() || undefined }),
  fallbackError: 'Gagal memuat produk yang mendekati kedaluwarsa.',
  query: () => ({ search: searchQuery.value.trim() || undefined }),
  typed: [searchQuery],
})

const selectedIds = ref<number[]>([])
const statusBusyIds = ref<number[]>([])

// Phones: items are picked after tapping "Pilih", and only what is picked and on screen gets the discount.
const { isMobile } = useBreakpoint()
const selecting = ref(false)
const pickedItems = computed(() => items.value.filter((item) => selectedIds.value.includes(item.id)))

function stopSelecting() {
  selecting.value = false
  selectedIds.value = []
}

watch(isMobile, (mobile) => {
  if (!mobile && selecting.value) stopSelecting()
})
watch([searchQuery, page], () => {
  if (selecting.value) selectedIds.value = []
})

const emptyText = computed(() =>
  searchQuery.value.trim()
    ? 'Tidak ada produk yang cocok dengan pencarian.'
    : 'Tidak ada produk yang mendekati kedaluwarsa (15 hari atau kurang) pada vending machine ini.',
)
const readOnly = useReadOnly()
const isSubmitting = ref(false)
const saveError = ref<string | null>(null)

// Modal state
const showEditModal = ref(false)
const itemsToEdit = ref<AlmostExpiredItem[]>([])

// Feedback toasts
const toastMessage = ref<string | null>(null)
const toastType = ref<'success' | 'error'>('success')

const breadcrumbItems = computed(() => [
  { label: 'Almost Expired Item', to: { name: 'almost-expired' } },
  { label: machineCode.value },
])

const startIndex = computed(() => (page.value - 1) * pageSize.value + 1)

function openEditor(list: AlmostExpiredItem[]) {
  itemsToEdit.value = list
  saveError.value = null
  showEditModal.value = true
}

// Open modal for a single item (Figma 1097:30646)
function onSingleEdit(item: AlmostExpiredItem) {
  openEditor([item])
}

// Open modal for the checked items, or every item on the page when none is checked (Figma 1097:30408 -> 1097:31104)
function onBatchEdit() {
  const checked = items.value.filter((i) => selectedIds.value.includes(i.id))
  openEditor(checked.length ? checked : [...items.value])
}

async function handleSaveRules(updates: { productId: number; rules: number[] }[]) {
  isSubmitting.value = true
  saveError.value = null
  let saved = 0
  try {
    // One request per product, as v1 (POST /discount-to-expiration takes a single product).
    for (const update of updates) {
      await saveAlmostExpiredRules(machineCode.value, update.productId, update.rules)
      saved++
    }
    showEditModal.value = false
    if (selecting.value) stopSelecting()
    toastType.value = 'success'
    toastMessage.value = 'Diskon berhasil diubah!'
  } catch (err) {
    const reason = err instanceof ApiError ? err.message : 'Gagal menyimpan diskon.'
    saveError.value = saved ? `${saved} dari ${updates.length} produk tersimpan. ${reason}` : reason
  } finally {
    isSubmitting.value = false
    if (saved) void loadData()
  }
}

async function handleToggleStatus(item: AlmostExpiredItem, active: boolean) {
  statusBusyIds.value = [...statusBusyIds.value, item.id]
  try {
    await toggleAlmostExpiredStatus(item.id, machineCode.value, active)
    items.value = items.value.map((row) => (row.id === item.id ? { ...row, status: active } : row))
    toastType.value = 'success'
    toastMessage.value = 'Status berhasil diubah!'
  } catch (err) {
    toastType.value = 'error'
    toastMessage.value = err instanceof ApiError ? err.message : 'Terjadi kesalahan saat mengubah status!'
  } finally {
    statusBusyIds.value = statusBusyIds.value.filter((id) => id !== item.id)
  }
}

onMounted(() => {
  void loadData()
})
</script>

<template>
  <DashboardLayout :title="`Almost Expired Item - ${machineCode}`">
    <template #header>
      <PageHeader
        v-model:search="searchQuery"
        title="Almost Expired Item"
        :mobile-title="machineCode"
        :search-placeholder="isMobile ? '' : 'Cari mesin...'"
        @submit="reloadFromFirstPage"
      >
        <template v-if="!readOnly && (items.length || selecting)" #actions>
          <button
            type="button"
            data-tour="page-action"
            class="min-h-11 shrink-0 rounded-lg px-2 text-sm font-bold text-action-hover focus-visible:outline-2 focus-visible:outline-action-hover"
            @click="selecting ? stopSelecting() : (selecting = true)"
          >
            {{ selecting ? 'Batal' : 'Pilih' }}
          </button>
        </template>
        <template #mobile>
          <HeaderSearchField v-model="searchQuery" data-tour="page-search" placeholder="Cari produk apa" />
        </template>
        <!-- Secondary Search bar matching Figma 1097:30378 -->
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

    <template v-if="isMobile">
      <AlmostExpiredItemCards
        data-tour="page-content"
        v-model:page="page"
        v-model:page-size="pageSize"
        v-model:selected-ids="selectedIds"
        :items="items"
        :total="pagination.totalItem"
        :total-pages="pagination.totalPage"
        :loading="loading"
        :error="error"
        :empty-text="emptyText"
        :status-busy-ids="statusBusyIds"
        :selecting="selecting"
        @retry="loadData"
        @edit="onSingleEdit"
        @toggle-status="handleToggleStatus"
      />
      <SelectionBar
        v-if="selecting && !readOnly"
        :count="pickedItems.length"
        noun="produk"
        action-label="Atur Diskon"
        :disabled="loading"
        @action="openEditor(pickedItems)"
      />
    </template>
    <div v-else class="flex flex-col gap-4 font-inter">
      <!-- Breadcrumb navigation to return to list (Requested by user) -->
      <div class="flex items-center justify-between">
        <AppBreadcrumb :items="breadcrumbItems" />
      </div>

      <!-- Main card container -->
      <div class="rounded-2xl border border-line bg-surface p-4 md:p-8 shadow-card">
        <!-- Table Top Controls: Entries select + "Ubah Harga" button (Figma 1097:30408) -->
        <div class="mb-6 flex flex-wrap items-center justify-between gap-4">
          <EntriesSelect v-model="pageSize" />

          <!-- Batch edit button (Figma Component 7: 1097:30408; discount rules as v1, not a price) -->
          <button
            v-if="!readOnly"
            data-tour="page-action"
            type="button"
            class="inline-flex items-center gap-2 rounded-xl bg-action px-4 py-2.5 text-sm font-bold text-white shadow-primary hover:bg-action-hover active:bg-action-pressed focus-visible:outline-2 focus-visible:outline-action-hover transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
            :disabled="loading || !!error || items.length === 0"
            @click="onBatchEdit"
          >
            <AppIcon name="line-pencil" class="size-4" />
            <span>Atur Diskon</span>
          </button>
        </div>

        <!-- Detail Table -->
        <AlmostExpiredItemTable
          data-tour="page-content"
          v-model:selected-ids="selectedIds"
          :items="items"
          :loading="loading"
          :error="error"
          :filtered="!!searchQuery.trim()"
          :start-index="startIndex"
          :status-busy-ids="statusBusyIds"
          @edit="onSingleEdit"
          @toggle-status="handleToggleStatus"
          @retry="loadData"
        />

        <!-- Table Footer: Showing X to Y of Z entries + Pagination -->
        <EntriesFooter
          v-model:page="page"
          :page-size="pageSize"
          :count="items.length"
          :total="pagination.totalItem"
          :total-pages="pagination.totalPage"
          :hidden="loading || !!error || items.length === 0"
        />
      </div>
    </div>

    <!-- Edit Price Modal (Single & Batch) -->
    <EditAlmostExpiredModal
      :open="showEditModal"
      :items="itemsToEdit"
      :busy="isSubmitting"
      :error="saveError"
      @close="showEditModal = false"
      @save="handleSaveRules"
    />

    <!-- Feedback Toast -->
    <AppToast
      v-model="toastMessage"
      :variant="toastType"
    />
  </DashboardLayout>
</template>
