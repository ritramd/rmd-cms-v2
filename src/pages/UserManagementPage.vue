<script setup lang="ts">
// Figma: "8.1-D-User Management" (1097:28128)
// Mirrored from legacy rmd-cms (pages/users/index.vue).
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import HeaderSearchField from '@/components/layout/HeaderSearchField.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppToast from '@/components/ui/AppToast.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import EntriesFooter from '@/components/ui/EntriesFooter.vue'
import EntriesSelect from '@/components/ui/EntriesSelect.vue'
import FilterTabs from '@/components/ui/FilterTabs.vue'
import FloatingAddButton from '@/components/ui/FloatingAddButton.vue'
import AddUserModal from '@/components/users/AddUserModal.vue'
import DeleteUserModal from '@/components/users/DeleteUserModal.vue'
import EditUserModal from '@/components/users/EditUserModal.vue'
import UserCards from '@/components/users/UserCards.vue'
import UserTable from '@/components/users/UserTable.vue'
import UserVendingListModal from '@/components/users/UserVendingListModal.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ApiError } from '@/services/api'
import { getSession } from '@/services/auth'
import {
  assignVendingsToUser,
  createUser,
  deleteUserById,
  fetchListParent,
  fetchUsersAndVendings,
  fetchYourVendings,
  setUserReadOnly,
  updateUserPackage,
} from '@/services/user'
import type { FilterTab } from '@/types/ui'
import type {
  AddUserPayload,
  ListParent,
  SortDir,
  UserAndVending,
  UserSortField,
  YourVending,
} from '@/types/user'
import { isDevRole } from '@/utils/access'

const route = useRoute()
const router = useRouter()

// Reactive state
const users = shallowRef<UserAndVending[]>([])
const yourVendings = shallowRef<YourVending[]>([])
const listParent = shallowRef<ListParent[]>([])
const loading = ref(true)
const loadError = ref<string | null>(null)
const isSubmitting = ref(false)

// Query params & filter state
const searchQuery = ref((route.query.search as string) || '')
const pageSize = ref(Number(route.query.itemPerPage) || 10)
const page = ref(Number(route.query.page) || 1)
const sortField = ref<UserSortField | null>((route.query.sortField as UserSortField) || null)
const sortDir = ref<SortDir | null>((route.query.sortDir as SortDir) || null)

// Modals state
const showAddUserModal = ref(false)
const showEditUserModal = ref(false)
const showDeleteUserModal = ref(false)
const showVendingListModal = ref(false)

const selectedUser = ref<UserAndVending | null>(null)
const userToDelete = ref<UserAndVending | null>(null)
const userForVendings = ref<UserAndVending | null>(null)

// Toasts
const successMessage = ref<string | null>(null)
const errorMessage = ref<string | null>(null)
/** Phones: a failed save shows in the open sheet, which covers the toast. */
const sheetError = ref<string | null>(null)

const session = getSession()
const isInternalUser = computed(() => {
  const subRole = session?.subRole || ''
  return subRole.includes('ops') || subRole.includes('dev')
})

// Synchronize URL query params
function syncQueryParams() {
  const query: Record<string, string> = {}
  if (searchQuery.value) query.search = searchQuery.value
  if (page.value > 1) query.page = String(page.value)
  if (pageSize.value !== 10) query.itemPerPage = String(pageSize.value)
  if (sortField.value) query.sortField = sortField.value
  if (sortDir.value) query.sortDir = sortDir.value

  void router.replace({ query })
}

watch([searchQuery, page, pageSize, sortField, sortDir], () => {
  syncQueryParams()
})

// Users, your machines (for the pickers and the sub-user quota) and, for Dev/Ops, the parent accounts.
let fetchId = 0
async function loadData() {
  const id = ++fetchId
  loading.value = true
  loadError.value = null
  try {
    const [userData, vendingsData, parentsData] = await Promise.all([
      fetchUsersAndVendings(),
      fetchYourVendings(),
      isInternalUser.value ? fetchListParent() : Promise.resolve([]),
    ])
    if (id !== fetchId) return
    users.value = userData
    yourVendings.value = vendingsData
    listParent.value = parentsData
    // The page in the address may lie past the end.
    if (page.value > totalPages.value) page.value = totalPages.value
  } catch (err) {
    if (id !== fetchId) return
    loadError.value = err instanceof ApiError ? err.message : 'Gagal memuat daftar user.'
  } finally {
    if (id === fetchId) loading.value = false
  }
}

onMounted(() => {
  void loadData()
})

// Quota check logic matching legacy rmd-cms (handleAddUser in pages/users/index.vue)
function checkAddUserQuota(): { allowed: boolean; message?: string } {
  const pkg = session?.package ?? ''

  if (pkg !== 'Priority') {
    const limitPro = yourVendings.value.length * 2
    if (pkg === 'Pro' && users.value.length >= limitPro) {
      return {
        allowed: false,
        message: `Kuota pengguna untuk paket ini maksimal ${limitPro}. Upgrade ke paket Priority untuk menambah sub-user.`,
      }
    } else if (pkg === 'Starter') {
      return {
        allowed: false,
        message: 'Upgrade ke paket Pro atau Priority untuk menambah sub-user.',
      }
    } else if (pkg !== 'Pro') {
      if (users.value.length >= yourVendings.value.length) {
        return {
          allowed: false,
          message: `Kuota pengguna untuk paket ini maksimal ${yourVendings.value.length}. Upgrade ke paket Priority untuk menambah sub-user.`,
        }
      }
    }
  }

  return { allowed: true }
}

function onOpenAddUser() {
  // The quota is counted from the loaded users and machines.
  if (loading.value || loadError.value) {
    errorMessage.value = loadError.value ? 'Muat ulang daftar user dulu sebelum menambah user.' : 'Daftar user masih dimuat.'
    return
  }
  const quota = checkAddUserQuota()
  if (!quota.allowed) {
    errorMessage.value = quota.message ?? 'Tidak dapat menambah sub-user.'
    return
  }
  sheetError.value = null
  showAddUserModal.value = true
}

function onOpenEditUser(user: UserAndVending) {
  selectedUser.value = user
  sheetError.value = null
  showEditUserModal.value = true
}

function onOpenDeleteUser(user: UserAndVending) {
  userToDelete.value = user
  sheetError.value = null
  showDeleteUserModal.value = true
}

function onShowVendings(user: UserAndVending) {
  userForVendings.value = user
  showVendingListModal.value = true
}

function handleToggleSort(field: UserSortField) {
  if (sortField.value !== field) {
    sortField.value = field
    sortDir.value = 'asc'
  } else if (sortDir.value === 'asc') {
    sortDir.value = 'desc'
  } else {
    sortField.value = null
    sortDir.value = null
  }
  page.value = 1
}

// Filtered and sorted data
const filteredUsers = computed(() => {
  let list = users.value
  const q = searchQuery.value.trim().toLowerCase()

  if (q) {
    list = list.filter(
      (u) =>
        u.userName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.roleName.toLowerCase().includes(q) ||
        (u.category && u.category.toLowerCase().includes(q)),
    )
  }

  if (sortField.value && sortDir.value) {
    const field = sortField.value
    const dir = sortDir.value === 'asc' ? 1 : -1
    list = [...list].sort((a, b) => {
      if (field === 'totalCount') {
        return (a.totalCount - b.totalCount) * dir
      }
      if (field === 'lastUpdate') {
        return (new Date(a.lastUpdate).getTime() - new Date(b.lastUpdate).getTime()) * dir
      }
      const valA = String(a[field] ?? '').toLowerCase()
      const valB = String(b[field] ?? '').toLowerCase()
      return valA.localeCompare(valB) * dir
    })
  }

  return list
})

// Phones: packages as chips over the list (Figma mobile 1097:74037). Wider screens have no chips, so nothing is hidden there.
const { isMobile } = useBreakpoint()
const PACKAGES = ['Starter', 'Pro', 'Priority']
const packageTab = ref('all')
const packageTabs = computed<FilterTab[]>(() => {
  const countOf = (name: string) => filteredUsers.value.filter((u) => u.roleName === name).length
  return [
    { id: 'all', label: 'Semua', count: filteredUsers.value.length },
    ...PACKAGES.filter((name) => users.value.some((u) => u.roleName === name)).map((name) => ({
      id: name,
      label: name,
      count: countOf(name),
    })),
  ]
})
// The last user of the chosen package was changed or deleted: its chip is gone.
watch(packageTabs, (tabs) => {
  if (!tabs.some((tab) => tab.id === packageTab.value)) packageTab.value = 'all'
})
const shownUsers = computed(() =>
  isMobile.value && packageTab.value !== 'all'
    ? filteredUsers.value.filter((u) => u.roleName === packageTab.value)
    : filteredUsers.value,
)

// Pagination
const totalEntries = computed(() => shownUsers.value.length)
const totalPages = computed(() => Math.max(1, Math.ceil(totalEntries.value / pageSize.value)))

const paginatedUsers = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return shownUsers.value.slice(start, start + pageSize.value)
})

// Reset to page 1 on search change
watch([searchQuery, packageTab], () => {
  page.value = 1
})
watch(totalPages, (last) => {
  if (!loading.value && page.value > last) page.value = last
})

function failMessage(err: unknown, fallback: string): string {
  return err instanceof ApiError ? err.message : fallback
}

function reportFailure(err: unknown, fallback: string) {
  const message = failMessage(err, fallback)
  if (isMobile.value) sheetError.value = message
  else errorMessage.value = message
}

// Handle Create User (v1: POST /add/user with the machines to assign)
async function handleCreateUserSubmit(payload: AddUserPayload, selectedMachineIds: number[]) {
  isSubmitting.value = true
  sheetError.value = null
  errorMessage.value = null
  try {
    await createUser({ ...payload, assignVendingIds: selectedMachineIds })
    showAddUserModal.value = false
    successMessage.value = `User ${payload.newName} dibuat. Password sementara dikirim ke ${payload.newEmail}.`
    void loadData()
  } catch (err) {
    reportFailure(err, 'Gagal menambahkan user.')
  } finally {
    isSubmitting.value = false
  }
}

// Handle Edit User: machines (PUT /assign/vending), then the package when it changed.
async function handleEditUserSubmit(
  targetUser: UserAndVending,
  newRole: string,
  selectedMachineIds: number[],
) {
  isSubmitting.value = true
  sheetError.value = null
  errorMessage.value = null
  try {
    await assignVendingsToUser({
      assignUserId: targetUser.userId,
      assignVendingId: selectedMachineIds,
    })

    if (newRole && newRole !== targetUser.roleName) {
      const roleMap: Record<string, number> = {
        Starter: 59,
        Pro: 60,
        Priority: 61,
      }
      await updateUserPackage(targetUser.userId, { role_id: roleMap[newRole] ?? targetUser.roleId })
    }

    showEditUserModal.value = false
    selectedUser.value = null
    successMessage.value = `Data user ${targetUser.userName} berhasil diperbarui.`
  } catch (err) {
    reportFailure(err, 'Gagal memperbarui data user.')
  } finally {
    isSubmitting.value = false
    // Machines may be saved even when the package change failed: show what the server has.
    void loadData()
  }
}

// Full or read-only access: asks first, and the list changes once it's saved (v1 toggleAccess).
const accessChange = ref<{ user: UserAndVending; readOnly: boolean } | null>(null)
const accessBusy = ref(false)
const accessError = ref<string | null>(null)
const accessText = computed(() => {
  const name = accessChange.value?.user.userName || accessChange.value?.user.email || ''
  return accessChange.value?.readOnly
    ? { title: 'Jadikan read-only?', message: `${name} hanya bisa melihat data, tidak bisa mengubah planogram atau data lain.` }
    : { title: 'Beri akses penuh?', message: `${name} akan bisa mengubah data sesuai paket.` }
})

function askAccess(user: UserAndVending, readOnly: boolean) {
  accessError.value = null
  accessChange.value = { user, readOnly }
}

async function confirmAccess() {
  const change = accessChange.value
  if (!change) return
  accessBusy.value = true
  accessError.value = null
  try {
    await setUserReadOnly(change.user.userId, change.readOnly)
    users.value = users.value.map((u) => (u.userId === change.user.userId ? { ...u, readOnly: change.readOnly } : u))
    accessChange.value = null
  } catch (err) {
    accessError.value = failMessage(err, 'Gagal mengubah akses user.')
  } finally {
    accessBusy.value = false
  }
}

// Handle Delete User
async function handleDeleteUserConfirm(targetUser: UserAndVending) {
  isSubmitting.value = true
  sheetError.value = null
  errorMessage.value = null
  try {
    await deleteUserById(targetUser.userId)
    showDeleteUserModal.value = false
    userToDelete.value = null
    successMessage.value = `User ${targetUser.userName} berhasil dihapus.`
    void loadData()
  } catch (err) {
    reportFailure(err, 'Gagal menghapus user.')
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <DashboardLayout title="Daftar User" subtitle="Manage User">
    <template #header>
      <!-- Page Header matching Figma 1097:28207 -->
      <PageHeader title="Daftar User" mobile-title="Manage User">
        <template #mobile>
          <HeaderSearchField v-model="searchQuery" data-tour="page-search" placeholder="Cari nama atau email..." />
          <FilterTabs v-if="packageTabs.length > 1" v-model="packageTab" label="Filter paket" :items="packageTabs" />
        </template>
        <!-- Filter & Action Row from Figma 1097:28217 -->
        <div class="flex flex-wrap items-center justify-between gap-4 w-full">
          <!-- Search input box (480px width) -->
          <div class="relative w-full max-w-[480px]">
            <span class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-ink">
              <AppIcon name="search" class="size-4" />
            </span>
            <input
              v-model="searchQuery"
              type="search"
              placeholder="Cari nama, email, atau role…"
              aria-label="Cari user"
              class="w-full rounded-lg border border-control-border bg-surface pl-10 pr-4 py-2.5 text-sm text-ink-black shadow-xs placeholder:text-control-border focus:border-action-hover focus:outline-none transition-colors"
            />
          </div>

          <!-- Tambah User Button (Figma 1097:28257) -->
          <button
            data-tour="page-action"
            type="button"
            class="inline-flex items-center gap-2 rounded-xl bg-action px-4 py-2.5 text-sm font-bold text-white shadow-primary hover:bg-action-hover active:bg-action-pressed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover transition-colors cursor-pointer"
            @click="onOpenAddUser"
          >
            <AppIcon name="line-plus" class="size-4.5" />
            <span>Tambah User</span>
          </button>
        </div>
      </PageHeader>
    </template>

    <template v-if="isMobile">
      <UserCards
        data-tour="page-content"
        v-model:page="page"
        v-model:page-size="pageSize"
        :users="paginatedUsers"
        :total="totalEntries"
        :total-pages="totalPages"
        :loading="loading"
        :error="loadError"
        :empty-text="
          searchQuery.trim() || packageTab !== 'all'
            ? 'Tidak ada user yang cocok dengan pencarian.'
            : 'Belum ada sub-user. Ketuk Tambah User untuk menambahkan.'
        "
        @retry="loadData"
        @edit="onOpenEditUser"
        @delete="onOpenDeleteUser"
        @show-vendings="onShowVendings"
        @set-read-only="askAccess"
      />
      <FloatingAddButton data-tour="page-action" label="Tambah User" @click="onOpenAddUser" />
    </template>
    <!-- Main Content Card (Figma 1097:28258) -->
    <div v-else class="rounded-2xl border border-line bg-surface p-5 sm:p-6 lg:p-8 shadow-card">
      <!-- Table Controls: Show Entries -->
      <div class="mb-6 flex flex-wrap items-center justify-between gap-4">
        <EntriesSelect v-model="pageSize" />
      </div>

      <!-- User Table Component -->
      <UserTable
        data-tour="page-content"
        :users="paginatedUsers"
        :loading="loading"
        :error="loadError"
        :filtered="!!searchQuery.trim()"
        :page="page"
        :pageSize="pageSize"
        :sortField="sortField"
        :sortDir="sortDir"
        @toggle-sort="handleToggleSort"
        @edit="onOpenEditUser"
        @delete="onOpenDeleteUser"
        @show-vendings="onShowVendings"
        @set-read-only="askAccess"
        @retry="loadData"
      />

      <!-- Pagination Footer -->
      <EntriesFooter
        v-model:page="page"
        :page-size="pageSize"
        :count="paginatedUsers.length"
        :total="totalEntries"
        :total-pages="totalPages"
        :hidden="loading || !!loadError || totalEntries === 0"
      />
    </div>

    <!-- Modals -->
    <AddUserModal
      :open="showAddUserModal"
      :error="sheetError"
      :busy="isSubmitting"
      :your-vendings="yourVendings"
      :list-parent="listParent"
      :is-internal-user="isInternalUser"
      :is-dev="isDevRole(session)"
      @close="showAddUserModal = false"
      @submit="handleCreateUserSubmit"
    />

    <EditUserModal
      :open="showEditUserModal"
      :error="sheetError"
      :busy="isSubmitting"
      :user="selectedUser"
      :your-vendings="yourVendings"
      @close="showEditUserModal = false"
      @submit="handleEditUserSubmit"
    />

    <DeleteUserModal
      :open="showDeleteUserModal"
      :error="sheetError"
      :busy="isSubmitting"
      :user="userToDelete"
      @close="showDeleteUserModal = false"
      @confirm="handleDeleteUserConfirm"
    />

    <ConfirmDialog
      :open="accessChange !== null"
      :title="accessText.title"
      :message="accessText.message"
      confirm-label="Ya, ubah"
      :busy="accessBusy"
      :error="accessError"
      @confirm="confirmAccess"
      @close="accessChange = null"
    />

    <UserVendingListModal
      :open="showVendingListModal"
      :user="userForVendings"
      @close="showVendingListModal = false"
    />

    <!-- Toasts -->
    <AppToast
      v-model="successMessage"
      variant="success"
    />
    <AppToast
      v-model="errorMessage"
      variant="error"
    />
  </DashboardLayout>
</template>
