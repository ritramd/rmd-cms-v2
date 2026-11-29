<script setup lang="ts">
// Membership › Data Membership (v1 pages/membership/index.vue): member cards with add, edit, deactivate and
// Excel mass insert. dev / ops_sv can also browse and assign another client's members. Not in Figma; header
// and table follow the other list pages. Search by NFC runs on the backend (v1 filtered one page locally).
// v1's daily-limit dialog had no way to open it and is left out.
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHeader from '@/components/layout/PageHeader.vue'
import MemberFormModal from '@/components/membership/MemberFormModal.vue'
import MemberTable from '@/components/membership/MemberTable.vue'
import MemberUploadModal from '@/components/membership/MemberUploadModal.vue'
import { fieldClass, fieldLabelClass, fieldStateClass } from '@/components/products/formStyles'
import AppButton from '@/components/ui/AppButton.vue'
import AppToast from '@/components/ui/AppToast.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ApiError } from '@/services/api'
import { getSession } from '@/services/auth'
import {
  addMember,
  deactivateMember,
  downloadMemberTemplate,
  fetchMembers,
  resolveMemberOwner,
  updateMember,
  uploadMembers,
} from '@/services/membership'
import { fetchClientOptions } from '@/services/user'
import type { Member, MemberFormValues } from '@/types/membership'
import type { Pagination } from '@/types/product'
import type { ClientOption } from '@/types/user'

const route = useRoute()
const router = useRouter()
const subRole = getSession()?.subRole ?? ''
/** v1 hasRequiredRole: may pick the client (it checked "ops-sv"; the sub role is spelled ops_sv). */
const canPickClient = ['dev', 'ops_sv'].some((role) => subRole.includes(role))

const queryText = (key: string) => (typeof route.query[key] === 'string' ? (route.query[key] as string) : '')
const search = ref(queryText('search'))
const clientId = ref(Number(queryText('client')) || 0)
const page = ref(Number(queryText('page')) || 1)
const pageSize = ref(Number(queryText('itemPerPage')) || 10)

const rows = shallowRef<Member[]>([])
const clients = shallowRef<ClientOption[]>([])
const pagination = ref<Pagination>({ page: 1, itemPerPage: 10, totalItem: 0, totalPage: 1 })
const loading = ref(true)
const error = ref<string | null>(null)
const success = ref<string | null>(null)
const failure = ref<string | null>(null)

function syncQuery() {
  const query: Record<string, string> = {}
  if (search.value.trim()) query.search = search.value.trim()
  if (clientId.value) query.client = String(clientId.value)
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
    const result = await fetchMembers({
      page: page.value,
      itemPerPage: pageSize.value,
      search: search.value.trim() || undefined,
      clientId: clientId.value || undefined,
    })
    if (id !== requestId) return // a newer request superseded this one
    rows.value = result.data
    pagination.value = result.pagination
  } catch (err) {
    if (id !== requestId) return
    error.value = err instanceof ApiError ? err.message : 'Gagal memuat data member.'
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
watch([clientId, pageSize], reloadFromFirstPage)
watch(page, () => void load())
onMounted(() => {
  void load()
  if (canPickClient) {
    fetchClientOptions()
      .then((list) => (clients.value = list))
      .catch(() => (clients.value = [])) // the pickers just stay hidden
  }
})

// Add / edit
const formOpen = ref(false)
const editing = ref<Member | null>(null)
const formInitial = computed<MemberFormValues | null>(() =>
  editing.value
    ? {
        nomor_nfc: editing.value.nomor_nfc ?? '',
        nik: editing.value.nik ?? '',
        nama: editing.value.nama ?? '',
        limit: editing.value.limit,
        sisa: editing.value.sisa,
        keterangan: editing.value.keterangan ?? '',
        ownerId: 0,
      }
    : null,
)
const formBusy = ref(false)
const formError = ref<string | null>(null)

function openAdd() {
  editing.value = null
  formError.value = null
  formOpen.value = true
}
function openEdit(member: Member) {
  editing.value = member
  formError.value = null
  formOpen.value = true
}

async function saveMember(values: MemberFormValues) {
  formBusy.value = true
  formError.value = null
  // Editing keeps the current owner unless another client is picked (v1 "Pemilik Saat Ini").
  const owner = values.ownerId || (editing.value?.user_id ?? 0)
  const payload = {
    nomor_nfc: values.nomor_nfc || null,
    nik: values.nik.trim() || null,
    nama: values.nama.trim() || null,
    limit: values.limit,
    sisa: values.sisa,
    keterangan: values.keterangan.trim() || null,
    user_id: resolveMemberOwner(owner),
  }
  try {
    if (editing.value) await updateMember(editing.value.id, payload)
    else await addMember(payload)
    formOpen.value = false
    success.value = editing.value ? 'Data member berhasil diperbarui.' : 'Member berhasil ditambahkan.'
    void load()
  } catch (err) {
    formError.value =
      err instanceof ApiError && err.status === 409
        ? 'Nomor NFC sudah terdaftar untuk akun ini.'
        : err instanceof ApiError
          ? err.message
          : 'Gagal menyimpan member.'
  } finally {
    formBusy.value = false
  }
}

// Deactivate
const deactivating = ref<Member | null>(null)
const deactivateBusy = ref(false)
const deactivateError = ref<string | null>(null)

function askDeactivate(member: Member) {
  deactivating.value = member
  deactivateError.value = null
}
async function confirmDeactivate() {
  if (!deactivating.value) return
  deactivateBusy.value = true
  deactivateError.value = null
  try {
    await deactivateMember(deactivating.value.id)
    deactivating.value = null
    success.value = 'Member berhasil dinonaktifkan.'
    void load()
  } catch (err) {
    deactivateError.value = err instanceof ApiError ? err.message : 'Gagal menonaktifkan member.'
  } finally {
    deactivateBusy.value = false
  }
}

// Mass insert
const uploadOpen = ref(false)
const uploadBusy = ref(false)
const uploadError = ref<string | null>(null)

async function upload(file: File, ownerId: number) {
  uploadBusy.value = true
  uploadError.value = null
  try {
    const s = await uploadMembers(file, resolveMemberOwner(ownerId))
    uploadOpen.value = false
    success.value = `Upload selesai. Ditambah: ${s.inserted}, diperbarui: ${s.updated}, dilewati: ${s.skipped}.`
    void load()
  } catch (err) {
    uploadError.value = err instanceof ApiError ? err.message : 'Gagal memproses file membership.'
  } finally {
    uploadBusy.value = false
  }
}

async function downloadTemplate() {
  try {
    await downloadMemberTemplate()
  } catch (err) {
    failure.value = err instanceof ApiError ? err.message : 'Gagal mengunduh template.'
  }
}

const emptyText = computed(() =>
  search.value.trim() ? 'Tidak ada member dengan nomor NFC itu.' : 'Belum ada member.',
)
</script>

<template>
  <DashboardLayout title="Data Membership">
    <template #header>
      <PageHeader v-model:search="search" title="Data Membership" search-placeholder="Cari nomor NFC…">
        <div class="flex flex-wrap items-end gap-4">
          <label v-if="clients.length" class="flex min-w-64 flex-col gap-1">
            <span :class="fieldLabelClass">Client</span>
            <select v-model="clientId" :class="[fieldClass, fieldStateClass(false), 'h-10 text-sm']">
              <option :value="0">Semua client</option>
              <option v-for="c in clients" :key="c.id" :value="c.id">{{ c.name }} ({{ c.email }})</option>
            </select>
          </label>
          <div class="ml-auto flex flex-wrap items-center gap-3">
            <AppButton icon="download" @click="downloadTemplate">Template</AppButton>
            <AppButton @click="uploadOpen = true">Mass Insert</AppButton>
            <AppButton variant="primary" icon="add" @click="openAdd">Tambah Member</AppButton>
          </div>
        </div>
      </PageHeader>
    </template>

    <MemberTable
      v-model:page="page"
      v-model:page-size="pageSize"
      :rows="rows"
      :total="pagination.totalItem"
      :total-pages="pagination.totalPage"
      :loading="loading"
      :error="error"
      :empty-text="emptyText"
      @retry="load"
      @edit="openEdit"
      @deactivate="askDeactivate"
    />

    <MemberFormModal
      :open="formOpen"
      :initial="formInitial"
      :clients="clients"
      :submitting="formBusy"
      :error="formError"
      @close="formOpen = false"
      @submit="saveMember"
    />
    <MemberUploadModal
      :open="uploadOpen"
      :clients="clients"
      :submitting="uploadBusy"
      :error="uploadError"
      @close="uploadOpen = false"
      @submit="upload"
      @template="downloadTemplate"
    />
    <ConfirmDialog
      :open="deactivating !== null"
      title="Nonaktifkan member?"
      :message="`Kartu ${deactivating?.nomor_nfc ?? ''} akan dinonaktifkan. Datanya tidak dihapus permanen.`"
      confirm-label="Ya, Nonaktifkan"
      :busy="deactivateBusy"
      :error="deactivateError"
      @confirm="confirmDeactivate"
      @close="deactivating = null"
    />

    <AppToast v-model="success" variant="success" />
    <AppToast v-model="failure" variant="error" />
  </DashboardLayout>
</template>
