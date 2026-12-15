<script setup lang="ts">
// Figma mobile: the strip under the dashboard's page bar (1097:56298).
import type { VendingStatus } from '@/types/vending'

defineProps<{
  /** null while unknown, shown as "-". */
  online: number | null
  offline: number | null
  /** Entries in "Perlu Perhatian"; the chip is left out when there are none. */
  attention: number
  activeStatus: VendingStatus | 'all'
}>()

defineEmits<{
  selectStatus: [status: 'online' | 'offline']
  showAttention: []
}>()

// The button is taller than the pill it shows, for tapping.
const buttonClass = 'flex min-h-11 items-center rounded-full focus-visible:outline-2 focus-visible:outline-action-hover'
const pillClass = 'flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold whitespace-nowrap'
const idleClass = 'border-line bg-surface text-ink-black'
const activeClass = 'border-selected-accent bg-selected-bg text-selected-text'
</script>

<template>
  <div
    role="group"
    aria-label="Ringkasan mesin"
    class="flex gap-2 overflow-x-auto border-b border-line bg-surface-muted px-4"
  >
    <button
      type="button"
      :aria-pressed="activeStatus === 'online'"
      :class="buttonClass"
      @click="$emit('selectStatus', 'online')"
    >
      <span :class="[pillClass, activeStatus === 'online' ? activeClass : idleClass]">
        <span class="size-2.5 rounded-full mark-online" />{{ online ?? '-' }} Online
      </span>
    </button>
    <button
      type="button"
      :aria-pressed="activeStatus === 'offline'"
      :class="buttonClass"
      @click="$emit('selectStatus', 'offline')"
    >
      <span :class="[pillClass, activeStatus === 'offline' ? activeClass : idleClass]">
        <span class="size-2.5 rounded-full mark-offline" />{{ offline ?? '-' }} Offline
      </span>
    </button>
    <button v-if="attention" type="button" :class="buttonClass" @click="$emit('showAttention')">
      <span :class="[pillClass, idleClass]">
        <span class="size-2.5 rounded-full mark-warning" />{{ attention }} Perlu perhatian
      </span>
    </button>
  </div>
</template>
