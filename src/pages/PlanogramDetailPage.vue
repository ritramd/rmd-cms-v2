<script setup lang="ts">
// Figma: 6.1..6.4 Planogram (1097:24597, 1097:25348, 1097:25873, 1097:24930) + legacy pages/kelola-vending/[machine].vue.
// Mobile: 1097:58953–1097:58755, 1097:65758–1097:66183.
import { computed, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import downloadIcon from '@/assets/sales/download.svg'
import HeaderSearchField from '@/components/layout/HeaderSearchField.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import LogDownloadButton from '@/components/log/LogDownloadButton.vue'
import PlanogramDeleteModal from '@/components/planogram/PlanogramDeleteModal.vue'
import PlanogramDetailModal from '@/components/planogram/PlanogramDetailModal.vue'
import PlanogramFormModal from '@/components/planogram/PlanogramFormModal.vue'
import PlanogramInfoBanner from '@/components/planogram/PlanogramInfoBanner.vue'
import PlanogramMachineChips from '@/components/planogram/PlanogramMachineChips.vue'
import PlanogramRack from '@/components/planogram/PlanogramRack.vue'
import PlanogramTable from '@/components/planogram/PlanogramTable.vue'
import ApplyTemplateModal from '@/components/planogram-template/ApplyTemplateModal.vue'
import SaveTemplateModal from '@/components/planogram-template/SaveTemplateModal.vue'
import ActionSheet from '@/components/ui/ActionSheet.vue'
import AppBreadcrumb from '@/components/ui/AppBreadcrumb.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppToast from '@/components/ui/AppToast.vue'
import FilterTabs from '@/components/ui/FilterTabs.vue'
import FloatingAddButton from '@/components/ui/FloatingAddButton.vue'
import IconButton from '@/components/ui/IconButton.vue'
import TintedIcon from '@/components/ui/TintedIcon.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { useReadOnly } from '@/composables/useReadOnly'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ApiError } from '@/services/api'
import { getSession } from '@/services/auth'
import {
  addPlanogramItem,
  deletePlanogramItem,
  downloadPlanogram,
  fetchPlanogram,
  fetchPlanogramMachineMeta,
  fetchPlanogramProducts,
  updatePlanogramItem,
} from '@/services/planogram'
import type {
  PlanogramItem,
  PlanogramMachineMeta,
  PlanogramPayload,
  PlanogramProductOption,
} from '@/types/planogram'
import type { TemplateApplyResult } from '@/types/planogramTemplate'
import type { FilterTab, SheetAction } from '@/types/ui'
import { planogramStockLevel } from '@/utils/planogram'

const props = defineProps<{
  machine: string
}>()

const route = useRoute()
const router = useRouter()
const { isMobile } = useBreakpoint()

const queryText = (key: string) => (typeof route.query[key] === 'string' ? (route.query[key] as string) : '')
const search = ref(queryText('search'))
const machineSearch = ref('')
const page = ref(Number(queryText('page')) || 1)
const pageSize = ref(Number(queryText('itemPerPage')) || 10)

const items = shallowRef<PlanogramItem[]>([])
const machineMeta = ref<PlanogramMachineMeta | null>(null)
const products = shallowRef<PlanogramProductOption[]>([])
const loadingProducts = ref(false)
const loading = ref(true)
const error = ref<string | null>(null)

const toast = ref<string | null>(null)
const toastVariant = ref<'success' | 'error'>('success')

// Modals
const formOpen = ref(false)
const editingItem = ref<PlanogramItem | null>(null)
const formBusy = ref(false)
const formError = ref<string | null>(null)

const detailOpen = ref(false)
const detailItem = ref<PlanogramItem | null>(null)

const deleteOpen = ref(false)
const deletingItem = ref<PlanogramItem | null>(null)
const deleteBusy = ref(false)
const deleteError = ref<string | null>(null)

const templateModal = ref<'apply' | 'save' | null>(null)
const templateMenuOpen = ref(false)

// Mirrors legacy components/kelola-vending/planogram.vue VMSFUJ guard (only user id 3 can mutate VMSFUJ).
const readOnly = useReadOnly()
const canManagePlanogram = computed(() => {
  if (readOnly.value) return false
  if (props.machine.includes('VMSFUJ')) {
    return getSession()?.id === 3
  }
  return true
})

const view = ref('rack')
const viewTabs: FilterTab[] = [
  { id: 'rack', label: 'Rak' },
  { id: 'table', label: 'Daftar' },
]

const foundItems = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return items.value
  return items.value.filter(
    (item) =>
      item.product.toLowerCase().includes(q) ||
      item.sku.toLowerCase().includes(q) ||
      String(item.slot).includes(q),
  )
})

// Stock tabs, phones only: the table on wider screens always lists everything.
const stockTab = ref('all')
watch(isMobile, () => (stockTab.value = 'all'))

const countLevel = (level: string) => foundItems.value.filter((item) => planogramStockLevel(item) === level).length
const stockTabs = computed<FilterTab[]>(() => {
  const known = !error.value && (!loading.value || items.value.length > 0)
  return [
    { id: 'all', label: 'Semua', count: known ? foundItems.value.length : undefined },
    { id: 'low', label: 'Stok Rendah', tone: 'danger', count: known ? countLevel('low') : undefined },
    { id: 'empty', label: 'Habis', tone: 'danger', count: known ? countLevel('empty') : undefined },
  ]
})

const filteredItems = computed(() =>
  stockTab.value === 'all'
    ? foundItems.value
    : foundItems.value.filter((item) => planogramStockLevel(item) === stockTab.value),
)

const totalPages = computed(() => Math.max(1, Math.ceil(filteredItems.value.length / pageSize.value)))

const paginatedItems = computed(() => {
  const safePage = Math.min(page.value, totalPages.value)
  const start = (safePage - 1) * pageSize.value
  return filteredItems.value.slice(start, start + pageSize.value)
})

const emptyText = computed(() => {
  if (search.value.trim()) return 'Tidak ada produk planogram yang cocok dengan pencarian.'
  if (stockTab.value === 'low') return 'Tidak ada produk dengan stok rendah.'
  if (stockTab.value === 'empty') return 'Tidak ada produk yang habis.'
  return 'Belum ada produk di planogram mesin ini.'
})

const breadcrumbItems = computed(() => [
  { label: 'Daftar vending', to: '/kelola-vending' },
  { label: props.machine },
])

const machineLabel = computed(() => machineMeta.value?.name || props.machine)

function syncQuery() {
  const query: Record<string, string> = {}
  if (search.value.trim()) query.search = search.value.trim()
  if (page.value > 1) query.page = String(page.value)
  if (pageSize.value !== 10) query.itemPerPage = String(pageSize.value)
  void router.replace({ query })
}

let requestId = 0
async function load() {
  const id = ++requestId
  loading.value = true
  error.value = null
  try {
    const [planogramList, meta] = await Promise.all([
      fetchPlanogram(props.machine),
      fetchPlanogramMachineMeta(props.machine).catch((err: unknown): PlanogramMachineMeta => {
        if (err instanceof ApiError && (err.status === 401 || err.status === 498)) throw err
        return {
          code: props.machine,
          name: props.machine,
          parent_id: null,
          type_machine: null,
          temperature: null,
          last_temperature_check: null,
          last_online: null,
        }
      }),
    ])
    if (id !== requestId) return
    items.value = planogramList
    machineMeta.value = meta
    void loadProducts(meta.parent_id)
  } catch (err) {
    if (id !== requestId) return
    error.value = err instanceof ApiError ? err.message : 'Gagal memuat data planogram.'
  } finally {
    if (id === requestId) loading.value = false
  }
}

let productReqId = 0
async function loadProducts(candidateParentId?: number | null) {
  const id = ++productReqId
  loadingProducts.value = true
  try {
    const list = await fetchPlanogramProducts(candidateParentId)
    if (id === productReqId) products.value = list
  } catch (err) {
    if (id !== productReqId) return
    products.value = []
    // Loaded in the background first; opening the form retries, and only then the failure is shown.
    if (formOpen.value) formError.value = err instanceof ApiError ? err.message : 'Gagal memuat daftar produk.'
  } finally {
    if (id === productReqId) loadingProducts.value = false
  }
}

watch(
  () => props.machine,
  (_, previous) => {
    // The first run is the page opening: keep the ?page= of the link.
    if (previous) page.value = 1
    items.value = []
    machineMeta.value = null
    templateModal.value = null
    templateMenuOpen.value = false
    void load()
  },
  { immediate: true },
)

watch([search, pageSize, stockTab], () => {
  page.value = 1
  syncQuery()
})

watch(page, syncQuery)

watch([totalPages, loading], ([maxPage, busy]) => {
  // While it loads there are no rows to count pages from.
  if (!busy && !error.value && page.value > maxPage) page.value = maxPage
})

function searchMachines(query: string) {
  void router.push({
    path: '/kelola-vending',
    query: query.trim() ? { search: query.trim() } : {},
  })
}

const downloading = ref(false)
async function download() {
  downloading.value = true
  try {
    await downloadPlanogram(props.machine)
  } catch (err) {
    toastVariant.value = 'error'
    toast.value = err instanceof ApiError ? err.message : 'Gagal mengunduh planogram.'
  } finally {
    downloading.value = false
  }
}

function showSuccess(message: string) {
  toastVariant.value = 'success'
  toast.value = message
}

function openAdd() {
  editingItem.value = null
  formError.value = null
  formOpen.value = true
  if (!products.value.length && !loadingProducts.value) {
    void loadProducts(machineMeta.value?.parent_id)
  }
}

function openEdit(item: PlanogramItem) {
  editingItem.value = item
  formError.value = null
  formOpen.value = true
  if (!products.value.length && !loadingProducts.value) {
    void loadProducts(machineMeta.value?.parent_id)
  }
}

function openDetail(item: PlanogramItem) {
  detailItem.value = item
  detailOpen.value = true
}

function openDelete(item: PlanogramItem) {
  deletingItem.value = item
  deleteError.value = null
  deleteOpen.value = true
}

// Templates (Draft Planogram) work on the planogram as it is on screen, so not before it has loaded.
const templatesReady = computed(() => !loading.value && !error.value)
// Phones: behind the ⋮ in the page bar.
const templateActions = computed<SheetAction[]>(() => [
  { key: 'apply', label: 'Terapkan Template', icon: 'assignment' },
  // An empty planogram can't be a template.
  ...(items.value.length ? [{ key: 'save', label: 'Simpan sebagai Template', icon: 'line-copy' } as const] : []),
])

function handleTemplateApplied({ diff, planogram }: TemplateApplyResult) {
  items.value = planogram
  templateModal.value = null
  const removed = diff.slots.filter((slot) => slot.status === 'removed' && !slot.hidden).length
  showSuccess(
    `Template diterapkan: ${diff.summary.changed} slot berubah, ${diff.summary.added} ditambah, ${removed} dihapus.`,
  )
}

async function handleSaveForm(payload: PlanogramPayload) {
  formBusy.value = true
  formError.value = null
  try {
    if (editingItem.value) {
      const updated = await updatePlanogramItem(props.machine, editingItem.value.id, payload)
      items.value = updated
      formOpen.value = false
      showSuccess('Planogram berhasil diubah!')
    } else {
      const updated = await addPlanogramItem(props.machine, payload)
      items.value = updated
      formOpen.value = false
      showSuccess('Produk berhasil ditambahkan ke planogram!')
    }
  } catch (err) {
    formError.value = err instanceof ApiError ? err.message : 'Terjadi kesalahan saat menyimpan data.'
  } finally {
    formBusy.value = false
  }
}

async function handleConfirmDelete(item: PlanogramItem) {
  deleteBusy.value = true
  deleteError.value = null
  try {
    await deletePlanogramItem(item.id)
    deleteOpen.value = false
    deletingItem.value = null
    showSuccess('Item planogram berhasil dihapus.')
    await load()
  } catch (err) {
    deleteError.value = err instanceof ApiError ? err.message : 'Gagal menghapus item planogram.'
  } finally {
    deleteBusy.value = false
  }
}
</script>

<template>
  <DashboardLayout :title="`Planogram ${machine}`">
    <template #header>
      <PageHeader
        v-model:search="machineSearch"
        :title="`Planogram ${machine}`"
        :mobile-title="machine"
        :search-placeholder="isMobile ? '' : 'Cari mesin...'"
        @submit="searchMachines"
      >
        <template #actions>
          <button
            type="button"
            aria-label="Download"
            data-tour="page-download"
            class="flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-action-hover disabled:cursor-wait disabled:opacity-50"
            :disabled="downloading"
            @click="download"
          >
            <TintedIcon :src="downloadIcon" color="bg-action" class="size-[18px]" />
          </button>
          <IconButton
            v-if="canManagePlanogram"
            label="Aksi planogram"
            aria-haspopup="dialog"
            data-tour="planogram-template"
            class="size-11 shrink-0"
            :disabled="!templatesReady"
            @click="templateMenuOpen = true"
          />
        </template>
        <template #strip>
          <PlanogramMachineChips data-tour="page-info" :meta="machineMeta" />
        </template>
        <template #mobile>
          <HeaderSearchField v-model="search" data-tour="page-search" placeholder="Cari produk apa" />
          <FilterTabs v-model="stockTab" label="Filter stok" :items="stockTabs" />
        </template>

        <PlanogramInfoBanner data-tour="page-info" :meta="machineMeta" :loading="loading && !machineMeta" />

        <div class="flex flex-wrap items-center justify-between gap-4">
          <label class="relative block w-[480px] max-w-full">
            <span class="sr-only">Cari produk apa</span>
            <AppIcon
              name="search-sm"
              class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink"
            />
            <input
              v-model="search"
              type="search"
              placeholder="Cari produk apa"
              class="w-full rounded-lg border border-control-border bg-surface py-2.5 pr-3.5 pl-9 text-sm text-ink-black outline-none placeholder:text-control-border transition focus:border-action-hover focus:ring-2 focus:ring-action-hover/20"
            />
          </label>

          <div class="flex items-center gap-3">
            <LogDownloadButton :busy="downloading" @click="download" />

            <button
            data-tour="page-action"
            v-if="canManagePlanogram"
            type="button"
            class="inline-flex items-center gap-2 rounded-xl bg-action px-5 py-3 text-sm font-bold text-white shadow-primary transition hover:bg-action-hover active:bg-action-pressed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover"
            @click="openAdd"
          >
            <svg class="size-4 shrink-0" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path
                d="M13.5 8.25H9.75V4.5a.75.75 0 0 0-1.5 0v3.75H4.5a.75.75 0 0 0 0 1.5h3.75V13.5a.75.75 0 0 0 1.5 0V9.75H13.5a.75.75 0 0 0 0-1.5Z"
                fill="currentColor"
              />
            </svg>
            <span>Tambah Produk</span>
            </button>
          </div>
        </div>
      </PageHeader>
    </template>

    <div class="flex flex-col gap-4">
      <div v-if="!isMobile" class="flex flex-wrap items-center justify-between gap-3">
        <AppBreadcrumb :items="breadcrumbItems" />
        <div v-if="canManagePlanogram" data-tour="planogram-template" class="flex gap-3">
          <AppButton :disabled="!templatesReady || !items.length" @click="templateModal = 'save'">
            Simpan sebagai Template
          </AppButton>
          <AppButton :disabled="!templatesReady" @click="templateModal = 'apply'">Terapkan Template</AppButton>
        </div>
      </div>

      <FilterTabs v-model="view" label="Tampilan planogram" :items="viewTabs" />

      <PlanogramRack
        v-if="view === 'rack'"
        data-tour="page-content"
        :items="filteredItems"
        :filtered="filteredItems.length !== items.length"
        :loading="loading"
        :error="error"
        :empty-text="emptyText"
        :editable="canManagePlanogram"
        :machine-type="machineMeta?.type_machine ?? null"
        @retry="load"
        @detail="openDetail"
        @edit="openEdit"
        @delete="openDelete"
      />
      <PlanogramTable
        v-else
        data-tour="page-content"
        v-model:page="page"
        v-model:page-size="pageSize"
        :items="paginatedItems"
        :total="filteredItems.length"
        :total-pages="totalPages"
        :loading="loading"
        :error="error"
        :empty-text="emptyText"
        :editable="canManagePlanogram"
        @retry="load"
        @detail="openDetail"
        @edit="openEdit"
        @delete="openDelete"
      />
    </div>

    <FloatingAddButton v-if="isMobile && canManagePlanogram" data-tour="page-action" label="Tambah" @click="openAdd" />

    <PlanogramFormModal
      :open="formOpen"
      :item="editingItem"
      :products="products"
      :loading-products="loadingProducts"
      :busy="formBusy"
      :error="formError"
      @close="formOpen = false"
      @save="handleSaveForm"
    />

    <PlanogramDetailModal
      :open="detailOpen"
      :item="detailItem"
      :machine-label="machineLabel"
      @close="detailOpen = false"
    />

    <PlanogramDeleteModal
      :open="deleteOpen"
      :item="deletingItem"
      :busy="deleteBusy"
      :error="deleteError"
      @close="deleteOpen = false"
      @confirm="handleConfirmDelete"
    />

    <ActionSheet
      :open="templateMenuOpen"
      :title="`Planogram ${machine}`"
      :actions="templateActions"
      @close="templateMenuOpen = false"
      @select="templateModal = $event === 'save' ? 'save' : 'apply'"
    />
    <SaveTemplateModal
      v-if="templateModal === 'save'"
      :machine="machine"
      :client-id="machineMeta?.parent_id ?? null"
      :slot-count="items.length"
      @close="templateModal = null"
    />
    <ApplyTemplateModal
      v-if="templateModal === 'apply'"
      :machine="machine"
      :client-id="machineMeta?.parent_id ?? null"
      :machine-type="machineMeta?.type_machine ?? null"
      :items="items"
      :products="products"
      @close="templateModal = null"
      @applied="handleTemplateApplied"
    />

    <AppToast v-model="toast" :variant="toastVariant" />
  </DashboardLayout>
</template>
