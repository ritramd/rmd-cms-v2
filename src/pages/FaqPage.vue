<script setup lang="ts">
// Legacy parity: rmd-cms/pages/faq/index.vue
// Frequently Asked Questions with Super Admin CRUD (role_id === 1).
import { computed, onMounted, ref } from 'vue'
import FaqAccordionList from '@/components/support/FaqAccordionList.vue'
import FaqFormModal from '@/components/support/FaqFormModal.vue'
import FloatingAddButton from '@/components/ui/FloatingAddButton.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import AppButton from '@/components/ui/AppButton.vue'
import AppToast from '@/components/ui/AppToast.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ApiError } from '@/services/api'
import { getSession } from '@/services/auth'
import { createFaq, deleteFaq, fetchFaqs, updateFaq } from '@/services/support'
import type { FaqItem, FaqPayload } from '@/types/support'

const user = getSession()
const isAdmin = computed(() => user?.role_id === 1)

const search = ref('')
const loading = ref(true) // loaded on mount: no empty-state flash first
const error = ref<string | null>(null)
const faqs = ref<FaqItem[]>([])
const openIds = ref<Set<number>>(new Set())

// Toast state
const toastMessage = ref<string | null>(null)
const toastVariant = ref<'success' | 'error'>('success')

function showToast(message: string, variant: 'success' | 'error' = 'success') {
  toastMessage.value = message
  toastVariant.value = variant
}

// Form modal state (Admin)
const formModalOpen = ref(false)
const selectedFaq = ref<FaqItem | null>(null)
const formBusy = ref(false)
const formError = ref<string | null>(null)

// Delete dialog state (Admin)
const deleteDialogOpen = ref(false)
const faqToDelete = ref<FaqItem | null>(null)
const deleteBusy = ref(false)
const deleteError = ref<string | null>(null)

let requestId = 0

async function loadData() {
  const id = ++requestId
  loading.value = true
  error.value = null
  try {
    const list = await fetchFaqs()
    if (id !== requestId) return
    faqs.value = list
  } catch (err) {
    if (id !== requestId) return
    error.value = err instanceof ApiError || err instanceof Error ? err.message : 'Gagal memuat FAQ.'
  } finally {
    if (id === requestId) loading.value = false
  }
}

function toggleFaq(id: number) {
  if (openIds.value.has(id)) {
    openIds.value.delete(id)
  } else {
    openIds.value.add(id)
  }
}

const filteredFaqs = computed(() => {
  if (!search.value.trim()) return faqs.value
  const query = search.value.toLowerCase().trim()
  return faqs.value.filter(
    (item) => item.question.toLowerCase().includes(query) || item.answer.toLowerCase().includes(query),
  )
})

function onOpenAddModal() {
  selectedFaq.value = null
  formError.value = null
  formModalOpen.value = true
}

function onOpenEditModal(item: FaqItem) {
  selectedFaq.value = item
  formError.value = null
  formModalOpen.value = true
}

async function handleFormSubmit(payload: { id?: number } & FaqPayload) {
  formBusy.value = true
  formError.value = null
  try {
    const body: FaqPayload = {
      question: payload.question,
      answer: payload.answer,
      status: payload.status,
    }
    if (payload.id) {
      await updateFaq(payload.id, body)
      showToast('FAQ berhasil diperbarui!')
    } else {
      await createFaq(body)
      showToast('FAQ berhasil ditambahkan!')
    }
    formModalOpen.value = false
    await loadData()
  } catch (err) {
    formError.value = err instanceof ApiError || err instanceof Error ? err.message : 'Gagal menyimpan FAQ.'
  } finally {
    formBusy.value = false
  }
}

function onConfirmDelete(item: FaqItem) {
  faqToDelete.value = item
  deleteError.value = null
  deleteDialogOpen.value = true
}

async function executeDelete() {
  if (!faqToDelete.value) return
  deleteBusy.value = true
  deleteError.value = null
  try {
    await deleteFaq(faqToDelete.value.id)
    showToast('FAQ berhasil dihapus!')
    deleteDialogOpen.value = false
    faqToDelete.value = null
    await loadData()
  } catch (err) {
    deleteError.value = err instanceof ApiError || err instanceof Error ? err.message : 'Gagal menghapus FAQ.'
  } finally {
    deleteBusy.value = false
  }
}

onMounted(loadData)

const { isMobile } = useBreakpoint()
</script>

<template>
  <DashboardLayout
    v-model:search="search"
    searchable
    title="FAQ"
    subtitle="Temukan berbagai topik dan pertanyaan seputar pengoperasian CMS Smartven."
  >
    <div data-tour="page-content" class="flex flex-col gap-6">
      <div v-if="isAdmin && !isMobile" class="flex justify-end">
        <AppButton data-tour="page-action" variant="primary" icon="add" @click="onOpenAddModal">
          Tambah FAQ
        </AppButton>
      </div>

      <!-- Loading State -->
      <div v-if="loading" class="flex flex-col gap-3" aria-busy="true">
        <div v-for="n in 5" :key="n" class="h-16 animate-pulse rounded-2xl bg-surface shadow-card" />
      </div>

      <!-- Error State -->
      <div v-else-if="error" class="flex min-h-[300px] flex-col items-center justify-center gap-3 rounded-2xl bg-surface p-4 md:p-8 shadow-card" role="alert">
        <p class="text-sm font-medium text-offline-text">{{ error }}</p>
        <AppButton variant="primary" @click="loadData">Coba Lagi</AppButton>
      </div>

      <!-- Empty State -->
      <div v-else-if="filteredFaqs.length === 0" class="flex min-h-[300px] flex-col items-center justify-center gap-2 rounded-2xl bg-surface p-4 md:p-8 text-center shadow-card">
        <template v-if="search.trim()">
          <p class="text-base font-bold text-ink-black">FAQ tidak ditemukan</p>
          <p class="text-sm text-ink">Tidak ada pertanyaan yang sesuai dengan pencarian Anda.</p>
        </template>
        <p v-else class="text-base font-bold text-ink-black">Belum Ada FAQ</p>
      </div>

      <FaqAccordionList
        v-else
        :items="filteredFaqs"
        :open-ids="openIds"
        :is-admin="isAdmin"
        @toggle="toggleFaq"
        @edit="onOpenEditModal"
        @delete="onConfirmDelete"
      />
    </div>

    <FaqFormModal
      :open="formModalOpen"
      :faq="selectedFaq"
      :busy="formBusy"
      :error="formError"
      @close="formModalOpen = false"
      @submit="handleFormSubmit"
    />

    <ConfirmDialog
      :open="deleteDialogOpen"
      title="Hapus FAQ?"
      :message="`Apakah kamu yakin ingin menghapus FAQ '${faqToDelete?.question ?? ''}'?`"
      confirm-label="Hapus"
      cancel-label="Batal"
      :busy="deleteBusy"
      :error="deleteError"
      @confirm="executeDelete"
      @close="deleteDialogOpen = false"
    />

    <AppToast v-model="toastMessage" :variant="toastVariant" />
    <FloatingAddButton v-if="isAdmin && isMobile" data-tour="page-action" label="Tambah FAQ" @click="onOpenAddModal" />
  </DashboardLayout>
</template>
