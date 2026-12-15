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
  danger: 'border-critical-accent/50 bg-critical-bg text-critical-text',
  warning: 'border-warning-accent/50 bg-warning-bg text-warning-text',
  success: 'border-online-text/30 bg-online-bg text-online-text',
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
      class="min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-action-hover"
      :class="
        tab === item.id
          ? 'border-selected-accent bg-action text-white'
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
