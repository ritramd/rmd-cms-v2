<script setup lang="ts">
// Admin › Lihat Product Owner Management (v1 pages/product/owner-management): who owns each product, with
// owner / price / SKU edits and delete. dev can switch to another client's products. Not in Figma.
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import ProductOwnerModal from '@/components/products/ProductOwnerModal.vue'
import ProductOwnerTable from '@/components/products/ProductOwnerTable.vue'
import LogFilterSelect from '@/components/log/LogFilterSelect.vue'
import AppToast from '@/components/ui/AppToast.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ApiError } from '@/services/api'
import { getSession } from '@/services/auth'
import { deleteClientProduct, fetchClientProducts, updateProductOwner } from '@/services/products'
import { fetchClientOptions } from '@/services/user'
import type { ProductOwnerPayload, ProductRecord } from '@/types/product'
import type { ClientOption } from '@/types/user'

const isDev = (getSession()?.subRole ?? '').includes('dev')

const products = shallowRef<ProductRecord[]>([])
const clients = shallowRef<ClientOption[]>([])
const clientId = ref(0)
const search = ref('')
const page = ref(1)
const pageSize = ref(10)
const loading = ref(true)
const error = ref<string | null>(null)
const success = ref<string | null>(null)

const clientOptions = computed(() => [
  { label: 'Akun saya', value: '' },
  ...clients.value.map((c) => ({ label: `${c.name} (${c.email})`, value: String(c.id) })),
])
const clientText = computed({
  get: () => (clientId.value ? String(clientId.value) : ''),
  set: (v: string) => (clientId.value = Number(v) || 0),
})
const ownerNames = computed(() => new Map(clients.value.map((c) => [String(c.id), c.name])))
const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return products.value
  return products.value.filter((p) => [p.name, p.display_name, p.sku].some((t) => t?.toLowerCase().includes(q)))
})

let requestId = 0
async function load() {
  const id = ++requestId
  loading.value = true
  error.value = null
  try {
    const list = await fetchClientProducts(clientId.value || undefined)
    if (id !== requestId) return
    products.value = list
  } catch (err) {
    if (id !== requestId) return
    error.value = err instanceof ApiError ? err.message : 'Gagal memuat produk.'
  } finally {
    if (id === requestId) loading.value = false
  }
}

watch(clientId, () => {
  page.value = 1
  void load()
})
watch([search, pageSize], () => (page.value = 1))
onMounted(() => {
  void load()
  if (isDev) {
    fetchClientOptions()
      .then((list) => (clients.value = list))
      .catch(() => (clients.value = []))
  }
})

// Edit
const editing = ref<ProductRecord | null>(null)
const editBusy = ref(false)
const editError = ref<string | null>(null)
function openEdit(p: ProductRecord) {
  editing.value = p
  editError.value = null
}
async function save(payload: ProductOwnerPayload) {
  const before = editing.value
  editBusy.value = true
  editError.value = null
  try {
    await updateProductOwner(payload)
    const ownerChanged = String(before?.ownership ?? '') !== String(payload.ownership ?? '')
    // v1: a product moved to another owner leaves this list; otherwise the row shows the new values.
    products.value = ownerChanged
      ? products.value.filter((p) => p.id !== payload.id)
      : products.value.map((p) => (p.id === payload.id ? { ...p, price: payload.price, sku: payload.sku } : p))
    editing.value = null
    success.value = 'Produk berhasil diperbarui.'
  } catch (err) {
    editError.value = err instanceof ApiError ? err.message : 'Gagal memperbarui produk.'
  } finally {
    editBusy.value = false
  }
}

// Delete
const removing = ref<ProductRecord | null>(null)
const removeBusy = ref(false)
const removeError = ref<string | null>(null)
function askRemove(p: ProductRecord) {
  removing.value = p
  removeError.value = null
}
async function confirmRemove() {
  if (!removing.value) return
  const target = removing.value
  removeBusy.value = true
  removeError.value = null
  try {
    await deleteClientProduct(target.id)
    products.value = products.value.filter((p) => p.id !== target.id)
    removing.value = null
    success.value = 'Produk berhasil dihapus.'
  } catch (err) {
    removeError.value = err instanceof ApiError ? err.message : 'Gagal menghapus produk.'
  } finally {
    removeBusy.value = false
  }
}

const emptyText = computed(() => (search.value.trim() ? 'Tidak ada produk yang cocok.' : 'Belum ada produk.'))
</script>

<template>
  <DashboardLayout title="Product Owner Management">
    <template #header>
      <PageHeader v-model:search="search" title="Product Owner Management" search-placeholder="Cari produk atau SKU…">
        <div v-if="clients.length" class="flex flex-wrap items-end gap-6">
          <LogFilterSelect v-model="clientText" label="Client" :options="clientOptions" />
        </div>
      </PageHeader>
    </template>

    <ProductOwnerTable
      data-tour="page-content"
      v-model:page="page"
      v-model:page-size="pageSize"
      :products="filtered"
      :owner-names="ownerNames"
      :loading="loading"
      :error="error"
      :empty-text="emptyText"
      @retry="load"
      @edit="openEdit"
      @remove="askRemove"
    />

    <ProductOwnerModal
      :product="editing"
      :clients="clients"
      :submitting="editBusy"
      :error="editError"
      @close="editing = null"
      @submit="save"
    />
    <ConfirmDialog
      :open="removing !== null"
      title="Hapus produk?"
      :message="`${removing?.display_name ?? removing?.name ?? 'Produk ini'} akan dihapus.`"
      :busy="removeBusy"
      :error="removeError"
      @confirm="confirmRemove"
      @close="removing = null"
    />

    <AppToast v-model="success" variant="success" />
  </DashboardLayout>
</template>
