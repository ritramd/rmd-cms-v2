<script setup lang="ts">
// Figma: 10.1-D-Vending Sales (1097:27375) - Tutorial & Troubleshoot
// Legacy parity: rmd-cms/pages/tutorial/index.vue, components/bantuan/tutorial.vue & troubleshoot.vue
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import TutorialFormModal from '@/components/support/TutorialFormModal.vue'
import TutorialTable from '@/components/support/TutorialTable.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppToast from '@/components/ui/AppToast.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ApiError } from '@/services/api'
import { getSession } from '@/services/auth'
import {
  createTroubleshoot,
  createTutorial,
  deleteTroubleshoot,
  deleteTutorial,
  fetchGuides,
  updateTroubleshoot,
  updateTutorial,
} from '@/services/support'
import type { GuideCategoryFilter, GuideItem, GuideType } from '@/types/support'

const CATEGORIES: { value: GuideCategoryFilter; label: string }[] = [
  { value: 'all', label: 'Semua' },
  { value: 'tutorial', label: 'Tutorial' },
  { value: 'troubleshoot', label: 'Troubleshoot' },
]

const route = useRoute()
const router = useRouter()

// Session & permissions (v1 parity: role_id == 1 is Super Admin)
const user = getSession()
const isAdmin = computed(() => user?.role_id === 1)

const initialType = route.query.type === 'tutorial' || route.query.type === 'troubleshoot' ? route.query.type : 'all'

// Reactive filters & pagination
const search = ref(typeof route.query.search === 'string' ? route.query.search : '')
const typeFilter = ref<GuideCategoryFilter>(initialType)
const page = ref(Number(route.query.page) || 1)
const perPage = ref(Number(route.query.itemPerPage) || 10)

// Data state
const guides = ref<GuideItem[]>([])
const loading = ref(true) // loaded on mount: no empty-state flash first
const error = ref<string | null>(null)

// Toast state
const toastMessage = ref<string | null>(null)
const toastVariant = ref<'success' | 'error'>('success')

function showToast(message: string, variant: 'success' | 'error' = 'success') {
  toastMessage.value = message
  toastVariant.value = variant
}

// Modal state
const formModalOpen = ref(false)
const selectedGuide = ref<GuideItem | null>(null)
const formBusy = ref(false)
const formError = ref<string | null>(null)

// Delete dialog state
const deleteDialogOpen = ref(false)
const guideToDelete = ref<GuideItem | null>(null)
const deleteBusy = ref(false)
const deleteError = ref<string | null>(null)

// Race condition protection
let requestId = 0

async function loadData() {
  const id = ++requestId
  loading.value = true
  error.value = null
  try {
    const list = await fetchGuides()
    if (id !== requestId) return
    guides.value = list
  } catch (err) {
    if (id !== requestId) return
    error.value = err instanceof ApiError || err instanceof Error ? err.message : 'Gagal memuat panduan.'
    showToast(error.value, 'error')
  } finally {
    if (id === requestId) loading.value = false
  }
}

const filteredGuides = computed(() => {
  let list = guides.value

  if (typeFilter.value !== 'all') {
    list = list.filter((g) => g.type === typeFilter.value)
  }

  if (search.value.trim()) {
    const q = search.value.toLowerCase().trim()
    list = list.filter((g) => g.title.toLowerCase().includes(q))
  }

  return list
})

const paginatedItems = computed(() => {
  const start = (page.value - 1) * perPage.value
  return filteredGuides.value.slice(start, start + perPage.value)
})

const defaultModalType = computed<GuideType>(() => (typeFilter.value === 'troubleshoot' ? 'troubleshoot' : 'tutorial'))

watch([search, typeFilter, page, perPage], () => {
  const query: Record<string, string> = {}
  if (search.value.trim()) query.search = search.value.trim()
  if (typeFilter.value !== 'all') query.type = typeFilter.value
  if (page.value > 1) query.page = String(page.value)
  if (perPage.value !== 10) query.itemPerPage = String(perPage.value)

  void router.replace({ query })
})

watch([search, typeFilter, perPage], () => {
  page.value = 1
})

watch(
  () => filteredGuides.value.length,
  (len) => {
    const maxPage = Math.max(1, Math.ceil(len / perPage.value))
    if (page.value > maxPage) page.value = maxPage
  },
)

// Admin Modal Handlers
function onOpenAddModal() {
  selectedGuide.value = null
  formError.value = null
  formModalOpen.value = true
}

function onOpenEditModal(item: GuideItem) {
  selectedGuide.value = item
  formError.value = null
  formModalOpen.value = true
}

async function handleFormSubmit(payload: {
  id?: number
  title: string
  type: GuideType
  status: 'publish' | 'draft'
  file: File | null
}) {
  formBusy.value = true
  formError.value = null

  try {
    const formData = new FormData()
    formData.append('title', payload.title)
    formData.append('status', payload.status)
    if (payload.file) {
      formData.append('file', payload.file)
    }

    if (payload.id) {
      if (payload.type === 'tutorial') {
        await updateTutorial(payload.id, formData)
      } else {
        await updateTroubleshoot(payload.id, formData)
      }
      showToast('Data panduan berhasil diperbarui!')
    } else {
      if (payload.type === 'tutorial') {
        await createTutorial(formData)
      } else {
        await createTroubleshoot(formData)
      }
      showToast('Data panduan berhasil disimpan!')
    }

    formModalOpen.value = false
    await loadData()
  } catch (err) {
    formError.value = err instanceof ApiError || err instanceof Error ? err.message : 'Gagal menyimpan data.'
  } finally {
    formBusy.value = false
  }
}

function onConfirmDelete(item: GuideItem) {
  guideToDelete.value = item
  deleteError.value = null
  deleteDialogOpen.value = true
}

async function executeDelete() {
  if (!guideToDelete.value) return
  deleteBusy.value = true
  deleteError.value = null

  try {
    const item = guideToDelete.value
    if (item.type === 'tutorial') {
      await deleteTutorial(item.id)
    } else {
      await deleteTroubleshoot(item.id)
    }

    showToast('Data panduan berhasil dihapus!')
    deleteDialogOpen.value = false
    guideToDelete.value = null
    await loadData()
  } catch (err) {
    deleteError.value = err instanceof ApiError || err instanceof Error ? err.message : 'Gagal menghapus data.'
  } finally {
    deleteBusy.value = false
  }
}

onMounted(loadData)
</script>

<template>
  <DashboardLayout
    title="Tutorial & Troubleshoot"
    subtitle="Tata Cara Penggunaan Cloud Management System & Troubleshoot Vending Machine Smartven"
  >
    <div data-tour="page-filters" class="flex flex-wrap items-center justify-between gap-4">
      <div class="relative w-full max-w-[480px]">
        <input
          v-model="search"
          type="search"
          placeholder="Cari panduan apa"
          class="w-full rounded-lg border border-line bg-surface py-3 pr-4 pl-10 text-sm text-ink-strong shadow-xs placeholder:text-ink-subtle focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
        />
        <div class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
          <AppIcon name="search" class="size-4.5 text-ink-placeholder" />
        </div>
      </div>

      <div role="tablist" aria-label="Kategori panduan" class="flex flex-wrap gap-2">
        <button
          v-for="cat in CATEGORIES"
          :key="cat.value"
          type="button"
          role="tab"
          :aria-selected="typeFilter === cat.value"
          class="rounded-xl px-4 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          :class="
            typeFilter === cat.value
              ? 'bg-primary font-bold text-white shadow-primary'
              : 'bg-surface font-medium text-ink shadow-card hover:bg-surface-muted'
          "
          @click="typeFilter = cat.value"
        >
          {{ cat.label }}
        </button>
      </div>
    </div>

    <TutorialTable
      data-tour="page-content"
      v-model:page="page"
      v-model:per-page="perPage"
      :items="paginatedItems"
      :total-items="filteredGuides.length"
      :loading="loading"
      :error="error"
      :is-admin="isAdmin"
      :filtered="!!search.trim() || typeFilter !== 'all'"
      @add="onOpenAddModal"
      @edit="onOpenEditModal"
      @delete="onConfirmDelete"
      @retry="loadData"
    />

    <TutorialFormModal
      :open="formModalOpen"
      :guide="selectedGuide"
      :default-type="defaultModalType"
      :busy="formBusy"
      :error="formError"
      @close="formModalOpen = false"
      @submit="handleFormSubmit"
    />

    <ConfirmDialog
      :open="deleteDialogOpen"
      :title="guideToDelete?.type === 'troubleshoot' ? 'Hapus Troubleshoot?' : 'Hapus Tutorial?'"
      :message="`Apakah kamu yakin ingin menghapus data panduan '${guideToDelete?.title ?? ''}'?`"
      confirm-label="Hapus"
      cancel-label="Batal"
      :busy="deleteBusy"
      :error="deleteError"
      @confirm="executeDelete"
      @close="deleteDialogOpen = false"
    />

    <AppToast v-model="toastMessage" :variant="toastVariant" />
  </DashboardLayout>
</template>
