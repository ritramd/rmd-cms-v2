<script setup lang="ts">
// Voucher › Voucher Promo Mesin (v1 pages/sales-voucher/index.vue): list with search / status (and owner for
// dev), export, create, Excel bulk upload, detail, activate/deactivate and delete. Not in Figma; v1's tabs
// are modals here, like the other v2 list pages.
import { computed, onMounted, ref, shallowRef } from 'vue'
import { useRoute } from 'vue-router'
import BarDownloadButton from '@/components/layout/BarDownloadButton.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import LogDownloadButton from '@/components/log/LogDownloadButton.vue'
import LogFilterSelect from '@/components/log/LogFilterSelect.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppToast from '@/components/ui/AppToast.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import FloatingAddButton from '@/components/ui/FloatingAddButton.vue'
import VoucherBulkModal from '@/components/voucher/VoucherBulkModal.vue'
import VoucherDetailModal from '@/components/voucher/VoucherDetailModal.vue'
import VoucherFormModal from '@/components/voucher/VoucherFormModal.vue'
import VoucherTable from '@/components/voucher/VoucherTable.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { usePagedList } from '@/composables/usePagedList'
import { useReadOnly } from '@/composables/useReadOnly'
import { ApiError } from '@/services/api'
import { getSession } from '@/services/auth'
import {
  createVoucher,
  defaultVoucherOwner,
  deleteVoucher,
  downloadVouchers,
  downloadVoucherTemplate,
  fetchMineClients,
  fetchVoucher,
  fetchVouchers,
  setVoucherActive,
  uploadVouchers,
} from '@/services/salesVoucher'
import type {
  MineClient,
  NewVoucherPayload,
  SalesVoucher,
  VoucherActiveFilter,
  VoucherBulkResult,
  VoucherFilter,
} from '@/types/salesVoucher'
import { isVoucherActive } from '@/utils/salesVoucher'

const route = useRoute()
/** v1: only dev picks the voucher owner; everyone else creates for their main client. */
const readOnly = useReadOnly()
const isDev = (getSession()?.subRole ?? '').includes('dev')
const defaultOwner = defaultVoucherOwner()

const STATUS_OPTIONS: { label: string; value: VoucherActiveFilter }[] = [
  { label: 'Semua', value: '' },
  { label: 'Aktif', value: 'true' },
  { label: 'Nonaktif', value: 'false' },
]

const queryText = (key: string) => (typeof route.query[key] === 'string' ? (route.query[key] as string) : '')
const search = ref(queryText('search'))
const isActive = ref<VoucherActiveFilter>(
  queryText('isActive') === 'true' || queryText('isActive') === 'false' ? (queryText('isActive') as VoucherActiveFilter) : '',
)
const ownerFilter = ref(Number(queryText('ownerUserId')) || 0)

const clients = shallowRef<MineClient[]>([])
const success = ref<string | null>(null)
const failure = ref<string | null>(null)

const ownerOptions = computed(() => [
  { label: 'Semua owner', value: '' },
  ...clients.value.map((c) => ({ label: c.name, value: String(c.id) })),
])
/** LogFilterSelect works on strings; the filter keeps the numeric id. */
const ownerText = computed({
  get: () => (ownerFilter.value ? String(ownerFilter.value) : ''),
  set: (v: string) => (ownerFilter.value = Number(v) || 0),
})

const filter = computed<VoucherFilter>(() => ({
  search: search.value.trim() || undefined,
  isActive: isActive.value,
  ownerUserId: ownerFilter.value || undefined,
}))

const {
  rows,
  pagination,
  page,
  pageSize,
  loading,
  error,
  load,
  reloadFromFirstPage,
} = usePagedList({
  fetch: (page, itemPerPage) => fetchVouchers({ ...filter.value, page, itemPerPage }),
  fallbackError: 'Gagal memuat voucher.',
  query: () => {
    const f = filter.value
    return { search: f.search, isActive: f.isActive, ownerUserId: f.ownerUserId ? String(f.ownerUserId) : undefined }
  },
  filters: [isActive, ownerFilter],
  typed: [search],
})
onMounted(() => {
  void load()
  if (isDev) {
    fetchMineClients()
      .then((list) => (clients.value = list))
      .catch(() => (clients.value = []))
  }
})

const downloading = ref(false)
async function download() {
  downloading.value = true
  try {
    await downloadVouchers(filter.value)
  } catch (err) {
    failure.value = err instanceof ApiError ? err.message : 'Gagal mengunduh voucher.'
  } finally {
    downloading.value = false
  }
}

async function downloadTemplate() {
  try {
    await downloadVoucherTemplate()
  } catch (err) {
    failure.value = err instanceof ApiError ? err.message : 'Gagal mengunduh template.'
  }
}

// Create
const createOpen = ref(false)
const createBusy = ref(false)
const createError = ref<string | null>(null)
async function create(payload: NewVoucherPayload) {
  createBusy.value = true
  createError.value = null
  try {
    const created = await createVoucher(payload)
    createOpen.value = false
    success.value = `Voucher ${created?.code ?? ''} berhasil dibuat.`
    reloadFromFirstPage()
  } catch (err) {
    createError.value = err instanceof ApiError ? err.message : 'Gagal membuat voucher.'
  } finally {
    createBusy.value = false
  }
}

// Bulk upload
const bulkOpen = ref(false)
const bulkBusy = ref(false)
const bulkError = ref<string | null>(null)
const bulkResult = ref<VoucherBulkResult | null>(null)
function openBulk() {
  bulkResult.value = null
  bulkError.value = null
  bulkOpen.value = true
}
async function upload(file: File, ownerId: number) {
  bulkBusy.value = true
  bulkError.value = null
  try {
    bulkResult.value = await uploadVouchers(file, ownerId)
    if (bulkResult.value.summary.created) reloadFromFirstPage()
  } catch (err) {
    bulkError.value = err instanceof ApiError ? err.message : 'Gagal memproses upload.'
  } finally {
    bulkBusy.value = false
  }
}

// Detail
const detail = ref<SalesVoucher | null>(null)
const detailLoading = ref(false)
const detailError = ref<string | null>(null)
let detailRequest = 0
async function showDetail(row: SalesVoucher) {
  const id = ++detailRequest
  detail.value = null
  detailError.value = null
  detailLoading.value = true
  try {
    const voucher = (await fetchVoucher(row.id)) ?? row
    if (id === detailRequest) detail.value = voucher
  } catch (err) {
    if (id === detailRequest) detailError.value = err instanceof ApiError ? err.message : 'Gagal memuat detail voucher.'
  } finally {
    if (id === detailRequest) detailLoading.value = false
  }
}
function closeDetail() {
  detailRequest++ // closed while loading: the answer must not open it again
  detailLoading.value = false
  detail.value = null
  detailError.value = null
}

// Activate / deactivate / delete share one confirmation.
type Pending = { kind: 'toggle' | 'delete'; voucher: SalesVoucher }
const pending = ref<Pending | null>(null)
const pendingBusy = ref(false)
const pendingError = ref<string | null>(null)
const confirmText = computed(() => {
  const p = pending.value
  if (!p) return { title: '', message: '', label: '' }
  if (p.kind === 'delete') {
    return {
      title: 'Hapus voucher?',
      message: `Voucher ${p.voucher.code} akan dihapus permanen dan tidak bisa dipakai lagi.`,
      label: 'Ya, Hapus',
    }
  }
  const activating = !isVoucherActive(p.voucher)
  return {
    title: activating ? 'Aktifkan voucher?' : 'Nonaktifkan voucher?',
    message: `Voucher ${p.voucher.code} akan ${activating ? 'diaktifkan' : 'dinonaktifkan'}.`,
    label: activating ? 'Ya, Aktifkan' : 'Ya, Nonaktifkan',
  }
})
function ask(kind: Pending['kind'], voucher: SalesVoucher) {
  pending.value = { kind, voucher }
  pendingError.value = null
}
async function confirmPending() {
  const p = pending.value
  if (!p) return
  pendingBusy.value = true
  pendingError.value = null
  try {
    if (p.kind === 'delete') await deleteVoucher(p.voucher.id)
    else await setVoucherActive(p.voucher.id, !isVoucherActive(p.voucher))
    success.value = p.kind === 'delete' ? 'Voucher dihapus.' : 'Status voucher diperbarui.'
    pending.value = null
    void load()
  } catch (err) {
    pendingError.value = err instanceof ApiError ? err.message : 'Gagal memperbarui voucher.'
  } finally {
    pendingBusy.value = false
  }
}

const hasFilters = computed(() => Boolean(search.value.trim() || isActive.value || ownerFilter.value))
const emptyText = computed(() =>
  hasFilters.value ? 'Tidak ada voucher yang cocok dengan filter.' : 'Belum ada voucher terdaftar.',
)
</script>

<template>
  <DashboardLayout title="Voucher Promo Mesin">
    <template #header>
      <PageHeader v-model:search="search" title="Voucher Promo Mesin" mobile-title="Voucher Promo" search-placeholder="Cari kode atau nama owner…">
        <template #actions><BarDownloadButton :busy="downloading" @click="download" /></template>
        <template #mobile>
          <div data-tour="page-filters" class="flex flex-col gap-3">
            <div class="grid gap-3" :class="clients.length ? 'grid-cols-2' : ''">
              <LogFilterSelect v-model="isActive" label="Status" :options="STATUS_OPTIONS" />
              <LogFilterSelect v-if="clients.length" v-model="ownerText" label="Owner" :options="ownerOptions" />
            </div>
            <AppButton v-if="!readOnly" class="min-h-11 justify-center" @click="openBulk">Upload Massal</AppButton>
          </div>
        </template>
        <div class="flex flex-wrap items-end gap-6">
          <LogFilterSelect v-model="isActive" label="Status" :options="STATUS_OPTIONS" />
          <LogFilterSelect v-if="clients.length" v-model="ownerText" label="Owner" :options="ownerOptions" />
          <div class="ml-auto flex flex-wrap items-center gap-3">
            <LogDownloadButton :busy="downloading" @click="download" />
            <AppButton v-if="!readOnly" @click="openBulk">Upload Massal</AppButton>
            <AppButton v-if="!readOnly" data-tour="page-action" variant="primary" icon="add" @click="createOpen = true">Buat Voucher</AppButton>
          </div>
        </div>
      </PageHeader>
    </template>

    <VoucherTable
      data-tour="page-content"
      v-model:page="page"
      v-model:page-size="pageSize"
      :rows="rows"
      :total="pagination.totalItem"
      :total-pages="pagination.totalPage"
      :loading="loading"
      :error="error"
      :empty-text="emptyText"
      @retry="load"
      @detail="showDetail"
      @toggle="ask('toggle', $event)"
      @remove="ask('delete', $event)"
    />

    <FloatingAddButton v-if="!readOnly" data-tour="page-action" label="Buat Voucher" @click="createOpen = true" />

    <VoucherFormModal
      :open="createOpen"
      :clients="clients"
      :default-owner="defaultOwner"
      :submitting="createBusy"
      :error="createError"
      @close="createOpen = false"
      @submit="create"
    />
    <VoucherBulkModal
      :open="bulkOpen"
      :clients="clients"
      :default-owner="defaultOwner"
      :submitting="bulkBusy"
      :error="bulkError"
      :result="bulkResult"
      @close="bulkOpen = false"
      @submit="upload"
      @template="downloadTemplate"
    />
    <VoucherDetailModal :voucher="detail" :loading="detailLoading" :error="detailError" @close="closeDetail" />
    <ConfirmDialog
      :open="pending !== null"
      :title="confirmText.title"
      :message="confirmText.message"
      :confirm-label="confirmText.label"
      :busy="pendingBusy"
      :error="pendingError"
      @confirm="confirmPending"
      @close="pending = null"
    />

    <AppToast v-model="success" variant="success" />
    <AppToast v-model="failure" variant="error" />
  </DashboardLayout>
</template>
