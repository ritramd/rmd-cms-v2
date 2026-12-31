<script setup lang="ts">
// Figma: 5.1-D-Daftar Vending (1097:20872), 5.8-D-Daftar Vending inline edit (1097:16027), 1097:16086
import { nextTick, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import AppIcon from '@/components/ui/AppIcon.vue'
import { getSession } from '@/services/auth'
import MachineSnapshot from './MachineSnapshot.vue'
import type { KelolaVendingMachine } from '@/types/kelolaVending'
import { canSeeVmConfig, isDevRole } from '@/utils/access'
import { machinePhoto } from '@/utils/vending'

const props = defineProps<{
  machine: KelolaVendingMachine
}>()

const emit = defineEmits<{
  select: [machine: KelolaVendingMachine]
  rename: [code: string, newName: string]
}>()

const canConfigure = canSeeVmConfig(getSession())
/** Renaming doesn't notify anyone, so only dev may (the backend checks it too). */
const canRename = isDevRole(getSession())
const showSnapshot = ref(false)
const isEditing = ref(false)
const editedName = ref(props.machine.name)
const inputRef = ref<HTMLInputElement | null>(null)

watch(
  () => props.machine.name,
  (val) => {
    editedName.value = val
  },
)

function startEdit() {
  isEditing.value = true
  editedName.value = props.machine.name
  void nextTick(() => {
    inputRef.value?.focus()
    inputRef.value?.select()
  })
}

function cancelEdit() {
  isEditing.value = false
  editedName.value = props.machine.name
}

function saveEdit() {
  const trimmed = editedName.value.trim()
  if (trimmed && trimmed !== props.machine.name) {
    emit('rename', props.machine.code, trimmed)
  }
  isEditing.value = false
}

function onCardClick() {
  if (!isEditing.value) {
    emit('select', props.machine)
  }
}
</script>

<template>
  <div
    class="group relative flex flex-col justify-between rounded-[12px] bg-white p-[17px] transition-all duration-200 cursor-pointer"
    :class="
      isEditing
        ? 'shadow-[0px_0px_0px_2px_rgb(39_117_255/0.2),0px_4px_6px_-1px_rgba(0,0,0,0.1),0px_2px_4px_-2px_rgba(0,0,0,0.1)]'
        : 'shadow-[0px_4px_20px_-2px_rgba(0,0,0,0.05)] hover:-translate-y-0.5 hover:shadow-lg'
    "
    @click="onCardClick"
  >
    <!-- Top: Machine Preview Graphic Box -->
    <div class="relative flex h-[192px] w-full items-center justify-center overflow-hidden rounded-[8px] bg-surface-muted p-6 shrink-0">
      <img
        :src="machinePhoto(machine)"
        :alt="machine.name"
        class="aspect-square h-full max-h-full max-w-full object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-105"
        loading="lazy"
      />
      <RouterLink
        v-if="canConfigure"
        :to="{ path: '/vm-config', query: { vmcode: machine.code } }"
        class="absolute top-2 right-2 flex size-10 items-center justify-center rounded-full bg-surface text-ink shadow-card transition hover:text-action-hover focus-visible:outline-2 focus-visible:outline-action-hover"
        :aria-label="`Konfigurasi ${machine.code}`"
        title="Konfigurasi Mesin"
        @click.stop
      >
        <AppIcon name="tune" class="size-5" />
      </RouterLink>
      <button
        type="button"
        class="absolute top-2 left-2 flex size-10 items-center justify-center rounded-full bg-surface text-ink shadow-card transition hover:text-action-hover focus-visible:outline-2 focus-visible:outline-action-hover"
        :aria-label="`Snapshot layar ${machine.code}`"
        title="Snapshot layar mesin"
        @mouseenter="showSnapshot = true"
        @mouseleave="showSnapshot = false"
        @focus="showSnapshot = ($event.target as HTMLElement).matches(':focus-visible')"
        @blur="showSnapshot = false"
        @click.stop="$emit('select', machine)"
      >
        <AppIcon name="eye" class="size-5" />
      </button>
    </div>
    <!-- Covers the card but lets the pointer through, so leaving the button still closes it. -->
    <MachineSnapshot
      v-if="showSnapshot"
      :machine="machine"
      class="pointer-events-none absolute inset-0 z-10 justify-center rounded-[12px] bg-surface p-3"
    />

    <!-- INLINE EDITING STATE (Figma node 1097:16087 / 1097:16027) -->
    <div v-if="isEditing" class="mt-4 flex flex-col gap-1 w-full" @click.stop>
      <div class="flex flex-col gap-1 w-full">
        <h3 class="text-[18px] font-bold text-ink-black leading-[28px]">
          {{ machine.code }}
        </h3>
        <div class="w-full bg-selected-bg/30 border-2 border-selected-accent rounded-[6px] px-[10px] py-[9px] transition focus-within:border-action-hover">
          <input
            ref="inputRef"
            v-model="editedName"
            type="text"
            placeholder="Edit Nama Vending Machine..."
            class="w-full bg-transparent text-[14px] font-normal text-ink-black outline-none placeholder:text-control-border"
            @keydown.enter="saveEdit"
            @keydown.esc="cancelEdit"
          />
        </div>
      </div>

      <!-- Action buttons: Save (check) & Cancel (slate X) -->
      <div class="mt-4 flex items-center justify-center gap-3 w-full">
        <button
          type="button"
          class="size-10 rounded-full bg-action text-white shadow-primary hover:bg-action-hover active:bg-action-pressed active:scale-95 transition flex items-center justify-center shrink-0 cursor-pointer"
          title="Simpan"
          @click.stop="saveEdit"
        >
          <AppIcon name="check" class="size-5" />
        </button>
        <button
          type="button"
          class="size-10 rounded-full bg-canvas text-ink hover:bg-line active:scale-95 transition flex items-center justify-center shrink-0 cursor-pointer"
          title="Batal"
          @click.stop="cancelEdit"
        >
          <AppIcon name="close" class="size-4" />
        </button>
      </div>
    </div>

    <!-- NORMAL VIEW STATE (Figma node 1097:16086) -->
    <div v-else class="mt-4 flex flex-col gap-4 w-full">
      <!-- Title & Machine Name -->
      <div class="flex flex-col gap-1 w-full">
        <div class="flex items-center gap-1 w-full">
          <h3 class="text-[18px] font-bold text-ink-black leading-[28px] truncate">
            {{ machine.code }}
          </h3>
          <button
            v-if="canRename"
            type="button"
            class="flex size-6 shrink-0 items-center justify-center rounded text-ink hover:text-action-hover transition cursor-pointer"
            title="Edit Nama Vending Machine"
            @click.stop="startEdit"
          >
            <AppIcon name="tabler-edit" class="size-5" />
          </button>
        </div>
        <p class="text-[14px] text-ink leading-[20px] font-normal truncate" :title="machine.name">
          {{ machine.name }}
        </p>
        <p class="truncate text-[12px] leading-[16px] text-ink" :title="machine.type_machine">
          Tipe: {{ machine.type_machine || '-' }}
        </p>
      </div>

      <!-- Divider & Status Meta -->
      <div class="border-t border-line pt-[17px] flex flex-col gap-2 w-full">
        <!-- Suhu Row -->
        <div class="flex items-center text-[12px] text-ink leading-[16px]">
          <AppIcon name="thermometer" class="size-4 shrink-0 mr-2 text-ink" />
          <span>Suhu: {{ machine.temperature }}</span>
        </div>

        <!-- Terakhir Online Row -->
        <div class="flex items-start text-[12px] leading-[16px]">
          <AppIcon name="calendar-outline" class="size-4 shrink-0 mr-2 mt-0.5 text-ink" />
          <div class="flex flex-col">
            <span class="text-[12px] text-ink font-normal leading-[16px]">Terakhir Online</span>
            <span class="text-[12px] text-ink-black font-medium leading-[16px]">
              {{ machine.last_online || '-' }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
