<script setup lang="ts">
// Log Transaksi of one machine: transactions that never settled (v1 pages/log-transaksi/[machine].vue).
// No Figma frame; header and table follow Vending Sales detail (1097:33354). v1's search box is left out:
// GET /transaction-log/:vmcode ignores `search`.
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import PageHeader from '@/components/layout/PageHeader.vue'
import BarDownloadButton from '@/components/layout/BarDownloadButton.vue'
import LogDownloadButton from '@/components/log/LogDownloadButton.vue'
import LogFilterSelect from '@/components/log/LogFilterSelect.vue'
import LogNotice from '@/components/log/LogNotice.vue'
import TransactionLogTable from '@/components/log/TransactionLogTable.vue'
import DateField from '@/components/sales/DateField.vue'
import DateRangeButton from '@/components/sales/DateRangeButton.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppToast from '@/components/ui/AppToast.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { usePagedList } from '@/composables/usePagedList'
import { ApiError } from '@/services/api'
import { getSession } from '@/services/auth'
import { downloadTransactionLog, fetchTransactionLog } from '@/services/logs'
import { fetchMachineName } from '@/services/sales'
import type { TransactionLogStatus } from '@/types/logs'
import { hasAnyPackage } from '@/utils/access'

const props = defineProps<{
  /** Machine code from the URL, e.g. "VMENIG010". */
  machine: string
}>()

const route = useRoute()
const hasAccess = hasAnyPackage(getSession())

// Labels as TransactionStatusBadge shows them; "Gagal" also covers "failed" on the backend.
const STATUS_OPTIONS: { label: string; value: TransactionLogStatus | '' }[] = [
  { label: 'Semua Status', value: '' },
  { label: 'Dimulai', value: 'initiated' },
  { label: 'Menunggu', value: 'pending' },
  { label: 'Kedaluwarsa', value: 'expire' },
  { label: 'Gagal', value: 'failure' },
  { label: 'Ditolak', value: 'deny' },
  { label: 'Dibatalkan', value: 'cancel' },
  { label: 'Refund', value: 'refund' },
]

const queryText = (key: string) => (typeof route.query[key] === 'string' ? (route.query[key] as string) : '')
const queryStatus = STATUS_OPTIONS.find((o) => o.value && o.value === queryText('status'))?.value ?? ''
const status = ref<TransactionLogStatus | ''>(queryStatus)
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

const {
  rows,
  pagination,
  page,
  pageSize,
  loading,
  error,
  load,
} = usePagedList({
  fetch: (page, itemPerPage) =>
    fetchTransactionLog(props.machine, {
      page,
      itemPerPage,
      startDate: startDate.value,
      endDate: endDate.value,
      status: status.value || undefined,
    }),
  fallbackError: 'Gagal memuat log transaksi.',
  query: () => ({ status: status.value, startDate: startDate.value, endDate: endDate.value }),
  // Filters apply as soon as they change, like the other v2 pages (v1 had a "Terapkan" button).
  filters: [status, startDate, endDate],
  beforeLoad: () => {
    if (!rangeError.value) return true
    toast.value = rangeError.value
    return false
  },
})

onMounted(() => {
  if (!hasAccess) return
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
    await downloadTransactionLog(props.machine, {
      startDate: startDate.value,
      endDate: endDate.value,
      status: status.value || undefined,
    })
  } catch (err) {
    toast.value = err instanceof ApiError ? err.message : 'Gagal mengunduh log transaksi.'
  } finally {
    downloading.value = false
  }
}

const title = computed(() => `Log Transaksi ${machineName.value ?? props.machine}`)
const emptyText = computed(() =>
  hasFilters.value
    ? 'Tidak ada transaksi yang cocok dengan filter.'
    : 'Belum ada transaksi gagal atau tertunda di mesin ini.',
)
</script>

<template>
  <DashboardLayout :title="`Log Transaksi ${machine}`">
    <template #header>
      <PageHeader :title="title">
        <template v-if="hasAccess" #actions><BarDownloadButton :busy="downloading" @click="download" /></template>
        <template v-if="hasAccess" #mobile>
          <div data-tour="page-filters" class="flex flex-col gap-3">
            <LogFilterSelect v-model="status" label="Status" :options="STATUS_OPTIONS" />
            <div class="flex items-center justify-between gap-3">
              <DateRangeButton v-model:start-date="startDate" v-model:end-date="endDate" />
              <button v-if="hasFilters" type="button" class="min-h-11 shrink-0 px-1 text-sm font-bold text-action-hover focus-visible:outline-2 focus-visible:outline-action-hover" @click="resetFilters">Hapus Semua</button>
            </div>
          </div>
        </template>
        <div v-if="hasAccess" class="flex flex-wrap items-end gap-6 lg:flex-nowrap">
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

    <LogNotice
      v-if="!hasAccess"
      title="Halaman ini tersedia untuk akun berlangganan."
      message="Aktifkan paket Starter, Pro, atau Priority untuk melihat log transaksi."
    />
    <template v-else>
      <p class="-mt-4 text-sm text-ink">
        Transaksi yang tidak selesai dibayar: menunggu, kedaluwarsa, gagal, dibatalkan, atau di-refund.
      </p>
      <TransactionLogTable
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
