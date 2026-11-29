<script setup lang="ts">
// Admin › Vending Subs + Ownership (v1 pages/subscription-management): every machine's subscription end and
// owner, with counts per status and edits. dev only in v1. Not in Figma.
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import MachineSubscriptionModal from '@/components/admin/MachineSubscriptionModal.vue'
import SubscriptionMachineTable from '@/components/admin/SubscriptionMachineTable.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import { fieldClass, fieldLabelClass, fieldStateClass } from '@/components/products/formStyles'
import AppToast from '@/components/ui/AppToast.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { fetchSubscriptionMachines, saveMachineOwner, saveMachineSubscriptionEnd } from '@/services/admin'
import { ApiError } from '@/services/api'
import { fetchListParent } from '@/services/user'
import type { MachineSubscriptionStatus, SubscriptionMachine } from '@/types/admin'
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
      <PageHeader v-model:search="search" title="Vending Subs + Ownership" search-placeholder="Cari kode atau nama mesin…">
        <div class="flex flex-wrap items-end gap-6">
          <div role="group" aria-label="Status" class="flex flex-wrap gap-2">
            <button
              v-for="chip in STATUS_CHIPS"
              :key="chip.value"
              type="button"
              :aria-pressed="status === chip.value"
              class="rounded-xl px-4 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              :class="status === chip.value ? 'bg-primary font-bold text-white' : 'bg-surface-muted font-medium text-ink hover:bg-surface-hover'"
              @click="status = chip.value"
            >
              {{ chip.label }} · {{ chipCount(chip.value) }}
            </button>
          </div>
          <label class="flex min-w-56 flex-col gap-1">
            <span :class="fieldLabelClass">Owner</span>
            <select v-model="ownerFilter" :class="[fieldClass, fieldStateClass(false), 'h-10 text-sm']">
              <option :value="0">Semua owner</option>
              <option :value="NO_OWNER">Tanpa owner</option>
              <option v-for="o in owners" :key="o.id" :value="o.id">{{ o.name }}</option>
            </select>
          </label>
        </div>
      </PageHeader>
    </template>

    <SubscriptionMachineTable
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
