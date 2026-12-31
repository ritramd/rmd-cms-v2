<script setup lang="ts">
// Log Perubahan: price, product and planogram changes with who made them (v1 pages/log-perubahan/index.vue).
// No Figma frame; header and table follow the Penjualan pages. Defaults to the last 30 days, as v1.
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import BarDownloadButton from '@/components/layout/BarDownloadButton.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import ChangeLogTable from '@/components/log/ChangeLogTable.vue'
import LogDownloadButton from '@/components/log/LogDownloadButton.vue'
import LogFilterSelect from '@/components/log/LogFilterSelect.vue'
import LogNotice from '@/components/log/LogNotice.vue'
import DateField from '@/components/sales/DateField.vue'
import DateRangeButton from '@/components/sales/DateRangeButton.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppToast from '@/components/ui/AppToast.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { usePagedList } from '@/composables/usePagedList'
import { ApiError } from '@/services/api'
import { getSession } from '@/services/auth'
import { downloadChangeLogs, fetchChangeLogs } from '@/services/logs'
import type { ChangeAction, ChangeEntityType, ChangeLogFilter } from '@/types/logs'
import { hasAnyPackage } from '@/utils/access'

const route = useRoute()
/** v1: Log Perubahan needs a package (ALL_CAN). */
const hasAccess = hasAnyPackage(getSession())

const ENTITY_OPTIONS: { label: string; value: ChangeEntityType | '' }[] = [
  { label: 'Semua', value: '' },
  { label: 'Produk', value: 'product' },
  { label: 'Planogram', value: 'planogram' },
  { label: 'Draft Planogram', value: 'planogram_template' },
]
const ACTION_OPTIONS: { label: string; value: ChangeAction | '' }[] = [
  { label: 'Semua', value: '' },
  { label: 'Tambah', value: 'create' },
  { label: 'Ubah', value: 'update' },
  { label: 'Hapus', value: 'delete' },
]

const toYmd = (d: Date) => d.toLocaleDateString('sv-SE') // YYYY-MM-DD in local time
const today = new Date()
const defaultStart = toYmd(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 30))
const defaultEnd = toYmd(today)

const queryText = (key: string) => (typeof route.query[key] === 'string' ? (route.query[key] as string) : undefined)
const startDate = ref(queryText('startDate') ?? defaultStart)
const endDate = ref(queryText('endDate') ?? defaultEnd)
const entityType = ref<ChangeEntityType | ''>(
  ENTITY_OPTIONS.some((o) => o.value === queryText('entityType')) ? (queryText('entityType') as ChangeEntityType) : '',
)
const action = ref<ChangeAction | ''>(
  ACTION_OPTIONS.some((o) => o.value === queryText('action')) ? (queryText('action') as ChangeAction) : '',
)
const search = ref(queryText('search') ?? '')

const toast = ref<string | null>(null)

const rangeError = computed(() =>
  startDate.value && endDate.value && endDate.value < startDate.value
    ? 'Tanggal awal tidak boleh setelah tanggal akhir.'
    : null,
)
const filter = computed<ChangeLogFilter>(() => ({
  startDate: startDate.value || undefined,
  endDate: endDate.value || undefined,
  entityType: entityType.value || undefined,
  action: action.value || undefined,
  search: search.value.trim() || undefined,
}))
const isDefaultFilter = computed(
  () =>
    startDate.value === defaultStart &&
    endDate.value === defaultEnd &&
    !entityType.value &&
    !action.value &&
    !search.value.trim(),
)

const {
  rows,
  pagination,
  page,
  pageSize,
  loading,
  error,
  load,
} = usePagedList({
  fetch: (page, itemPerPage) => fetchChangeLogs({ ...filter.value, page, itemPerPage }),
  fallbackError: 'Gagal memuat log perubahan.',
  query: () => {
    const f = filter.value
    return { startDate: f.startDate, endDate: f.endDate, entityType: f.entityType, action: f.action, search: f.search }
  },
  // Filters apply as soon as they change (v1 had a "Terapkan" button); typing in search waits a moment.
  filters: [startDate, endDate, entityType, action],
  typed: [search],
  beforeLoad: () => {
    if (!rangeError.value) return true
    toast.value = rangeError.value
    return false
  },
})

onMounted(() => {
  if (hasAccess) void load()
})

function resetFilters() {
  startDate.value = defaultStart
  endDate.value = defaultEnd
  entityType.value = ''
  action.value = ''
  search.value = ''
}

const downloading = ref(false)
async function download() {
  if (rangeError.value) {
    toast.value = rangeError.value
    return
  }
  downloading.value = true
  try {
    await downloadChangeLogs(filter.value)
  } catch (err) {
    toast.value = err instanceof ApiError ? err.message : 'Gagal mengunduh log perubahan.'
  } finally {
    downloading.value = false
  }
}

const emptyText = computed(() =>
  isDefaultFilter.value
    ? 'Belum ada perubahan dalam 30 hari terakhir.'
    : 'Tidak ada perubahan yang cocok dengan filter.',
)
</script>

<template>
  <DashboardLayout title="Log Perubahan">
    <template #header>
      <PageHeader
        v-model:search="search"
        title="Log Perubahan"
        :search-placeholder="hasAccess ? 'Cari mesin, produk, SKU…' : ''"
      >
        <template v-if="hasAccess" #actions><BarDownloadButton :busy="downloading" @click="download" /></template>
        <template v-if="hasAccess" #mobile>
          <div data-tour="page-filters" class="flex flex-col gap-3">
            <div class="grid grid-cols-2 gap-3">
              <LogFilterSelect v-model="entityType" label="Tipe" :options="ENTITY_OPTIONS" />
              <LogFilterSelect v-model="action" label="Aksi" :options="ACTION_OPTIONS" />
            </div>
            <div class="flex items-center justify-between gap-3">
              <DateRangeButton v-model:start-date="startDate" v-model:end-date="endDate" />
              <button v-if="!isDefaultFilter" type="button" class="min-h-11 shrink-0 px-1 text-sm font-bold text-action-hover focus-visible:outline-2 focus-visible:outline-action-hover" @click="resetFilters">Hapus Semua</button>
            </div>
          </div>
        </template>
        <div v-if="hasAccess" class="flex flex-wrap items-end gap-6">
          <div class="flex flex-wrap gap-6 sm:flex-nowrap">
            <DateField v-model="startDate" label="Tanggal Awal" :max="endDate || undefined" />
            <DateField v-model="endDate" label="Tanggal Akhir" :min="startDate || undefined" />
          </div>
          <div class="flex flex-wrap gap-6 sm:flex-nowrap">
            <LogFilterSelect v-model="entityType" class="lg:min-w-44" label="Tipe" :options="ENTITY_OPTIONS" />
            <LogFilterSelect v-model="action" label="Aksi" :options="ACTION_OPTIONS" />
          </div>
          <div class="ml-auto flex shrink-0 items-center gap-4">
            <AppButton v-if="!isDefaultFilter" icon="line-rotate-ccw" @click="resetFilters">Reset</AppButton>
            <LogDownloadButton :busy="downloading" @click="download" />
          </div>
        </div>
      </PageHeader>
    </template>

    <LogNotice
      v-if="!hasAccess"
      title="Halaman ini tersedia untuk akun berlangganan."
      message="Aktifkan paket Starter, Pro, atau Priority untuk melihat log perubahan."
    />
    <template v-else>
      <p class="-mt-4 text-sm text-ink">
        Riwayat perubahan harga, produk, dan planogram beserta pengguna yang melakukannya.
      </p>
      <ChangeLogTable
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
      />
    </template>

    <AppToast v-model="toast" variant="error" />
  </DashboardLayout>
</template>
