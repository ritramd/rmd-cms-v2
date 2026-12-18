<script setup lang="ts">
// Membership › Data Membership (v1 pages/membership/index.vue): member cards with add, edit, deactivate and
// Excel mass insert. dev / ops_sv can also browse and assign another client's members. Not in Figma; header
// and table follow the other list pages. Search by NFC runs on the backend (v1 filtered one page locally).
// v1's daily-limit dialog had no way to open it and is left out.
import { computed, onMounted, ref, shallowRef } from 'vue'
import { useRoute } from 'vue-router'
import PageHeader from '@/components/layout/PageHeader.vue'
import MemberFormModal from '@/components/membership/MemberFormModal.vue'
import MemberTable from '@/components/membership/MemberTable.vue'
import MemberUploadModal from '@/components/membership/MemberUploadModal.vue'
import LogFilterSelect from '@/components/log/LogFilterSelect.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppToast from '@/components/ui/AppToast.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import FloatingAddButton from '@/components/ui/FloatingAddButton.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { usePagedList } from '@/composables/usePagedList'
import { useReadOnly } from '@/composables/useReadOnly'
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
import type { ClientOption } from '@/types/user'

const route = useRoute()
const readOnly = useReadOnly()
const subRole = getSession()?.subRole ?? ''
/** v1 hasRequiredRole: may pick the client (it checked "ops-sv"; the sub role is spelled ops_sv). */
const canPickClient = ['dev', 'ops_sv'].some((role) => subRole.includes(role))

const queryText = (key: string) => (typeof route.query[key] === 'string' ? (route.query[key] as string) : '')
const search = ref(queryText('search'))
const clientId = ref(Number(queryText('client')) || 0)

const clients = shallowRef<ClientOption[]>([])
const success = ref<string | null>(null)
const failure = ref<string | null>(null)

const clientOptions = computed(() => [
  { label: 'Semua client', value: '' },
  ...clients.value.map((c) => ({ label: `${c.name} (${c.email})`, value: String(c.id) })),
])
const clientText = computed({
  get: () => (clientId.value ? String(clientId.value) : ''),
  set: (v: string) => (clientId.value = Number(v) || 0),
})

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
    fetchMembers({ page, itemPerPage, search: search.value.trim() || undefined, clientId: clientId.value || undefined }),
  fallbackError: 'Gagal memuat data member.',
  query: () => ({ search: search.value.trim(), client: clientId.value ? String(clientId.value) : undefined }),
  filters: [clientId],
  typed: [search],
})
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
        <template #mobile>
          <div data-tour="page-filters" class="flex flex-col gap-3">
            <LogFilterSelect v-if="clients.length" v-model="clientText" label="Client" :options="clientOptions" />
            <div v-if="!readOnly" class="grid grid-cols-2 gap-3">
              <AppButton icon="download" class="min-h-11 justify-center" @click="downloadTemplate">Template</AppButton>
              <AppButton class="min-h-11 justify-center" @click="uploadOpen = true">Mass Insert</AppButton>
            </div>
          </div>
        </template>
        <div class="flex flex-wrap items-end gap-4">
          <LogFilterSelect v-if="clients.length" v-model="clientText" label="Client" :options="clientOptions" />
          <div v-if="!readOnly" class="ml-auto flex flex-wrap items-center gap-3">
            <AppButton icon="download" @click="downloadTemplate">Template</AppButton>
            <AppButton @click="uploadOpen = true">Mass Insert</AppButton>
            <AppButton data-tour="page-action" variant="primary" icon="add" @click="openAdd">Tambah Member</AppButton>
          </div>
        </div>
      </PageHeader>
    </template>

    <MemberTable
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
      @edit="openEdit"
      @deactivate="askDeactivate"
    />

    <FloatingAddButton v-if="!readOnly" data-tour="page-action" label="Tambah Member" @click="openAdd" />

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
