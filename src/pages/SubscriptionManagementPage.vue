<script setup lang="ts">
// Admin › Vending Subs + Ownership (v1 pages/subscription-management): every machine's subscription end and
// owner, with counts per status and edits. dev only in v1. Not in Figma.
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import MachineSubscriptionModal from '@/components/admin/MachineSubscriptionModal.vue'
import SubscriptionMachineTable from '@/components/admin/SubscriptionMachineTable.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import LogFilterSelect from '@/components/log/LogFilterSelect.vue'
import AppToast from '@/components/ui/AppToast.vue'
import FilterTabs from '@/components/ui/FilterTabs.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { fetchSubscriptionMachines, saveMachineOwner, saveMachineSubscriptionEnd } from '@/services/admin'
import { ApiError } from '@/services/api'
import { fetchListParent } from '@/services/user'
import type { MachineSubscriptionStatus, SubscriptionMachine } from '@/types/admin'
import type { FilterTab } from '@/types/ui'
import type { ListParent } from '@/types/user'
import { MACHINE_SUBSCRIPTION_LABELS, machineSubscriptionStatus } from '@/utils/machineSubscription'

type StatusFilter = MachineSubscriptionStatus | ''
/** -1 = machines without an owner. */
const NO_OWNER = -1

const machines = shallowRef<SubscriptionMachine[]>([])
const owners = shallowRef<ListParent[]>([])
const search = ref('')
const status = ref<StatusFilter>('')
const ownerFilter = ref(0)
const page = ref(1)
const pageSize = ref(10)
const loading = ref(true)
const error = ref<string | null>(null)
const success = ref<string | null>(null)

async function load() {
  loading.value = true
  error.value = null
  try {
    const [list, parents] = await Promise.all([fetchSubscriptionMachines(), fetchListParent()])
    machines.value = list
    owners.value = parents
  } catch (err) {
    error.value = err instanceof ApiError ? err.message : 'Gagal memuat data mesin.'
  } finally {
    loading.value = false
  }
}
onMounted(load)

const ownerOptions = computed(() => [
  { label: 'Semua owner', value: '' },
  { label: 'Tanpa owner', value: String(NO_OWNER) },
  ...owners.value.map((o) => ({ label: o.name, value: String(o.id) })),
])
const ownerText = computed({
  get: () => (ownerFilter.value ? String(ownerFilter.value) : ''),
  set: (v: string) => (ownerFilter.value = Number(v) || 0),
})
const ownerNames = computed(() => new Map(owners.value.map((o) => [o.id, o.name])))
const counts = computed(() => {
  const c: Record<MachineSubscriptionStatus, number> = { active: 0, soon_to_expire: 0, expired: 0 }
  for (const m of machines.value) c[machineSubscriptionStatus(m.subscription_end_date)]++
  return c
})
const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  return machines.value.filter(
    (m) =>
      (!q || m.name?.toLowerCase().includes(q) || m.code.toLowerCase().includes(q)) &&
      (!status.value || machineSubscriptionStatus(m.subscription_end_date) === status.value) &&
      (!ownerFilter.value || (ownerFilter.value === NO_OWNER ? !m.parent_id : m.parent_id === ownerFilter.value)),
  )
})
watch([search, status, ownerFilter, pageSize], () => (page.value = 1))

const STATUS_CHIPS: { value: StatusFilter; label: string }[] = [
  { value: '', label: 'Semua' },
  { value: 'active', label: MACHINE_SUBSCRIPTION_LABELS.active },
  { value: 'soon_to_expire', label: MACHINE_SUBSCRIPTION_LABELS.soon_to_expire },
  { value: 'expired', label: MACHINE_SUBSCRIPTION_LABELS.expired },
]
const chipCount = (value: StatusFilter) => (value ? counts.value[value] : machines.value.length)
// Phones: the same chips as FilterTabs pills.
const statusTabs = computed<FilterTab[]>(() =>
  STATUS_CHIPS.map((chip) => ({ id: chip.value, label: chip.label, count: chipCount(chip.value) })),
)
const statusTab = computed({
  get: (): string => status.value,
  set: (id: string) => (status.value = STATUS_CHIPS.find((chip) => chip.value === id)?.value ?? ''),
})

// Edit
const editing = ref<SubscriptionMachine | null>(null)
const editBusy = ref(false)
const editError = ref<string | null>(null)
function openEdit(m: SubscriptionMachine) {
  editing.value = m
  editError.value = null
}
async function save(changes: { ownerId?: number | null; endDate?: string | null }) {
  const m = editing.value
  if (!m) return
  if (!('ownerId' in changes) && !('endDate' in changes)) {
    editing.value = null
    return
  }
  editBusy.value = true
  editError.value = null
  try {
    if ('endDate' in changes) await saveMachineSubscriptionEnd(m.id, changes.endDate ?? null)
    if ('ownerId' in changes) await saveMachineOwner(m.id, changes.ownerId ?? null)
    machines.value = machines.value.map((x) =>
      x.id === m.id
        ? {
            ...x,
            ...('endDate' in changes ? { subscription_end_date: changes.endDate ?? null } : {}),
            ...('ownerId' in changes ? { parent_id: changes.ownerId ?? null, user_id: changes.ownerId ?? null } : {}),
          }
        : x,
    )
    editing.value = null
    success.value = `${m.code} berhasil diperbarui.`
  } catch (err) {
    editError.value = err instanceof ApiError ? err.message : 'Gagal memperbarui mesin.'
  } finally {
    editBusy.value = false
  }
}

const emptyText = computed(() =>
  search.value.trim() || status.value || ownerFilter.value ? 'Tidak ada mesin yang cocok.' : 'Belum ada mesin.',
)
</script>

<template>
  <DashboardLayout title="Vending Subs + Ownership">
    <template #header>
      <PageHeader v-model:search="search" title="Vending Subs + Ownership" mobile-title="Subs + Ownership" search-placeholder="Cari kode atau nama mesin…">
        <template #mobile>
          <div data-tour="page-filters" class="flex flex-col gap-3">
            <FilterTabs v-model="statusTab" label="Filter status" :items="statusTabs" />
            <LogFilterSelect v-model="ownerText" label="Owner" :options="ownerOptions" />
          </div>
        </template>
        <div class="flex flex-wrap items-end gap-6">
          <div role="group" aria-label="Status" class="flex flex-wrap gap-2">
            <button
              v-for="chip in STATUS_CHIPS"
              :key="chip.value"
              type="button"
              :aria-pressed="status === chip.value"
              class="rounded-xl px-4 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover"
              :class="status === chip.value ? 'bg-action font-bold text-white' : 'bg-surface-muted font-medium text-ink hover:bg-canvas'"
              @click="status = chip.value"
            >
              {{ chip.label }} · {{ chipCount(chip.value) }}
            </button>
          </div>
          <LogFilterSelect v-model="ownerText" label="Owner" :options="ownerOptions" />
        </div>
      </PageHeader>
    </template>

    <SubscriptionMachineTable
      data-tour="page-content"
      v-model:page="page"
      v-model:page-size="pageSize"
      :machines="filtered"
      :owner-names="ownerNames"
      :loading="loading"
      :error="error"
      :empty-text="emptyText"
      @retry="load"
      @edit="openEdit"
    />

    <MachineSubscriptionModal
      :machine="editing"
      :owners="owners"
      :submitting="editBusy"
      :error="editError"
      @close="editing = null"
      @submit="save"
    />
    <AppToast v-model="success" variant="success" />
  </DashboardLayout>
</template>
