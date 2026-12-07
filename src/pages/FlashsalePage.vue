<script setup lang="ts">
// Figma: Flashsale (1097:22366 list, 1097:35691 empty, 1097:39795 schedule modal, 1097:37897 item modal).
// v1: pages/flashsale/kelola-[machine].vue (list, status switch, delete) and tambah-[machine].vue (choose
// products, then one schedule for all of them). Each row is one product of this machine on flashsale.
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AddFlashsaleItemModal from '@/components/flashsale/AddFlashsaleItemModal.vue'
import AddFlashsaleModal from '@/components/flashsale/AddFlashsaleModal.vue'
import FlashsaleEmptyState from '@/components/flashsale/FlashsaleEmptyState.vue'
import FlashsaleItemsTable from '@/components/flashsale/FlashsaleItemsTable.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import AppBreadcrumb from '@/components/ui/AppBreadcrumb.vue'
import AppToast from '@/components/ui/AppToast.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import { usePagedList } from '@/composables/usePagedList'
import { useTourActions } from '@/composables/useTour'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ApiError } from '@/services/api'
import { createFlashsale, deleteFlashsales, fetchFlashsales, updateFlashsaleStatus } from '@/services/flashsale'
import type { FlashsaleItem, FlashsaleSchedule } from '@/types/flashsale'

const route = useRoute()

const machineCode = computed(() => (typeof route.params.machine === 'string' ? route.params.machine : ''))
const search = ref(typeof route.query.search === 'string' ? route.query.search : '')

const {
  rows: items,
  pagination,
  page,
  pageSize,
  loading,
  error,
  load,
  reloadFromFirstPage,
} = usePagedList<FlashsaleItem>({
  fetch: (p, itemPerPage) =>
    fetchFlashsales(machineCode.value, { page: p, itemPerPage, search: search.value.trim() || undefined }),
  fallbackError: 'Gagal memuat flashsale mesin ini.',
  query: () => ({ search: search.value.trim() || undefined }),
  typed: [search],
})
void load()

/** The machine has no flashsale at all (not just none matching the search). */
const isEmpty = computed(() => !loading.value && !error.value && !items.value.length && !search.value.trim())

const selectedIds = ref<number[]>([])
const statusBusyIds = ref<number[]>([])

// Another machine on the same page (/flashsale/A → /flashsale/B).
watch(machineCode, () => {
  selectedIds.value = []
  reloadFromFirstPage()
})
const toast = ref<string | null>(null)
const toastVariant = ref<'success' | 'error'>('success')

function notify(message: string, variant: 'success' | 'error' = 'success') {
  toastVariant.value = variant
  toast.value = message
}

const errorText = (err: unknown, fallback: string) => (err instanceof ApiError ? err.message : fallback)

// ── Add: schedule (step 1) → products (step 2) → POST ──
const scheduleModalOpen = ref(false)
const productModalOpen = ref(false)
const schedule = ref<FlashsaleSchedule | null>(null)
const saving = ref(false)
const saveError = ref<string | null>(null)

function openAdd() {
  schedule.value = null
  saveError.value = null
  productModalOpen.value = false
  scheduleModalOpen.value = true
}

function onScheduleNext(next: FlashsaleSchedule) {
  schedule.value = next
  saveError.value = null
  scheduleModalOpen.value = false
  productModalOpen.value = true
}

function backToSchedule() {
  productModalOpen.value = false
  scheduleModalOpen.value = true
}

async function onSubmitProducts(productIds: number[]) {
  if (!schedule.value) return
  saving.value = true
  saveError.value = null
  try {
    await createFlashsale(machineCode.value, schedule.value, productIds)
    productModalOpen.value = false
    notify(`${productIds.length} produk berhasil dijadwalkan flashsale.`)
    reloadFromFirstPage()
  } catch (err) {
    saveError.value = errorText(err, 'Terjadi kesalahan saat menyimpan flashsale.')
  } finally {
    saving.value = false
  }
}

// v1 linked to /flashsale/tambah-:machine, which now lands here with ?action=add.
if (route.query.action === 'add') openAdd()

// ── Status ──
async function onToggleStatus(item: FlashsaleItem, active: boolean) {
  statusBusyIds.value = [...statusBusyIds.value, item.id]
  try {
    await updateFlashsaleStatus(item.id, active)
    items.value = items.value.map((row) =>
      row.id === item.id ? { ...row, status: active ? 'scheduled' : 'suspended' } : row,
    )
    notify('Status berhasil diubah!')
  } catch (err) {
    notify(errorText(err, 'Terjadi kesalahan saat mengubah status!'), 'error')
  } finally {
    statusBusyIds.value = statusBusyIds.value.filter((id) => id !== item.id)
  }
}

// ── Delete (one row or the checked ones) ──
const pendingDelete = ref<number[]>([])
const deleting = ref(false)
const deleteError = ref<string | null>(null)
const deleteMessage = computed(() =>
  pendingDelete.value.length > 1
    ? `Apakah Anda yakin untuk menghapus ${pendingDelete.value.length} produk flashsale terpilih?`
    : 'Apakah Anda yakin untuk menghapus produk flashsale ini?',
)

function askDelete(ids: number[]) {
  deleteError.value = null
  pendingDelete.value = ids
}

async function confirmDelete() {
  deleting.value = true
  deleteError.value = null
  try {
    await deleteFlashsales(pendingDelete.value)
    const removed = new Set(pendingDelete.value)
    selectedIds.value = selectedIds.value.filter((id) => !removed.has(id))
    pendingDelete.value = []
    notify('Produk flashsale berhasil dihapus!')
    void load()
  } catch (err) {
    deleteError.value = errorText(err, 'Terjadi kesalahan saat menghapus flashsale.')
  } finally {
    deleting.value = false
  }
}

// Product tour (config/tours.ts, Figma "Flashsale Onboarding" 9.5–9.8): each step shows the real screen
// without saving anything.
useTourActions({
  'flashsale:list': () => {
    scheduleModalOpen.value = false
    productModalOpen.value = false
  },
  'flashsale:add-modal': () => {
    productModalOpen.value = false
    openAdd()
  },
  'flashsale:item-modal': () => {
    scheduleModalOpen.value = false
    productModalOpen.value = true
  },
  // The list step needs rows to point at.
  'flashsale:items': () => {
    scheduleModalOpen.value = false
    productModalOpen.value = false
    if (isEmpty.value) return false
  },
  'flashsale:end': () => {
    if (!schedule.value) productModalOpen.value = false
  },
})
</script>

<template>
  <DashboardLayout :title="`Flashsale ${machineCode}`">
    <template #header>
      <PageHeader
        v-model:search="search"
        :title="`Flashsale ${machineCode}`"
        search-placeholder="Cari produk flashsale…"
      />
    </template>

    <div class="flex flex-col gap-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <AppBreadcrumb :items="[{ label: 'Flashsale', to: '/flashsale' }, { label: machineCode }]" />

        <!-- Tambah Flashsale (1097:35796) -->
        <button
          type="button"
          data-tour="flashsale-add"
          class="inline-flex items-center gap-2 rounded-xl bg-[#6495ed] px-4 py-2.5 text-sm font-bold text-white shadow-primary transition-all hover:bg-primary-hover active:scale-95 cursor-pointer"
          @click="openAdd"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Tambah Flashsale
        </button>
      </div>

      <!-- No flashsale yet (1097:35691) -->
      <div v-if="isEmpty" class="rounded-2xl border border-line-faint bg-surface p-8 shadow-card">
        <FlashsaleEmptyState />
      </div>

      <div v-else data-tour="flashsale-items">
        <FlashsaleItemsTable
          v-model:page="page"
          v-model:page-size="pageSize"
          v-model:selected-ids="selectedIds"
          :items="items"
          :total="pagination.totalItem"
          :total-pages="pagination.totalPage"
          :loading="loading"
          :error="error"
          :filtered="!!search.trim()"
          :status-busy-ids="statusBusyIds"
          @retry="load"
          @toggle-status="onToggleStatus"
          @delete="askDelete"
        />
      </div>
    </div>

    <!-- Step 1: schedule & discount (1097:39795); its tour step replaces the tooltip 1097:40400 -->
    <AddFlashsaleModal
      :open="scheduleModalOpen"
      data-tour="flashsale-info-modal"
      @close="scheduleModalOpen = false"
      @next="onScheduleNext"
    />

    <!-- Step 2: products (1097:37897); its tour step replaces the tooltip 1097:41485 -->
    <AddFlashsaleItemModal
      :open="productModalOpen"
      :vmcode="machineCode"
      :schedule="schedule"
      :busy="saving"
      :error="saveError"
      data-tour="flashsale-item-modal"
      @close="productModalOpen = false"
      @back="backToSchedule"
      @submit="onSubmitProducts"
    />

    <ConfirmDialog
      :open="pendingDelete.length > 0"
      title="Hapus Flash Sale?"
      :message="deleteMessage"
      confirm-label="Hapus"
      :busy="deleting"
      :error="deleteError"
      @close="pendingDelete = []"
      @confirm="confirmDelete"
    />

    <AppToast v-model="toast" :variant="toastVariant" />
  </DashboardLayout>
</template>
