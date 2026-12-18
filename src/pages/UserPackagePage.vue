<script setup lang="ts">
// Admin › User Package Management (v1 pages/user-package-management, dev only): every user's package, sub
// roles, parent and subscription end, with edit and delete. Not in Figma.
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import PackageUserModal from '@/components/admin/PackageUserModal.vue'
import PackageUserTable from '@/components/admin/PackageUserTable.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import AppToast from '@/components/ui/AppToast.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import FilterTabs from '@/components/ui/FilterTabs.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { fetchPackageUsers } from '@/services/admin'
import { ApiError } from '@/services/api'
import { deleteUserById, updateUserPackage } from '@/services/user'
import type { PackageUser } from '@/types/admin'
import type { FilterTab } from '@/types/ui'
import type { UpdateUserPackagePayload } from '@/types/user'
import { parseSubRoles } from '@/utils/userPackage'

type RoleFilter = '' | 'undefined' | 'defined'

const users = shallowRef<PackageUser[]>([])
const search = ref('')
const roleFilter = ref<RoleFilter>('')
const page = ref(1)
const pageSize = ref(10)
const loading = ref(true)
const error = ref<string | null>(null)
const success = ref<string | null>(null)

async function load() {
  loading.value = true
  error.value = null
  try {
    users.value = await fetchPackageUsers()
  } catch (err) {
    error.value = err instanceof ApiError ? err.message : 'Gagal memuat data user.'
  } finally {
    loading.value = false
  }
}
onMounted(load)

const names = computed(() => new Map(users.value.map((u) => [u.id, u.name])))
const parentIds = computed(() => new Set(users.value.map((u) => u.parent_id).filter((id): id is number => !!id)))
/** Parents: users with sub accounts, or main clients. */
const parents = computed(() =>
  users.value.filter((u) => parentIds.value.has(u.id) || parseSubRoles(u.sub_role).includes('main-client')),
)
const counts = computed(() => {
  const defined = users.value.filter((u) => parseSubRoles(u.sub_role).length).length
  return { '': users.value.length, defined, undefined: users.value.length - defined }
})
// Parents first, each followed by its sub accounts (v1's tree, flattened).
const ordered = computed(() => {
  const byParent = new Map<number, PackageUser[]>()
  for (const u of users.value) {
    const key = u.parent_id ?? 0
    byParent.set(key, [...(byParent.get(key) ?? []), u])
  }
  const tops = users.value.filter((u) => !u.parent_id || u.parent_id === 1 || !names.value.has(u.parent_id))
  const seen = new Set<number>()
  const result: PackageUser[] = []
  const add = (u: PackageUser) => {
    if (seen.has(u.id)) return
    seen.add(u.id)
    result.push(u)
  }
  for (const top of tops) {
    add(top)
    // parent_id 1 marks a main account, not a child of user 1.
    if (top.id !== 1) (byParent.get(top.id) ?? []).forEach(add)
  }
  users.value.forEach(add) // deeper levels keep their place at the end
  return result
})
const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  return ordered.value.filter((u) => {
    const roles = parseSubRoles(u.sub_role)
    if (roleFilter.value === 'defined' && !roles.length) return false
    if (roleFilter.value === 'undefined' && roles.length) return false
    return !q || [u.name, u.email, u.package, roles.join(' ')].some((t) => t?.toLowerCase().includes(q))
  })
})
watch([search, roleFilter, pageSize], () => (page.value = 1))

const FILTERS: { value: RoleFilter; label: string }[] = [
  { value: '', label: 'Semua' },
  { value: 'undefined', label: 'Role belum diatur' },
  { value: 'defined', label: 'Role sudah diatur' },
]

// Phones: the same filters as FilterTabs pills.
const roleTabs = computed<FilterTab[]>(() => FILTERS.map((f) => ({ id: f.value, label: f.label, count: counts.value[f.value] })))
const roleTab = computed({
  get: (): string => roleFilter.value,
  set: (id: string) => (roleFilter.value = FILTERS.find((f) => f.value === id)?.value ?? ''),
})

// Edit
const editing = ref<PackageUser | null>(null)
const editBusy = ref(false)
const editError = ref<string | null>(null)
function openEdit(u: PackageUser) {
  editing.value = u
  editError.value = null
}
async function save(payload: UpdateUserPackagePayload) {
  if (!editing.value) return
  const target = editing.value
  editBusy.value = true
  editError.value = null
  try {
    await updateUserPackage(target.id, payload)
    editing.value = null
    success.value = `${target.name} berhasil diperbarui.`
    void load()
  } catch (err) {
    editError.value = err instanceof ApiError ? err.message : 'Gagal memperbarui user.'
  } finally {
    editBusy.value = false
  }
}

// Delete
const removing = ref<PackageUser | null>(null)
const removeBusy = ref(false)
const removeError = ref<string | null>(null)
function askRemove(u: PackageUser) {
  removing.value = u
  removeError.value = null
}
async function confirmRemove() {
  if (!removing.value) return
  const target = removing.value
  removeBusy.value = true
  removeError.value = null
  try {
    await deleteUserById(target.id)
    users.value = users.value.filter((u) => u.id !== target.id)
    removing.value = null
    success.value = `${target.name} dihapus.`
  } catch (err) {
    removeError.value = err instanceof ApiError ? err.message : 'Gagal menghapus user.'
  } finally {
    removeBusy.value = false
  }
}

const emptyText = computed(() =>
  search.value.trim() || roleFilter.value ? 'Tidak ada user yang cocok.' : 'Belum ada user.',
)
</script>

<template>
  <DashboardLayout title="User Package Management">
    <template #header>
      <PageHeader v-model:search="search" title="User Package Management" mobile-title="User Package" search-placeholder="Cari nama, email, paket, role…">
        <template #mobile>
          <FilterTabs v-model="roleTab" data-tour="page-filters" label="Filter sub role" :items="roleTabs" />
        </template>
        <div role="group" aria-label="Sub role" class="flex flex-wrap gap-2">
          <button
            v-for="f in FILTERS"
            :key="f.value"
            type="button"
            :aria-pressed="roleFilter === f.value"
            class="rounded-xl px-4 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover"
            :class="roleFilter === f.value ? 'bg-action font-bold text-white' : 'bg-surface-muted font-medium text-ink hover:bg-canvas'"
            @click="roleFilter = f.value"
          >
            {{ f.label }} · {{ counts[f.value] }}
          </button>
        </div>
      </PageHeader>
    </template>

    <PackageUserTable
      data-tour="page-content"
      v-model:page="page"
      v-model:page-size="pageSize"
      :users="filtered"
      :names="names"
      :loading="loading"
      :error="error"
      :empty-text="emptyText"
      @retry="load"
      @edit="openEdit"
      @remove="askRemove"
    />

    <PackageUserModal
      :user="editing"
      :parents="parents"
      :is-parent="editing ? parentIds.has(editing.id) : false"
      :submitting="editBusy"
      :error="editError"
      @close="editing = null"
      @submit="save"
    />
    <ConfirmDialog
      :open="removing !== null"
      title="Hapus user?"
      :message="`User ${removing?.name ?? ''} (${removing?.email ?? ''}) akan dihapus.`"
      :busy="removeBusy"
      :error="removeError"
      @confirm="confirmRemove"
      @close="removing = null"
    />
    <AppToast v-model="success" variant="success" />
  </DashboardLayout>
</template>
