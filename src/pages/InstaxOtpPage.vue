<script setup lang="ts">
// Client Custom › Fujifilm Instax › OTP Number (v1 pages/instax-otp-number/index.vue). Not in Figma; header
// and table follow the Log pages. Filters apply as they change (v1 had a "Terapkan" button).
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import InstaxOtpTable from '@/components/instax/InstaxOtpTable.vue'
import BarDownloadButton from '@/components/layout/BarDownloadButton.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import LogDownloadButton from '@/components/log/LogDownloadButton.vue'
import LogFilterSelect from '@/components/log/LogFilterSelect.vue'
import DateField from '@/components/sales/DateField.vue'
import DateRangeButton from '@/components/sales/DateRangeButton.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppToast from '@/components/ui/AppToast.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { usePagedList } from '@/composables/usePagedList'
import { ApiError } from '@/services/api'
import { downloadInstaxOtps, fetchInstaxOtps } from '@/services/instax'
import type { InstaxOtpFilter, InstaxRedeemedFilter } from '@/types/instax'

const route = useRoute()

const REDEEMED_OPTIONS: { label: string; value: InstaxRedeemedFilter }[] = [
  { label: 'Semua', value: '' },
  { label: 'Redeemed', value: '1' },
  { label: 'Belum Redeemed', value: '0' },
]

const queryText = (key: string) => (typeof route.query[key] === 'string' ? (route.query[key] as string) : '')
const startDate = ref(queryText('startDate'))
const endDate = ref(queryText('endDate'))
const redeemed = ref<InstaxRedeemedFilter>(
  queryText('redeemed') === '0' || queryText('redeemed') === '1' ? (queryText('redeemed') as InstaxRedeemedFilter) : '',
)
const search = ref(queryText('search'))

const toast = ref<string | null>(null)

const rangeError = computed(() =>
  startDate.value && endDate.value && endDate.value < startDate.value
    ? 'Tanggal awal tidak boleh setelah tanggal akhir.'
    : null,
)
const filter = computed<InstaxOtpFilter>(() => ({
  startDate: startDate.value || undefined,
  endDate: endDate.value || undefined,
  redeemed: redeemed.value,
  search: search.value.trim() || undefined,
}))
const hasFilters = computed(() => Boolean(startDate.value || endDate.value || redeemed.value || search.value.trim()))

const {
  rows,
  pagination,
  page,
  pageSize,
  loading,
  error,
  load,
} = usePagedList({
  fetch: (page, itemPerPage) => fetchInstaxOtps({ ...filter.value, page, itemPerPage }),
  fallbackError: 'Gagal memuat nomor OTP.',
  query: () => {
    const f = filter.value
    return { startDate: f.startDate, endDate: f.endDate, redeemed: f.redeemed, search: f.search }
  },
  filters: [startDate, endDate, redeemed],
  typed: [search],
  beforeLoad: () => {
    if (!rangeError.value) return true
    toast.value = rangeError.value
    return false
  },
})
onMounted(() => void load())

function resetFilters() {
  startDate.value = ''
  endDate.value = ''
  redeemed.value = ''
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
    await downloadInstaxOtps(filter.value)
  } catch (err) {
    toast.value = err instanceof ApiError ? err.message : 'Gagal mengunduh nomor OTP.'
  } finally {
    downloading.value = false
  }
}

const emptyText = computed(() =>
  hasFilters.value ? 'Tidak ada nomor OTP yang cocok dengan filter.' : 'Belum ada nomor OTP.',
)
</script>

<template>
  <DashboardLayout title="OTP Number">
    <template #header>
      <PageHeader v-model:search="search" title="Instax OTP Number" search-placeholder="Cari nomor HP…">
        <template #actions><BarDownloadButton :busy="downloading" @click="download" /></template>
        <template #mobile>
          <div data-tour="page-filters" class="flex flex-col gap-3">
            <LogFilterSelect v-model="redeemed" label="Status" :options="REDEEMED_OPTIONS" />
            <div class="flex items-center justify-between gap-3">
              <DateRangeButton v-model:start-date="startDate" v-model:end-date="endDate" />
              <button v-if="hasFilters" type="button" class="min-h-11 shrink-0 px-1 text-sm font-bold text-action-hover focus-visible:outline-2 focus-visible:outline-action-hover" @click="resetFilters">Hapus Semua</button>
            </div>
          </div>
        </template>
        <div class="flex flex-wrap items-end gap-6 xl:flex-nowrap">
          <div class="flex flex-wrap gap-6 sm:flex-nowrap">
            <DateField v-model="startDate" label="Tanggal Awal" :max="endDate || undefined" />
            <DateField v-model="endDate" label="Tanggal Akhir" :min="startDate || undefined" />
          </div>
          <LogFilterSelect v-model="redeemed" label="Status" :options="REDEEMED_OPTIONS" />
          <div class="ml-auto flex shrink-0 items-center gap-4">
            <AppButton v-if="hasFilters" icon="line-rotate-ccw" @click="resetFilters">Reset</AppButton>
            <LogDownloadButton :busy="downloading" @click="download" />
          </div>
        </div>
      </PageHeader>
    </template>

    <InstaxOtpTable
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

    <AppToast v-model="toast" variant="error" />
  </DashboardLayout>
</template>
