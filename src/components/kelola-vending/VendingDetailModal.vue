<script setup lang="ts">
// Figma: 5.2-D-Popup Edit (1097:20943); on phones a full-height sheet with label/value rows (1097:65087, 1097:65183)
import { nextTick, ref, watch } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { getSession } from '@/services/auth'
import MachineSnapshot from './MachineSnapshot.vue'
import AppModal from '@/components/ui/AppModal.vue'
import type { KelolaVendingMachine } from '@/types/kelolaVending'
import { canSeeVmConfig, isDevRole } from '@/utils/access'
import { machinePhoto } from '@/utils/vending'

const props = defineProps<{
  open: boolean
  machine: KelolaVendingMachine | null
}>()

const emit = defineEmits<{
  close: []
  rename: [code: string, newName: string]
  planogram: [machine: KelolaVendingMachine]
  livePreview: [machine: KelolaVendingMachine]
  configure: [machine: KelolaVendingMachine]
}>()

const canConfigure = canSeeVmConfig(getSession())
const canRename = isDevRole(getSession())
const isEditingName = ref(false)
const editedName = ref('')
const nameInputRef = ref<HTMLInputElement | null>(null)

watch(
  () => props.machine,
  (val) => {
    if (val) {
      editedName.value = val.name
      isEditingName.value = false
    }
  },
  { immediate: true },
)

function startEdit() {
  if (!props.machine) return
  isEditingName.value = true
  editedName.value = props.machine.name
  void nextTick(() => {
    nameInputRef.value?.focus()
    nameInputRef.value?.select()
  })
}

function cancelEdit() {
  if (!props.machine) return
  isEditingName.value = false
  editedName.value = props.machine.name
}

function saveEdit() {
  if (!props.machine) return
  const trimmed = editedName.value.trim()
  if (trimmed && trimmed !== props.machine.name) {
    emit('rename', props.machine.code, trimmed)
  }
  isEditingName.value = false
}

const fieldClass =
  'rounded-xl border border-line bg-surface p-3.5 shadow-hairline max-md:flex max-md:items-center max-md:justify-between max-md:gap-4 max-md:rounded-none max-md:border-x-0 max-md:border-t-0 max-md:px-0 max-md:last:border-b-0 max-md:shadow-none'
const labelClass =
  'text-[11px] font-semibold uppercase text-ink max-md:shrink-0 max-md:text-sm max-md:font-normal max-md:normal-case max-md:text-ink'
const valueClass = 'mt-1 text-xs font-medium text-ink max-md:mt-0 max-md:min-w-0 max-md:text-right max-md:text-sm max-md:font-semibold'
</script>

<template>
  <AppModal
    :open="open && !!machine"
    :title="`Detail Mesin: ${machine?.code ?? ''}`"
    width="w-[920px]"
    tall
    @close="$emit('close')"
  >
    <div v-if="machine" class="grid grid-cols-1 gap-4 md:grid-cols-12 md:gap-6">
      <!-- Left side: Machine graphic & status -->
      <div
        class="flex flex-col items-center justify-center rounded-2xl bg-canvas p-6 border border-line max-md:p-4 md:col-span-5"
      >
        <div class="relative flex h-64 w-full items-center justify-center max-md:h-36">
          <img
            :src="machinePhoto(machine)"
            :alt="machine.name"
            class="max-h-full max-w-full object-contain drop-shadow-md"
          />
        </div>

        <div class="mt-4 flex flex-col items-center gap-1.5 text-center max-md:mt-3">
          <span
            class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
            :class="
              machine.isOnline
                ? 'bg-online-bg text-online-text'
                : 'bg-offline-bg text-offline-text'
            "
          >
            <span
              class="size-2 rounded-full"
              :class="machine.isOnline ? 'mark-online animate-pulse' : 'mark-offline'"
            />
            {{ machine.isOnline ? 'Mesin Online' : 'Mesin Offline' }}
          </span>

          <span class="text-xs font-medium text-ink">
            Tipe: {{ machine.type_machine || '-' }}
          </span>
        </div>
        <MachineSnapshot :machine="machine" class="mt-4 w-full border-t border-line pt-4 [&_img]:max-h-80" />
      </div>

      <!-- Right side: Details & editable name -->
      <div class="flex flex-col justify-between md:col-span-7">
        <div class="space-y-4">
          <!-- Machine Name editing card -->
          <div class="rounded-xl border border-line bg-surface-muted/50 p-4">
            <div class="mb-1 flex items-center justify-between">
              <span class="text-xs font-semibold uppercase text-ink">Nama Mesin</span>
              <button
                v-if="!isEditingName && canRename"
                type="button"
                class="flex items-center gap-1 text-xs font-semibold text-action-hover hover:underline max-md:-my-3 max-md:-mr-2 max-md:min-h-11 max-md:px-2 max-md:text-sm"
                @click="startEdit"
              >
                <AppIcon name="tabler-edit" class="size-3.5" />
                <span>Ubah</span>
              </button>
            </div>

            <div v-if="isEditingName" class="mt-2 flex items-center gap-2">
              <input
                ref="nameInputRef"
                v-model="editedName"
                type="text"
                class="w-full min-w-0 rounded-lg border border-selected-accent bg-surface px-3 py-1.5 text-sm font-semibold text-ink outline-none ring-2 ring-selected-accent/20 max-md:min-h-11"
                @keydown.enter="saveEdit"
                @keydown.esc="cancelEdit"
              />
              <button
                type="button"
                class="rounded-lg bg-action px-3 py-1.5 text-xs font-semibold text-white hover:bg-action-hover active:bg-action-pressed transition max-md:min-h-11"
                @click="saveEdit"
              >
                Simpan
              </button>
              <button
                type="button"
                class="rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-surface-muted transition max-md:min-h-11"
                @click="cancelEdit"
              >
                Batal
              </button>
            </div>

            <div v-else class="text-base font-bold text-ink">
              {{ machine.name }}
            </div>
          </div>

          <!-- Attributes Grid -->
          <div class="grid grid-cols-1 md:grid-cols-2 md:gap-3">
            <div :class="fieldClass">
              <span :class="labelClass">Suhu Internal</span>
              <div class="mt-1 flex items-center gap-2 max-md:mt-0">
                <AppIcon name="thermometer" class="size-5 text-ink" />
                <span class="text-base font-bold max-md:text-sm text-ink">
                  {{ machine.temperature }}
                </span>
              </div>
            </div>

            <div :class="fieldClass">
              <span :class="labelClass">Status Sensor Drop</span>
              <div class="mt-1 flex items-center gap-1.5 max-md:mt-0">
                <span
                  class="size-2 rounded-full"
                  :class="machine.isDropSensor ? 'mark-online' : 'mark-neutral'"
                />
                <span class="text-sm font-bold text-ink">
                  {{ machine.isDropSensor ? 'Aktif' : 'Tidak Aktif' }}
                </span>
              </div>
            </div>

            <div :class="fieldClass">
              <span :class="labelClass">Terakhir Online</span>
              <div :class="valueClass" class="truncate" :title="machine.last_online ?? '-'">
                {{ machine.last_online ?? '-' }}
              </div>
            </div>

            <div :class="fieldClass">
              <span :class="labelClass">Kunjungan Terakhir</span>
              <div :class="valueClass" class="truncate" :title="machine.last_visit ?? '-'">
                {{ machine.last_visit ?? '-' }}
              </div>
            </div>

            <div :class="fieldClass" class="md:col-span-2">
              <span :class="labelClass">Alamat / Lokasi</span>
              <div :class="valueClass">
                {{ machine.alamat || machine.description?.city || '-' }}
              </div>
            </div>

            <div :class="fieldClass" class="md:col-span-2">
              <span :class="labelClass">Masa Berlaku Langganan</span>
              <div :class="valueClass">
                {{ machine.subscription_end_date ? machine.subscription_end_date.split('T')[0] : 'Tidak ada batas' }}
              </div>
            </div>
          </div>
        </div>

        <!-- Footer Actions -->
        <div class="sheet-footer mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-line pt-4">
          <AppButton variant="secondary" class="max-md:hidden" @click="$emit('close')">
            Tutup
          </AppButton>
          <AppButton v-if="canConfigure" variant="secondary" @click="$emit('configure', machine)">
            Konfigurasi
          </AppButton>
          <AppButton
            variant="secondary"
            @click="$emit('planogram', machine)"
          >
            Planogram
          </AppButton>
          <AppButton
            variant="primary"
            @click="$emit('livePreview', machine)"
          >
            Vending Preview
          </AppButton>
        </div>
      </div>
    </div>
  </AppModal>
</template>
