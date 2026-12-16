<script setup lang="ts">
// Figma: 5.14-D-Apply Filter / Terapkan Konten (1097:18682)
import { computed, ref, watch } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppModal from '@/components/ui/AppModal.vue'
import SheetError from '@/components/ui/SheetError.vue'
import AppSwitch from '@/components/ui/AppSwitch.vue'
import { updateAdvertisement } from '@/services/advertisements'
import type { Advertisement } from '@/types/advertisement'
import type { KelolaVendingMachine } from '@/types/kelolaVending'
import { isVideoAd, scheduleError } from '@/utils/advertisement'

const props = defineProps<{
  open: boolean
  ad: Advertisement | null
  machines: KelolaVendingMachine[]
}>()

const emit = defineEmits<{
  close: []
  applied: [adId: number]
}>()

const search = ref('')
const selectedMachineIds = ref<number[]>([])
const useSchedule = ref(false)
const startDate = ref('')
const endDate = ref('')
const startHour = ref('08:00')
const endHour = ref('21:00')
const busy = ref(false)
const errorMessage = ref<string | null>(null)

// Filled each time it opens: picks that were cancelled mustn't come back as if they were saved.
watch(
  () => [props.open, props.ad] as const,
  ([open, val]) => {
    if (open && val) {
      selectedMachineIds.value = [...(val.vmid || [])]
      // Any part counts: an ad the banner sync has ended carries an end date only, and dropping it would revive it.
      const scheduled = Boolean(val.start_date || val.end_date || val.start_hour || val.end_hour)
      useSchedule.value = scheduled
      startDate.value = val.start_date || ''
      endDate.value = val.end_date || ''
      startHour.value = val.start_hour || (scheduled ? '' : '08:00')
      endHour.value = val.end_hour || (scheduled ? '' : '21:00')
      search.value = ''
      errorMessage.value = null
    }
  },
  { immediate: true },
)

const filteredMachines = computed(() => {
  if (!search.value.trim()) return props.machines
  const s = search.value.toLowerCase()
  return props.machines.filter(
    (m) => m.code.toLowerCase().includes(s) || m.name.toLowerCase().includes(s),
  )
})

const isAllSelected = computed(() => {
  if (props.machines.length === 0) return false
  return props.machines.every((m) => selectedMachineIds.value.includes(m.id))
})

function toggleSelectAll() {
  if (isAllSelected.value) {
    selectedMachineIds.value = []
  } else {
    selectedMachineIds.value = props.machines.map((m) => m.id)
  }
}

function toggleMachine(id: number) {
  const idx = selectedMachineIds.value.indexOf(id)
  if (idx !== -1) {
    selectedMachineIds.value.splice(idx, 1)
  } else {
    selectedMachineIds.value.push(id)
  }
}

async function handleApply() {
  if (!props.ad) return
  errorMessage.value = useSchedule.value
    ? scheduleError({
        startDate: startDate.value,
        endDate: endDate.value,
        startHour: startHour.value,
        endHour: endHour.value,
      })
    : null
  if (errorMessage.value) return
  busy.value = true

  try {
    await updateAdvertisement(props.ad.id, {
      vending_machine_id: selectedMachineIds.value,
      start_date: useSchedule.value && startDate.value ? startDate.value : null,
      end_date: useSchedule.value && endDate.value ? endDate.value : null,
      start_hour: useSchedule.value && startHour.value ? startHour.value : null,
      end_hour: useSchedule.value && endHour.value ? endHour.value : null,
    })

    emit('applied', props.ad.id)
    emit('close')
  } catch (err: unknown) {
    errorMessage.value = err instanceof Error ? err.message : 'Gagal menerapkan konten ke vending machine.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <AppModal
    :open="open && !!ad"
    title="Terapkan Konten"
    width="w-[850px]"
    tall
    :busy="busy"
    @close="$emit('close')"
  >
    <div v-if="ad" class="space-y-6 max-md:flex max-md:min-h-full max-md:flex-col">
      <!-- Error Banner -->
      <div
        v-if="errorMessage"
        role="alert"
        class="max-md:hidden rounded-xl border border-offline-accent bg-offline-bg p-4 text-sm font-semibold text-offline-text"
      >
        {{ errorMessage }}
      </div>

      <!-- Content Summary Banner -->
      <div class="flex items-center gap-4 rounded-2xl border border-line bg-canvas p-4">
        <div class="size-16 shrink-0 overflow-hidden rounded-xl border border-line bg-surface">
          <video v-if="isVideoAd(ad)" :src="ad.file" class="size-full object-cover" muted preload="metadata" />
          <img v-else :src="ad.file" :alt="ad.description" class="size-full object-cover" />
        </div>
        <div class="min-w-0 flex-1 space-y-1">
          <div class="flex items-center gap-2">
            <span class="text-sm font-bold text-ink">{{ ad.advertiser }}</span>
            <span class="rounded bg-selected-bg px-2 py-0.5 text-[10px] font-bold text-selected-text uppercase">
              {{ ad.spot }}
            </span>
          </div>
          <p class="truncate text-xs font-medium text-ink">{{ ad.description }}</p>
        </div>
      </div>

      <!-- Machine Multi-Selection -->
      <div class="space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <label class="text-xs font-bold uppercase tracking-wider text-ink">
            Pilih Vending Machine Target ({{ selectedMachineIds.length }} Terpilih)
          </label>
          <button
            type="button"
            class="text-xs font-semibold text-action-hover hover:underline max-md:min-h-11 max-md:text-sm max-md:text-action-hover"
            @click="toggleSelectAll"
          >
            {{ isAllSelected ? 'Batalkan Semua' : 'Pilih Semua Mesin' }}
          </button>
        </div>

        <!-- Search input for machine list -->
        <div class="relative">
          <input
            v-model="search"
            type="text"
            placeholder="Cari kode atau nama vending..."
            class="w-full rounded-xl border border-control-border bg-surface py-2 pr-4 pl-9 text-xs text-ink max-md:h-11 outline-none transition focus:border-action-hover focus:ring-2 focus:ring-action-hover/20"
          />
          <span class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-ink">
            <AppIcon name="line-search" class="size-3.5" />
          </span>
        </div>

        <!-- Machine list container with checkboxes -->
        <div class="max-h-56 max-md:max-h-72 overflow-y-auto rounded-xl border border-line bg-surface divide-y divide-line">
          <div
            v-for="machine in filteredMachines"
            :key="machine.id"
            class="flex items-center justify-between gap-3 p-3 max-md:min-h-12 transition hover:bg-canvas cursor-pointer"
            @click="toggleMachine(machine.id)"
          >
            <div class="flex min-w-0 items-center gap-3">
              <!-- The row toggles on click too; without .stop a click on the box itself would do it twice. -->
              <AppCheckbox
                @click.stop
                :model-value="selectedMachineIds.includes(machine.id)"
                :label="`Pilih mesin ${machine.code}`"
                @update:model-value="toggleMachine(machine.id)"
              />
              <div class="min-w-0 break-words">
                <span class="text-xs font-bold text-ink uppercase">{{ machine.code }}</span>
                <span class="ml-2 text-xs text-ink">{{ machine.name }}</span>
              </div>
            </div>

            <span
              class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
              :class="
                machine.isOnline
                  ? 'bg-online-bg text-online-text'
                  : 'bg-offline-bg text-offline-text'
              "
            >
              {{ machine.isOnline ? 'Online' : 'Offline' }}
            </span>
          </div>

          <div v-if="filteredMachines.length === 0" class="p-6 text-center text-xs text-ink">
            Tidak ada vending machine yang cocok dengan pencarian.
          </div>
        </div>
      </div>

      <!-- Jadwal Configuration -->
      <div class="rounded-2xl border border-line bg-surface-muted/30 p-5 max-md:p-4">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-3">
            <span class="text-sm font-bold text-ink">Atur Jadwal Tayang Pada Mesin</span>
          </div>

          <AppSwitch v-model="useSchedule" label="Atur jadwal tayang pada mesin" />
        </div>

        <div v-if="useSchedule" class="mt-4 grid grid-cols-1 gap-4 pt-4 border-t border-line sm:grid-cols-2">
          <!-- Start Date & Time -->
          <div class="space-y-1.5">
            <label class="text-xs font-semibold text-ink">Mulai Tayang</label>
            <div class="grid grid-cols-2 gap-2">
              <input
                v-model="startDate"
                type="date"
                class="rounded-xl border border-control-border bg-surface p-2 text-xs max-md:h-11 max-md:min-w-0 font-medium text-ink outline-none focus:border-action-hover"
              />
              <input
                v-model="startHour"
                type="time"
                class="rounded-xl border border-control-border bg-surface p-2 text-xs max-md:h-11 max-md:min-w-0 font-medium text-ink outline-none focus:border-action-hover"
              />
            </div>
          </div>

          <!-- End Date & Time -->
          <div class="space-y-1.5">
            <label class="text-xs font-semibold text-ink">Berakhir Tayang</label>
            <div class="grid grid-cols-2 gap-2">
              <input
                v-model="endDate"
                type="date"
                class="rounded-xl border border-control-border bg-surface p-2 text-xs max-md:h-11 max-md:min-w-0 font-medium text-ink outline-none focus:border-action-hover"
              />
              <input
                v-model="endHour"
                type="time"
                class="rounded-xl border border-control-border bg-surface p-2 text-xs max-md:h-11 max-md:min-w-0 font-medium text-ink outline-none focus:border-action-hover"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="sheet-footer flex items-center justify-end gap-3 border-t border-line pt-4 max-md:mt-auto">
        <SheetError :message="errorMessage" />
        <AppButton variant="secondary" :disabled="busy" @click="$emit('close')">
          Batal
        </AppButton>
        <AppButton variant="primary" :disabled="busy" @click="handleApply">
          {{ busy ? 'Menyimpan…' : 'Terapkan Konten' }}
        </AppButton>
      </div>
    </div>
  </AppModal>
</template>
