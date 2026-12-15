<script setup lang="ts">
// Figma: Manage VM flashsale (1097:32933 list, 1097:35691 empty, 1097:38746 selected, 1097:39190 add,
// 1097:36127 edit, 1097:36852 / 1097:37474 items; mobile 1097:71544–1097:71798). One row per campaign: a named schedule + discount and its
// products. v1 (pages/flashsale/kelola-[machine].vue) keeps working on the same rows: the backend groups them.
import { computed, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import FlashsaleCampaignModal from '@/components/flashsale/FlashsaleCampaignModal.vue'
import FlashsaleCampaignTable from '@/components/flashsale/FlashsaleCampaignTable.vue'
import FlashsaleEmptyState from '@/components/flashsale/FlashsaleEmptyState.vue'
import FlashsaleItemModal from '@/components/flashsale/FlashsaleItemModal.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import AppBreadcrumb from '@/components/ui/AppBreadcrumb.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppToast from '@/components/ui/AppToast.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import FloatingAddButton from '@/components/ui/FloatingAddButton.vue'
import SelectionBar from '@/components/ui/SelectionBar.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { usePagedList } from '@/composables/usePagedList'
import { useReadOnly } from '@/composables/useReadOnly'
import { useTourActions } from '@/composables/useTour'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ApiError } from '@/services/api'
import { createCampaign, deleteCampaigns, fetchCampaigns, setCampaignStatus, updateCampaign } from '@/services/flashsale'
import type { FlashsaleCampaign, FlashsaleCampaignInput } from '@/types/flashsale'

const route = useRoute()

const machineCode = computed(() => (typeof route.params.machine === 'string' ? route.params.machine : ''))
const search = ref(typeof route.query.search === 'string' ? route.query.search : '')

const {
  rows: campaigns,
  pagination,
  page,
  pageSize,
  loading,
  error,
  load,
  reloadFromFirstPage,
} = usePagedList<FlashsaleCampaign>({
  fetch: (p, itemPerPage) =>
    fetchCampaigns(machineCode.value, { page: p, itemPerPage, search: search.value.trim() || undefined }),
  fallbackError: 'Gagal memuat flashsale mesin ini.',
  query: () => ({ search: search.value.trim() || undefined }),
  typed: [search],
})
void load()

/** The machine has no flashsale at all (not just none matching the search). */
const isEmpty = computed(() => !loading.value && !error.value && !campaigns.value.length && !search.value.trim())

const selectedIds = ref<number[]>([])
const statusBusyIds = ref<number[]>([])

// Phones: campaigns are picked after tapping "Pilih". Picks that are no longer in view are dropped, and only
// those still on screen can be deleted: a list that is being replaced stays tappable until the new one is in.
const { isMobile } = useBreakpoint()
const readOnly = useReadOnly()
const selecting = ref(false)
const pickedIds = computed(() =>
  error.value ? [] : campaigns.value.map((campaign) => campaign.id).filter((id) => selectedIds.value.includes(id)),
)

/** Starts empty: a pick made in the table on a wide screen isn't visible as such here. */
function startSelecting() {
  selectedIds.value = []
  selecting.value = true
}

function stopSelecting() {
  selecting.value = false
  selectedIds.value = []
}

watch(isMobile, (mobile) => {
  if (!mobile && selecting.value) stopSelecting()
})
watch([search, page], () => {
  if (selecting.value) selectedIds.value = []
})

// Another machine on the same page (/flashsale/A → /flashsale/B).
watch(machineCode, () => {
  stopSelecting()
  reloadFromFirstPage()
})

const toast = ref<string | null>(null)
const toastVariant = ref<'success' | 'error'>('success')

function notify(message: string, variant: 'success' | 'error' = 'success') {
  toastVariant.value = variant
  toast.value = message
}

const errorText = (err: unknown, fallback: string) => (err instanceof ApiError ? err.message : fallback)

function replaceRow(campaign: FlashsaleCampaign) {
  campaigns.value = campaigns.value.map((row) => (row.id === campaign.id ? campaign : row))
}

// ── Add / edit a campaign, then its items ("Save & Continue Add Items") ──
const campaignModalOpen = ref(false)
const editing = shallowRef<FlashsaleCampaign | null>(null)
const saving = ref(false)
const saveError = ref<string | null>(null)

const itemModalOpen = ref(false)
const itemCampaign = shallowRef<FlashsaleCampaign | null>(null)
/** Items changed while the item modal was open; the list's item counts are reloaded when it closes. */
let itemsChanged = false

function openAdd() {
  if (readOnly.value) return
  editing.value = null
  saveError.value = null
  itemModalOpen.value = false
  campaignModalOpen.value = true
}

function openEdit(campaign: FlashsaleCampaign) {
  editing.value = campaign
  saveError.value = null
  campaignModalOpen.value = true
}

function openItems(campaign: FlashsaleCampaign) {
  itemCampaign.value = campaign
  itemsChanged = false
  itemModalOpen.value = true
}

function onItemsChanged() {
  itemsChanged = true
}

function closeItems() {
  itemModalOpen.value = false
  if (itemsChanged) void load()
}

async function onSubmitCampaign(input: FlashsaleCampaignInput) {
  saving.value = true
  saveError.value = null
  try {
    const current = editing.value
    const saved = current ? await updateCampaign(current.id, input) : await createCampaign(machineCode.value, input)
    campaignModalOpen.value = false
    notify(current ? 'Flashsale berhasil diubah!' : 'Flashsale berhasil dibuat! Sekarang tambahkan itemnya.')
    if (current) replaceRow(saved)
    else reloadFromFirstPage()
    openItems(saved)
  } catch (err) {
    saveError.value = errorText(err, 'Terjadi kesalahan saat menyimpan flashsale.')
  } finally {
    saving.value = false
  }
}

// v1 linked to /flashsale/tambah-:machine, which now lands here with ?action=add.
if (route.query.action === 'add') openAdd()

// ── Status (the whole campaign) ──
async function onToggleStatus(campaign: FlashsaleCampaign, active: boolean) {
  statusBusyIds.value = [...statusBusyIds.value, campaign.id]
  try {
    replaceRow(await setCampaignStatus(campaign.id, active))
    notify('Status berhasil diubah!')
  } catch (err) {
    notify(errorText(err, 'Terjadi kesalahan saat mengubah status!'), 'error')
  } finally {
    statusBusyIds.value = statusBusyIds.value.filter((id) => id !== campaign.id)
  }
}

// ── Delete the checked campaigns ──
const pendingDelete = ref<number[]>([])
const deleting = ref(false)
const deleteError = ref<string | null>(null)
const deleteMessage = computed(() =>
  pendingDelete.value.length > 1
    ? `Apakah Anda yakin untuk menghapus ${pendingDelete.value.length} flashsale terpilih beserta semua itemnya?`
    : 'Apakah Anda yakin untuk menghapus flashsale ini beserta semua itemnya?',
)

function askDelete(ids: number[]) {
  deleteError.value = null
  pendingDelete.value = ids
}

async function confirmDelete() {
  deleting.value = true
  deleteError.value = null
  try {
    await deleteCampaigns(pendingDelete.value)
    const removed = new Set(pendingDelete.value)
    selectedIds.value = selectedIds.value.filter((id) => !removed.has(id))
    pendingDelete.value = []
    if (selecting.value) stopSelecting()
    notify('Flashsale berhasil dihapus!')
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
    campaignModalOpen.value = false
    itemModalOpen.value = false
  },
  'flashsale:add-modal': () => {
    if (readOnly.value) return false
    openAdd()
  },
  // The item step shows the first campaign's items; with none yet there's nothing to open.
  'flashsale:item-modal': () => {
    campaignModalOpen.value = false
    const first = campaigns.value[0]
    if (!first) return false
    openItems(first)
  },
  // The list step needs rows to point at.
  'flashsale:items': () => {
    campaignModalOpen.value = false
    itemModalOpen.value = false
    if (isEmpty.value) return false
  },
  'flashsale:end': () => {
    campaignModalOpen.value = false
    itemModalOpen.value = false
  },
})
</script>

<template>
  <DashboardLayout :title="`Manage VM - ${machineCode}`">
    <template #header>
      <PageHeader
        v-model:search="search"
        :title="`Manage VM - ${machineCode}`"
        :mobile-title="machineCode"
        search-placeholder="Cari flashsale…"
      >
        <template v-if="!readOnly && (campaigns.length || selecting)" #actions>
          <button
            type="button"
            class="min-h-11 shrink-0 rounded-lg px-2 text-sm font-bold text-action-hover focus-visible:outline-2 focus-visible:outline-action-hover"
            @click="selecting ? stopSelecting() : startSelecting()"
          >
            {{ selecting ? 'Batal' : 'Pilih' }}
          </button>
        </template>
      </PageHeader>
    </template>

    <div class="flex flex-col gap-6">
      <div v-if="!isMobile" class="flex flex-wrap items-center justify-between gap-4">
        <AppBreadcrumb :items="[{ label: 'Flashsale', to: '/flashsale' }, { label: machineCode }]" />

        <!-- Tambah Flashsale (1097:35796) -->
        <button
          v-if="!readOnly"
          type="button"
          data-tour="flashsale-add"
          class="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-action px-4 py-2.5 text-sm font-bold text-white shadow-primary transition-all hover:bg-action-hover active:bg-action-pressed active:scale-95"
          @click="openAdd"
        >
          <AppIcon name="line-plus" class="size-[18px]" />
          Tambah Flashsale
        </button>
      </div>

      <!-- No flashsale yet (1097:35691) -->
      <div v-if="isEmpty" class="rounded-2xl border border-line bg-surface p-4 md:p-8 shadow-card">
        <FlashsaleEmptyState />
      </div>

      <div v-else data-tour="flashsale-items">
        <FlashsaleCampaignTable
          v-model:page="page"
          v-model:page-size="pageSize"
          v-model:selected-ids="selectedIds"
          :campaigns="campaigns"
          :total="pagination.totalItem"
          :total-pages="pagination.totalPage"
          :loading="loading"
          :error="error"
          :filtered="!!search.trim()"
          :status-busy-ids="statusBusyIds"
          :selecting="selecting"
          @retry="load"
          @add-item="openItems"
          @edit="openEdit"
          @toggle-status="onToggleStatus"
          @delete="askDelete"
        />
      </div>
    </div>

    <SelectionBar
      v-if="isMobile && selecting && !readOnly"
      :count="pickedIds.length"
      noun="flashsale"
      action-label="Hapus"
      danger
      @action="askDelete(pickedIds)"
    />
    <FloatingAddButton v-else-if="isMobile && !readOnly" data-tour="flashsale-add" label="Tambah Flashsale" @click="openAdd" />

    <!-- Name, schedule & discount (1097:39190 / 1097:36127); its tour step replaces the tooltip 1097:40400 -->
    <FlashsaleCampaignModal
      :open="campaignModalOpen"
      :campaign="editing"
      :busy="saving"
      :error="saveError"
      data-tour="flashsale-info-modal"
      @close="campaignModalOpen = false"
      @submit="onSubmitCampaign"
    />

    <!-- Items (1097:36852 / 1097:37474); its tour step replaces the tooltip 1097:41485 -->
    <FlashsaleItemModal
      :open="itemModalOpen"
      :campaign="itemCampaign"
      data-tour="flashsale-item-modal"
      @close="closeItems"
      @changed="onItemsChanged"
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
