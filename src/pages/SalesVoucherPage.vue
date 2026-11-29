<script setup lang="ts">
// Voucher › Voucher Promo Mesin (v1 pages/sales-voucher/index.vue): list with search / status (and owner for
// dev), export, create, Excel bulk upload, detail, activate/deactivate and delete. Not in Figma; v1's tabs
// are modals here, like the other v2 list pages.
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHeader from '@/components/layout/PageHeader.vue'
import LogDownloadButton from '@/components/log/LogDownloadButton.vue'
import LogFilterSelect from '@/components/log/LogFilterSelect.vue'
import { fieldClass, fieldLabelClass, fieldStateClass } from '@/components/products/formStyles'
import AppButton from '@/components/ui/AppButton.vue'
import AppToast from '@/components/ui/AppToast.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import VoucherBulkModal from '@/components/voucher/VoucherBulkModal.vue'
import VoucherDetailModal from '@/components/voucher/VoucherDetailModal.vue'
import VoucherFormModal from '@/components/voucher/VoucherFormModal.vue'
import VoucherTable from '@/components/voucher/VoucherTable.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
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
import type { Pagination } from '@/types/product'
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
const router = useRouter()
/** v1: only dev picks the voucher owner; everyone else creates for their main client. */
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
const page = ref(Number(queryText('page')) || 1)
const pageSize = ref(Number(queryText('itemPerPage')) || 10)

const rows = shallowRef<SalesVoucher[]>([])
const clients = shallowRef<MineClient[]>([])
const pagination = ref<Pagination>({ page: 1, itemPerPage: 10, totalItem: 0, totalPage: 1 })
const loading = ref(true)
const error = ref<string | null>(null)
const success = ref<string | null>(null)
const failure = ref<string | null>(null)

const filter = computed<VoucherFilter>(() => ({
  search: search.value.trim() || undefined,
  isActive: isActive.value,
  ownerUserId: ownerFilter.value || undefined,
}))

function syncQuery() {
  const query: Record<string, string> = {}
  const f = filter.value
  if (f.search) query.search = f.search
  if (f.isActive) query.isActive = f.isActive
  if (f.ownerUserId) query.ownerUserId = String(f.ownerUserId)
  if (page.value !== 1) query.page = String(page.value)
  if (pageSize.value !== 10) query.itemPerPage = String(pageSize.value)
  void router.replace({ query })
}

let requestId = 0
async function load() {
  const id = ++requestId
  loading.value = true
  error.value = null
  syncQuery()
  try {
    const result = await fetchVouchers({ ...filter.value, page: page.value, itemPerPage: pageSize.value })
    if (id !== requestId) return // a newer request superseded this one
    rows.value = result.data
    pagination.value = result.pagination
  } catch (err) {
    if (id !== requestId) return
    error.value = err instanceof ApiError ? err.message : 'Gagal memuat voucher.'
  } finally {
    if (id === requestId) loading.value = false
  }
}

function reloadFromFirstPage() {
  if (page.value === 1) void load()
  else page.value = 1
}

let searchTimer: ReturnType<typeof setTimeout> | undefined
watch(search, () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(reloadFromFirstPage, 300)
})
watch([isActive, ownerFilter, pageSize], reloadFromFirstPage)
watch(page, () => void load())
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
async function showDetail(row: SalesVoucher) {
  detail.value = null
  detailError.value = null
  detailLoading.value = true
  try {
    detail.value = (await fetchVoucher(row.id)) ?? row
  } catch (err) {
    detailError.value = err instanceof ApiError ? err.message : 'Gagal memuat detail voucher.'
  } finally {
    detailLoading.value = false
  }
}
function closeDetail() {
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
      <PageHeader v-model:search="search" title="Voucher Promo Mesin" search-placeholder="Cari kode atau nama owner…">
        <div class="flex flex-wrap items-end gap-6">
          <LogFilterSelect v-model="isActive" label="Status" :options="STATUS_OPTIONS" />
          <label v-if="clients.length" class="flex min-w-56 flex-col gap-1">
            <span :class="fieldLabelClass">Owner</span>
            <select v-model="ownerFilter" :class="[fieldClass, fieldStateClass(false), 'h-10 text-sm']">
              <option :value="0">Semua owner</option>
              <option v-for="c in clients" :key="c.id" :value="c.id">{{ c.name }}</option>
            </select>
          </label>
          <div class="ml-auto flex flex-wrap items-center gap-3">
            <LogDownloadButton :busy="downloading" @click="download" />
            <AppButton @click="openBulk">Upload Massal</AppButton>
            <AppButton variant="primary" icon="add" @click="createOpen = true">Buat Voucher</AppButton>
          </div>
        </div>
      </PageHeader>
    </template>

    <VoucherTable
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
