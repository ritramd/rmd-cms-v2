<script setup lang="ts">
// Client Custom › Fujifilm Instax › OTP Number (v1 pages/instax-otp-number/index.vue). Not in Figma; header
// and table follow the Log pages. Filters apply as they change (v1 had a "Terapkan" button).
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import InstaxOtpTable from '@/components/instax/InstaxOtpTable.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import LogDownloadButton from '@/components/log/LogDownloadButton.vue'
import LogFilterSelect from '@/components/log/LogFilterSelect.vue'
import DateField from '@/components/sales/DateField.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppToast from '@/components/ui/AppToast.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ApiError } from '@/services/api'
import { downloadInstaxOtps, fetchInstaxOtps } from '@/services/instax'
import type { InstaxOtp, InstaxOtpFilter, InstaxRedeemedFilter } from '@/types/instax'
import type { Pagination } from '@/types/product'

const route = useRoute()
const router = useRouter()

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
const page = ref(Number(queryText('page')) || 1)
const pageSize = ref(Number(queryText('itemPerPage')) || 10)

const rows = shallowRef<InstaxOtp[]>([])
const pagination = ref<Pagination>({ page: 1, itemPerPage: 10, totalItem: 0, totalPage: 1 })
const loading = ref(true)
const error = ref<string | null>(null)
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

function syncQuery() {
  const query: Record<string, string> = {}
  const f = filter.value
  if (f.startDate) query.startDate = f.startDate
  if (f.endDate) query.endDate = f.endDate
  if (f.redeemed) query.redeemed = f.redeemed
  if (f.search) query.search = f.search
  if (page.value !== 1) query.page = String(page.value)
  if (pageSize.value !== 10) query.itemPerPage = String(pageSize.value)
  void router.replace({ query })
}

let requestId = 0
async function load() {
  if (rangeError.value) {
    toast.value = rangeError.value
    return
  }
  const id = ++requestId
  loading.value = true
  error.value = null
  syncQuery()
  try {
    const result = await fetchInstaxOtps({ ...filter.value, page: page.value, itemPerPage: pageSize.value })
    if (id !== requestId) return // a newer request superseded this one
    rows.value = result.data
    pagination.value = result.pagination
  } catch (err) {
    if (id !== requestId) return
    error.value = err instanceof ApiError ? err.message : 'Gagal memuat nomor OTP.'
  } finally {
    if (id === requestId) loading.value = false
  }
}

function reloadFromFirstPage() {
  if (page.value === 1) void load()
  else page.value = 1
}

watch([startDate, endDate, redeemed, pageSize], reloadFromFirstPage)
let searchTimer: ReturnType<typeof setTimeout> | undefined
watch(search, () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(reloadFromFirstPage, 300)
})
watch(page, () => void load())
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
