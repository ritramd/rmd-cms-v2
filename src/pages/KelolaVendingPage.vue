<script setup lang="ts">
// Figma: 5.1-D-Daftar Vending (1097:20872), 5.2-D-Popup Edit (1097:20943), 5.8-D-Daftar Vending inline edit (1097:16027),
// mobile 1097:63416
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHeader from '@/components/layout/PageHeader.vue'
import VendingCard from '@/components/kelola-vending/VendingCard.vue'
import VendingDetailModal from '@/components/kelola-vending/VendingDetailModal.vue'
import VendingFilterBar from '@/components/kelola-vending/VendingFilterBar.vue'
import VendingTile from '@/components/kelola-vending/VendingTile.vue'
import AppToast from '@/components/ui/AppToast.vue'
import StatePanel from '@/components/ui/StatePanel.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import {
  fetchKelolaVendingMachines,
  updateVendingMachineName,
} from '@/services/kelolaVending'
import { ApiError } from '@/services/api'
import type { KelolaVendingMachine } from '@/types/kelolaVending'

const route = useRoute()
const router = useRouter()
const { isMobile } = useBreakpoint()

const search = ref((route.query.search as string) || '')
const selectedFilter = ref((route.query.machine as string) || 'Semua')

const machines = ref<KelolaVendingMachine[]>([])
const loading = ref(true)
const error = ref<string | null>(null)
const toast = ref<string | null>(null)
const toastVariant = ref<'success' | 'error'>('success')

const activeDetailMachine = ref<KelolaVendingMachine | null>(null)

let requestId = 0
async function loadMachines() {
  const id = ++requestId
  loading.value = true
  error.value = null
  try {
    const list = await fetchKelolaVendingMachines(search.value)
    if (id === requestId) machines.value = list
  } catch (err) {
    if (id === requestId) error.value = err instanceof ApiError ? err.message : 'Gagal memuat daftar vending machine.'
  } finally {
    if (id === requestId) loading.value = false
  }
}

// Filtered list based on dropdown selection
const filteredMachines = computed(() => {
  if (selectedFilter.value === 'Semua') return machines.value
  return machines.value.filter((m) => m.code === selectedFilter.value)
})

let searchDebounce: ReturnType<typeof setTimeout> | undefined
watch(search, () => {
  clearTimeout(searchDebounce)
  searchDebounce = setTimeout(() => {
    void loadMachines()
    syncUrl()
  }, 300)
})
// Firing after the page closed would rewrite the next page's URL.
onBeforeUnmount(() => clearTimeout(searchDebounce))

function syncUrl() {
  const query: Record<string, string> = {}
  if (search.value.trim()) query.search = search.value.trim()
  if (selectedFilter.value !== 'Semua') query.machine = selectedFilter.value
  void router.replace({ query })
}

watch(selectedFilter, () => {
  syncUrl()
})

async function handleRename(code: string, newName: string) {
  try {
    await updateVendingMachineName(code, newName)
  } catch (err) {
    toastVariant.value = 'error'
    toast.value = err instanceof ApiError ? err.message : `Gagal memperbarui nama mesin ${code}.`
    return
  }
  const idx = machines.value.findIndex((m) => m.code === code)
  if (idx !== -1) {
    machines.value[idx].name = newName
  }
  if (activeDetailMachine.value?.code === code) {
    activeDetailMachine.value.name = newName
  }
  toastVariant.value = 'success'
  toast.value = `Nama mesin ${code} berhasil diperbarui menjadi "${newName}".`
}

function openDetail(machine: KelolaVendingMachine) {
  activeDetailMachine.value = machine
}

function handlePlanogram(machine: KelolaVendingMachine) {
  void router.push(`/planogram/${encodeURIComponent(machine.code)}`)
}

function handleConfigure(machine: KelolaVendingMachine) {
  void router.push({ path: '/vm-config', query: { vmcode: machine.code } })
}

function handleLivePreview(machine: KelolaVendingMachine) {
  void router.push({
    path: '/live-preview',
    query: { machine: machine.code, from: 'daftar-vending' },
  })
}

onMounted(async () => {
  await loadMachines()
  if (route.query.machine && route.query.detail === 'true') {
    const found = machines.value.find((m) => m.code === route.query.machine)
    if (found) activeDetailMachine.value = found
  }
})
</script>

<template>
  <DashboardLayout title="Daftar Vending">
    <template #header>
      <PageHeader
        title="Daftar Vending"
        subtitle="Kelola unit vending machine, pantau suhu, dan konfigurasi profil mesin"
      />
    </template>

    <div class="space-y-4 md:space-y-6">
      <!-- Filter Bar -->
      <VendingFilterBar
        data-tour="vending-filter"
        v-model:selected-machine="selectedFilter"
        v-model:search="search"
        :machines="machines"
      />

      <!-- Loading State -->
      <div v-if="loading" class="grid grid-cols-2 gap-3 md:gap-6 lg:grid-cols-3 xl:grid-cols-4">
        <div
          v-for="i in 8"
          :key="i"
          class="h-52 animate-pulse rounded-2xl border border-line bg-surface-muted/60 p-5 shadow-card md:h-72"
        />
      </div>

      <StatePanel
        v-else-if="error"
        variant="error"
        title="Daftar vending machine gagal dimuat"
        :description="error"
        @retry="loadMachines"
      />

      <!-- Empty State -->
      <StatePanel
        v-else-if="filteredMachines.length === 0 && (search.trim() || selectedFilter !== 'Semua')"
        title="Tidak ada vending machine yang cocok"
        description="Coba ubah kata kunci pencarian atau filter mesin di atas."
      />
      <StatePanel
        v-else-if="filteredMachines.length === 0"
        title="Belum ada vending machine"
        description="Vending machine yang terdaftar di akun kamu akan tampil di sini."
      />

      <!-- Machine Cards Grid -->
      <div v-else class="grid grid-cols-2 gap-3 md:gap-6 lg:grid-cols-3 xl:grid-cols-4">
        <component
          :is="isMobile ? VendingTile : VendingCard"
          v-for="(machine, index) in filteredMachines"
          :key="machine.code"
          :data-tour="index === 0 ? 'vending-card' : undefined"
          :machine="machine"
          @select="openDetail"
          @rename="handleRename"
        />
      </div>
    </div>

    <!-- Detail Modal -->
    <VendingDetailModal
      :open="!!activeDetailMachine"
      :machine="activeDetailMachine"
      @close="activeDetailMachine = null"
      @rename="handleRename"
      @planogram="handlePlanogram"
      @live-preview="handleLivePreview"
      @configure="handleConfigure"
    />

    <!-- Toast Notification -->
    <AppToast v-model="toast" :variant="toastVariant" />
  </DashboardLayout>
</template>
