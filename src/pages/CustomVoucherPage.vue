<script setup lang="ts">
// Billing › Buat Voucher Subscription (v1 pages/billing-custom, "Tagihan Custom"): a negotiated price for a
// client's machines becomes a voucher the client redeems on the billing page. For the bvs sub role.
// Not in Figma. List prices use the backend's current package prices (utils/selfBilling).
import { onMounted, ref, shallowRef, watch } from 'vue'
import CustomVoucherForm from '@/components/billing/CustomVoucherForm.vue'
import CustomVoucherTable from '@/components/billing/CustomVoucherTable.vue'
import AppToast from '@/components/ui/AppToast.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ApiError } from '@/services/api'
import { fetchCustomVouchers } from '@/services/billing'
import { fetchMineClients } from '@/services/salesVoucher'
import type { CustomVoucherRecord } from '@/types/billing'
import type { Pagination } from '@/types/product'
import type { MineClient } from '@/types/salesVoucher'

const clients = shallowRef<MineClient[]>([])
const rows = shallowRef<CustomVoucherRecord[]>([])
const pagination = ref<Pagination>({ page: 1, itemPerPage: 10, totalItem: 0, totalPage: 1 })
const page = ref(1)
const pageSize = ref(10)
const loading = ref(true)
const error = ref<string | null>(null)
const success = ref<string | null>(null)
const failure = ref<string | null>(null)

let requestId = 0
async function load() {
  const id = ++requestId
  loading.value = true
  error.value = null
  try {
    const result = await fetchCustomVouchers({ page: page.value, itemPerPage: pageSize.value })
    if (id !== requestId) return
    rows.value = result.data
    pagination.value = result.pagination
  } catch (err) {
    if (id !== requestId) return
    error.value = err instanceof ApiError ? err.message : 'Gagal memuat riwayat tagihan custom.'
  } finally {
    if (id === requestId) loading.value = false
  }
}

watch(page, () => void load())
watch(pageSize, () => {
  if (page.value === 1) void load()
  else page.value = 1
})
onMounted(() => {
  void load()
  fetchMineClients()
    .then((list) => (clients.value = list))
    .catch((err) => (failure.value = err instanceof ApiError ? err.message : 'Gagal memuat daftar client.'))
})

function onCreated(code: string | null) {
  success.value = code ? `Voucher ${code} berhasil dibuat.` : 'Voucher berhasil dibuat.'
  if (page.value === 1) void load()
  else page.value = 1
}
</script>

<template>
  <DashboardLayout title="Buat Voucher Subscription" subtitle="Tagihan custom untuk mesin client, dibayar dengan voucher.">
    <div class="grid items-start gap-6 2xl:grid-cols-[minmax(0,32rem)_1fr]">
      <CustomVoucherForm data-tour="page-action" :clients="clients" @created="onCreated" @failed="failure = $event" />
      <CustomVoucherTable
        data-tour="page-content"
        v-model:page="page"
        v-model:page-size="pageSize"
        :rows="rows"
        :total="pagination.totalItem"
        :total-pages="pagination.totalPage"
        :loading="loading"
        :error="error"
        @retry="load"
      />
    </div>

    <AppToast v-model="success" variant="success" />
    <AppToast v-model="failure" variant="error" />
  </DashboardLayout>
</template>
