<script setup lang="ts">
// Figma mobile: the row of filter pills over a card list (1097:62180, 1097:58953).
import type { FilterTab } from '@/types/ui'

defineProps<{
  /** Names the group for screen readers. */
  label: string
  items: FilterTab[]
}>()

const tab = defineModel<string>({ required: true })

const tones = {
  danger: 'border-danger/50 bg-danger-soft text-danger-strong',
  warning: 'border-warning/50 bg-warning-soft text-warning-strong',
  success: 'border-success/50 bg-success-soft text-success-strong',
}
</script>

<template>
  <!-- Scrolls sideways inside itself, up to the screen edges. -->
  <div role="tablist" :aria-label="label" class="-mx-4 flex gap-2 overflow-x-auto px-4">
    <button
      v-for="item in items"
      :key="item.id"
      type="button"
      role="tab"
      :aria-selected="tab === item.id"
      class="min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-hover"
      :class="
        tab === item.id
          ? 'border-primary bg-primary text-white'
          : item.tone
            ? tones[item.tone]
            : 'border-line bg-surface text-ink'
      "
      @click="tab = item.id"
    >
      {{ item.label }}<template v-if="item.count !== undefined"> ({{ item.count }})</template>
    </button>
  </div>
</template>
