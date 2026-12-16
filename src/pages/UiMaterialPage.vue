<script setup lang="ts">
// Figma: 5.7-D-UI Material (1097:16416), 5.14-D-Apply Filter (1097:18682), 5.15-D-Tambah Konten (1097:19197),
// 5.16-D-Tambah Konten With Jadwal (1097:19663), 5.11-D-UI Editor (1097:17962)
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import HeaderSearchField from '@/components/layout/HeaderSearchField.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import AddContentModal from '@/components/ui-material/AddContentModal.vue'
import ApplyContentModal from '@/components/ui-material/ApplyContentModal.vue'
import MediaPreviewModal from '@/components/ui-material/MediaPreviewModal.vue'
import UiEditorModal from '@/components/ui-material/UiEditorModal.vue'
import UiMaterialCards from '@/components/ui-material/UiMaterialCards.vue'
import UiMaterialFilterBar from '@/components/ui-material/UiMaterialFilterBar.vue'
import UiMaterialFilterSheet from '@/components/ui-material/UiMaterialFilterSheet.vue'
import UiMaterialTable from '@/components/ui-material/UiMaterialTable.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppModal from '@/components/ui/AppModal.vue'
import AppToast from '@/components/ui/AppToast.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import EntriesFooter from '@/components/ui/EntriesFooter.vue'
import EntriesSelect from '@/components/ui/EntriesSelect.vue'
import FloatingAddButton from '@/components/ui/FloatingAddButton.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { useReadOnly } from '@/composables/useReadOnly'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import {
  deleteAdvertisement,
  fetchAdvertisements,
} from '@/services/advertisements'
import { ApiError } from '@/services/api'
import { fetchKelolaVendingMachines } from '@/services/kelolaVending'
import type { Advertisement, AdvertisementClient } from '@/types/advertisement'
import type { KelolaVendingMachine } from '@/types/kelolaVending'
import { filterAds } from '@/utils/advertisement'

const route = useRoute()
const router = useRouter()
const { isMobile } = useBreakpoint()

// Filter & pagination states
const startDate = ref((route.query.startDate as string) || '')
const endDate = ref((route.query.endDate as string) || '')
const page = ref(1)
const pageSize = ref(10)

// Phones only: search and filter over the loaded ads. A wide screen has no controls for them, so it shows everything.
const search = ref('')
const advertiser = ref('')
const spot = ref('')
const filterSheetOpen = ref(false)
const isFiltered = computed(() => !!(search.value.trim() || advertiser.value || spot.value))

function clearFilter() {
  search.value = ''
  advertiser.value = ''
  spot.value = ''
}

// Data states
const items = shallowRef<Advertisement[]>([])
const clients = shallowRef<AdvertisementClient[]>([])
const machines = shallowRef<KelolaVendingMachine[]>([])
const selectedIds = ref<number[]>([])
const loading = ref(true)
const error = ref<string | null>(null)
// The date range the shown rows were loaded with (the inputs may have changed since).
const loadedWithRange = ref(false)

// Modals
const readOnly = useReadOnly()
const showAddModal = ref(false)
const showApplyModal = ref(false)
const activeAdForApply = ref<Advertisement | null>(null)
const showPreviewModal = ref(false)
const activeAdForPreview = ref<Advertisement | null>(null)
const showEditorModal = ref(false)
const showDeleteConfirm = ref(false)
const activeAdForDelete = ref<Advertisement | null>(null)
const deleteBusy = ref(false)
const deleteError = ref<string | null>(null)

// Toast state
const toast = ref<string | null>(null)
const toastVariant = ref<'success' | 'error'>('success')

let requestId = 0
async function loadData() {
  const id = ++requestId
  const withRange = !!(startDate.value || endDate.value)
  loading.value = true
  error.value = null
  try {
    // The machine list feeds Terapkan Konten and the UI Editor, so the page needs both.
    const [adsResult, machinesResult] = await Promise.all([
      fetchAdvertisements({
        startDate: startDate.value || undefined,
        endDate: endDate.value || undefined,
      }),
      fetchKelolaVendingMachines(),
    ])
    if (id !== requestId) return

    items.value = adsResult.data
    clients.value = adsResult.clients
    machines.value = machinesResult
    loadedWithRange.value = withRange
    const ids = new Set(adsResult.data.map((ad) => ad.id))
    selectedIds.value = selectedIds.value.filter((adId) => ids.has(adId))
    if (page.value > totalPages.value) page.value = totalPages.value
  } catch (err) {
    if (id !== requestId) return
    error.value = err instanceof ApiError ? err.message : 'Gagal memuat data UI Material.'
  } finally {
    if (id === requestId) loading.value = false
  }
}

function syncUrl() {
  const query: Record<string, string> = {}
  if (startDate.value) query.startDate = startDate.value
  if (endDate.value) query.endDate = endDate.value
  void router.replace({ query })
}

function handleApplyFilter() {
  page.value = 1
  syncUrl()
  void loadData()
}

function handleResetFilter() {
  startDate.value = ''
  endDate.value = ''
  page.value = 1
  syncUrl()
  void loadData()
}

const shownItems = computed(() =>
  isMobile.value
    ? filterAds(items.value, { search: search.value, advertiser: advertiser.value, spot: spot.value })
    : items.value,
)
const advertisers = computed(() => [...new Set(items.value.map((ad) => ad.advertiser).filter(Boolean))].sort())
const spots = computed(() => [...new Set(items.value.map((ad) => ad.spot).filter(Boolean))].sort())

// Client-side paginated items
const paginatedItems = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return shownItems.value.slice(start, start + pageSize.value)
})

const totalPages = computed(() => {
  return Math.ceil(shownItems.value.length / pageSize.value) || 1
})

watch([pageSize, search, advertiser, spot], () => (page.value = 1))
watch(totalPages, (last) => {
  if (page.value > last) page.value = last
})

// Selection handlers
function toggleSelectAll() {
  if (selectedIds.value.length === items.value.length) {
    selectedIds.value = []
  } else {
    selectedIds.value = items.value.map((i) => i.id)
  }
}

function toggleSelect(id: number) {
  const idx = selectedIds.value.indexOf(id)
  if (idx !== -1) {
    selectedIds.value.splice(idx, 1)
  } else {
    selectedIds.value.push(id)
  }
}

// Media Preview
function handlePreviewMedia(ad: Advertisement) {
  activeAdForPreview.value = ad
  showPreviewModal.value = true
}

// Apply modal
function handleApply(ad: Advertisement) {
  activeAdForApply.value = ad
  showApplyModal.value = true
}

function handleContentApplied() {
  toastVariant.value = 'success'
  toast.value = 'Konten berhasil diterapkan ke mesin target!'
  void loadData()
}

// Delete action
function promptDelete(ad: Advertisement) {
  activeAdForDelete.value = ad
  deleteError.value = null
  showDeleteConfirm.value = true
}

async function confirmDelete() {
  if (!activeAdForDelete.value) return
  deleteBusy.value = true
  deleteError.value = null

  try {
    await deleteAdvertisement(activeAdForDelete.value.id)
    showDeleteConfirm.value = false
    toastVariant.value = 'success'
    toast.value = `Konten "${activeAdForDelete.value.description}" berhasil dihapus.`
    activeAdForDelete.value = null
    void loadData()
  } catch (err: unknown) {
    deleteError.value = err instanceof ApiError ? err.message : 'Gagal menghapus konten.'
  } finally {
    deleteBusy.value = false
  }
}

function handleSaved(newAd: Advertisement) {
  toastVariant.value = 'success'
  toast.value = `Konten baru "${newAd.description}" berhasil ditambahkan.`
  void loadData()
}

onMounted(() => {
  void loadData()
})
</script>

<template>
  <DashboardLayout title="UI Material">
    <template #header>
      <PageHeader
        title="UI Material"
        subtitle="Kelola materi iklan gambar dan video, atur jadwal tayang, dan terapkan ke layar vending machine"
      >
        <template #actions>
          <button
            type="button"
            aria-label="UI Editor"
            class="flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-action-hover"
            @click="showEditorModal = true"
          >
            <AppIcon name="devices" class="size-6" />
          </button>
          <button
            type="button"
            :aria-label="advertiser || spot ? 'Filter (aktif)' : 'Filter'"
            class="relative flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-action-hover"
            @click="filterSheetOpen = true"
          >
            <AppIcon name="tune" class="size-6" />
            <span v-if="advertiser || spot" class="absolute top-2 right-2 size-2.5 rounded-full bg-action" />
          </button>
        </template>
        <template #mobile>
          <HeaderSearchField v-model="search" data-tour="page-filters" placeholder="Cari materi atau kode mesin" />
        </template>
      </PageHeader>
    </template>

    <template v-if="isMobile">
      <UiMaterialCards
        data-tour="page-content"
        v-model:page="page"
        v-model:page-size="pageSize"
        :items="paginatedItems"
        :total="shownItems.length"
        :total-pages="totalPages"
        :loading="loading"
        :error="error"
        :filtered="isFiltered"
        @retry="loadData"
        @clear-filter="clearFilter"
        @preview-media="handlePreviewMedia"
        @apply="handleApply"
        @delete="promptDelete"
      />
      <FloatingAddButton v-if="!readOnly" label="Tambah" @click="showAddModal = true" />
      <UiMaterialFilterSheet
        :open="filterSheetOpen"
        :advertiser="advertiser"
        :spot="spot"
        :advertisers="advertisers"
        :spots="spots"
        @close="filterSheetOpen = false"
        @apply="(nextAdvertiser, nextSpot) => ((advertiser = nextAdvertiser), (spot = nextSpot))"
      />
      <!-- Figma mobile 1097:67961 -->
      <AppModal :open="showEditorModal" title="Perhatian" width="w-[420px]" @close="showEditorModal = false">
        <p class="text-sm text-ink">Untuk pengalaman mengedit yang lebih baik, mohon lakukan di PC atau laptop.</p>
        <AppButton variant="primary" class="mt-4 min-h-11 w-full justify-center" @click="showEditorModal = false">Mengerti</AppButton>
      </AppModal>
    </template>
    <div v-else class="space-y-8 font-inter">
      <!-- Filter Bar matching Figma 1097:16416 -->
      <UiMaterialFilterBar
        data-tour="page-filters"
        v-model:start-date="startDate"
        v-model:end-date="endDate"
        @apply-filter="handleApplyFilter"
        @reset-filter="handleResetFilter"
        @add-content="showAddModal = true"
        @open-editor="showEditorModal = true"
      />

      <!-- Main White Card Container matching Figma 1097:16499 -->
      <div class="rounded-[16px] border border-line bg-white p-6 sm:p-8 shadow-[0px_4px_20px_-2px_rgba(0,0,0,0.05)] space-y-6">
        <!-- Top Toolbar: Show entries & Selected items notification -->
        <div class="flex flex-wrap items-center justify-between gap-4">
          <EntriesSelect v-model="pageSize" />

          <div v-if="selectedIds.length > 0" class="flex items-center gap-3">
            <span class="text-xs font-semibold text-action-hover">
              {{ selectedIds.length }} item konten dipilih
            </span>
            <AppButton variant="secondary" size="sm" @click="selectedIds = []">
              Batal Pilih
            </AppButton>
          </div>
        </div>

        <!-- Table Section -->
        <UiMaterialTable
          data-tour="page-content"
          :items="paginatedItems"
          :selected-ids="selectedIds"
          :total-items="items.length"
          :loading="loading"
          :error="error"
          :filtered="loadedWithRange"
          :start-index="(page - 1) * pageSize + 1"
          @retry="loadData"
          @toggle-select-all="toggleSelectAll"
          @toggle-select="toggleSelect"
          @preview-media="handlePreviewMedia"
          @apply="handleApply"
          @delete="promptDelete"
        />

        <!-- Bottom Footer: Showing X to Y of Z entries + Pagination -->
        <EntriesFooter
          v-model:page="page"
          :page-size="pageSize"
          :count="paginatedItems.length"
          :total="shownItems.length"
          :total-pages="totalPages"
          :hidden="loading || !!error || items.length === 0"
        />
      </div>
    </div>

    <!-- Modals -->
    <AddContentModal
      :open="showAddModal"
      :clients="clients"
      @close="showAddModal = false"
      @saved="handleSaved"
    />

    <ApplyContentModal
      :open="showApplyModal"
      :ad="activeAdForApply"
      :machines="machines"
      @close="showApplyModal = false"
      @applied="handleContentApplied"
    />

    <MediaPreviewModal
      :open="showPreviewModal"
      :ad="activeAdForPreview"
      @close="showPreviewModal = false"
    />

    <UiEditorModal
      v-if="!isMobile"
      :open="showEditorModal"
      :advertisements="items"
      :machines="machines"
      @close="showEditorModal = false"
    />

    <ConfirmDialog
      :open="showDeleteConfirm"
      title="Hapus Konten"
      :message="`Apakah Anda yakin ingin menghapus materi iklan &quot;${activeAdForDelete?.description ?? ''}&quot;? Tindakan ini tidak dapat dibatalkan.`"
      confirm-label="Ya, Hapus"
      :busy="deleteBusy"
      :error="deleteError"
      @close="showDeleteConfirm = false"
      @confirm="confirmDelete"
    />

    <AppToast v-model="toast" :variant="toastVariant" />
  </DashboardLayout>
</template>
