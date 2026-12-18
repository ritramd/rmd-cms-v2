<script setup lang="ts">
// Log Error of one machine (v1 pages/log-error/[machine].vue). No Figma frame; header follows Vending Sales
// detail (1097:33354). Status filter and download are v2 additions (v1's download was "coming soon"):
// GET /log-error/download takes the same filters as the list.
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import BarDownloadButton from '@/components/layout/BarDownloadButton.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import ErrorLogTable from '@/components/log/ErrorLogTable.vue'
import LogDownloadButton from '@/components/log/LogDownloadButton.vue'
import LogFilterSelect from '@/components/log/LogFilterSelect.vue'
import DateField from '@/components/sales/DateField.vue'
import DateRangeButton from '@/components/sales/DateRangeButton.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppToast from '@/components/ui/AppToast.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { usePagedList } from '@/composables/usePagedList'
import { ApiError } from '@/services/api'
import { downloadErrorLog, fetchErrorLog } from '@/services/logs'
import { fetchMachineName } from '@/services/sales'
import type { ErrorLogFilter, ErrorLogRecord, ErrorLogStatus } from '@/types/logs'
import type { Pagination } from '@/types/product'

const props = defineProps<{
  /** Machine code from the URL, e.g. "VMENIG010". */
  machine: string
}>()

const route = useRoute()

const STATUS_OPTIONS: { label: string; value: ErrorLogStatus | '' }[] = [
  { label: 'Semua Status', value: '' },
  { label: 'Error', value: 'unsolved' },
  { label: 'Teratasi', value: 'solved' },
]

const queryText = (key: string) => (typeof route.query[key] === 'string' ? (route.query[key] as string) : '')
const queryStatus = STATUS_OPTIONS.find((o) => o.value && o.value === queryText('status'))?.value ?? ''
const status = ref<ErrorLogStatus | ''>(queryStatus)
const startDate = ref(queryText('startDate'))
const endDate = ref(queryText('endDate'))

const machineName = ref<string | null>(null)
const toast = ref<string | null>(null)

const rangeError = computed(() =>
  startDate.value && endDate.value && endDate.value < startDate.value
    ? 'Tanggal akhir tidak boleh sebelum tanggal awal.'
    : null,
)
const hasFilters = computed(() => Boolean(status.value || startDate.value || endDate.value))

/** Filters as the backend takes them: whole days (older backends compare these as-is, so send the full bounds). */
const filter = computed<ErrorLogFilter>(() => ({
  startDate: startDate.value ? `${startDate.value} 00:00:00` : undefined,
  endDate: endDate.value ? `${endDate.value} 23:59:59` : undefined,
  status: status.value || undefined,
}))

const {
  rows,
  pagination,
  page,
  pageSize,
  loading,
  error,
  load,
} = usePagedList<ErrorLogRecord, Pagination | null>({
  fetch: (page, itemPerPage) => fetchErrorLog(props.machine, { page, itemPerPage, ...filter.value }),
  fallbackError: 'Gagal memuat log error.',
  query: () => ({ status: status.value, startDate: startDate.value, endDate: endDate.value }),
  // Filters apply as soon as they change, like the other v2 pages (v1 had a "Terapkan" button).
  filters: [status, startDate, endDate],
  initialPagination: null,
  beforeLoad: () => {
    if (!rangeError.value) return true
    toast.value = rangeError.value
    return false
  },
})

onMounted(() => {
  void load()
  fetchMachineName(props.machine)
    .then((name) => (machineName.value = name))
    .catch(() => (machineName.value = null)) // the title falls back to the code
})

function resetFilters() {
  status.value = ''
  startDate.value = ''
  endDate.value = ''
}

const downloading = ref(false)
async function download() {
  if (rangeError.value) {
    toast.value = rangeError.value
    return
  }
  downloading.value = true
  try {
    await downloadErrorLog(props.machine, filter.value)
  } catch (err) {
    toast.value = err instanceof ApiError ? err.message : 'Gagal mengunduh log error.'
  } finally {
    downloading.value = false
  }
}

const title = computed(() => `Log Error ${machineName.value ?? props.machine}`)
const emptyText = computed(() =>
  hasFilters.value ? 'Tidak ada log error yang cocok dengan filter.' : 'Belum ada error tercatat di mesin ini.',
)
</script>

<template>
  <DashboardLayout :title="`Log Error ${machine}`">
    <template #header>
      <PageHeader :title="title">
        <template #actions><BarDownloadButton :busy="downloading" @click="download" /></template>
        <template #mobile>
          <div data-tour="page-filters" class="flex flex-col gap-3">
            <LogFilterSelect v-model="status" label="Status" :options="STATUS_OPTIONS" />
            <div class="flex items-center justify-between gap-3">
              <DateRangeButton v-model:start-date="startDate" v-model:end-date="endDate" />
              <button v-if="hasFilters" type="button" class="min-h-11 shrink-0 px-1 text-sm font-bold text-action-hover focus-visible:outline-2 focus-visible:outline-action-hover" @click="resetFilters">Hapus Semua</button>
            </div>
          </div>
        </template>
        <div class="flex flex-wrap items-end gap-6 lg:flex-nowrap">
          <LogFilterSelect v-model="status" label="Status" :options="STATUS_OPTIONS" />
          <div class="flex flex-wrap gap-6 sm:flex-nowrap">
            <DateField v-model="startDate" label="Tanggal Awal" :max="endDate || undefined" />
            <DateField v-model="endDate" label="Tanggal Akhir" :min="startDate || undefined" />
          </div>
          <div class="ml-auto flex shrink-0 items-center gap-4">
            <AppButton v-if="hasFilters" icon="line-rotate-ccw" @click="resetFilters">Reset</AppButton>
            <LogDownloadButton :busy="downloading" @click="download" />
          </div>
        </div>
      </PageHeader>
    </template>

    <ErrorLogTable
      data-tour="page-content"
      v-model:page="page"
      v-model:page-size="pageSize"
      :rows="rows"
      :pagination="pagination"
      :loading="loading"
      :error="error"
      :empty-text="emptyText"
      @retry="load"
    />

    <AppToast v-model="toast" variant="error" />
  </DashboardLayout>
</template>
