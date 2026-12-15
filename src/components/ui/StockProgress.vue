<script setup lang="ts">
// Figma: stock bar inside Component 9 (11:1006); low is red, mid orange, enough lime.
import { computed } from 'vue'
import { stockBand } from '@/utils/stock'

const props = defineProps<{
  /** 0–100, or null when unknown. */
  value: number | null
}>()

const percent = computed(() => (props.value === null ? null : Math.round(Math.min(Math.max(props.value, 0), 100))))

const barColor = computed(
  () => ({ low: 'mark-critical', mid: 'mark-warning', high: 'mark-online' })[stockBand(percent.value ?? 0)],
)
</script>

<template>
  <div class="flex items-center gap-2">
    <div
      class="h-2 w-24 shrink-0 overflow-clip rounded-full bg-canvas"
      role="progressbar"
      :aria-valuenow="percent ?? undefined"
      aria-valuemin="0"
      aria-valuemax="100"
    >
      <div v-if="percent !== null" class="h-full rounded-full" :class="barColor" :style="{ width: `${percent}%` }" />
    </div>
    <span class="text-xs font-bold" :class="percent === null ? 'text-ink' : 'text-ink'">
      {{ percent === null ? 'N/A' : `${percent}%` }}
    </span>
  </div>
</template>
