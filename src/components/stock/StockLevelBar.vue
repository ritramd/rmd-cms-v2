<script setup lang="ts">
// Figma: "Levelstock" (250:6322 / 250:6350 / 250:6370) as used in the Stok Vending table (399:12260):
// a 32px pill filled to the stock level, box icon on the left, percentage on the right.
// Empty is a white pill with a red outline and the "dangerous" icon.
import { computed } from 'vue'
import emptyIcon from '@/assets/stock/empty.svg'
import levelIcon from '@/assets/stock/level.svg'
import TintedIcon from '@/components/ui/TintedIcon.vue'
import { stockBand } from '@/utils/stock'

const props = defineProps<{
  /** 0–100, or null when the machine has no capacity set. */
  value: number | null
}>()

const percent = computed(() => (props.value === null ? null : Math.round(Math.min(Math.max(props.value, 0), 100))))

const fillWidth = computed(() => `max(${percent.value}%, 2.75rem)`)

// Same bands as the dashboard's StockProgress.
const fillColor = computed(
  () => ({ low: 'bg-critical-accent', mid: 'bg-warning-accent', high: 'bg-online-accent' })[stockBand(percent.value ?? 0)],
)
</script>

<template>
  <div
    class="relative flex h-8 w-full items-center gap-1 overflow-clip rounded-2xl bg-surface px-4 font-inter text-sm font-bold"
    :class="percent === 0 ? 'border border-critical-accent' : percent !== null && 'border border-neutral-accent'"
    role="meter"
    :aria-valuenow="percent ?? undefined"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-label="percent === null ? 'Level stok tidak diketahui' : `Level stok ${percent}%`"
  >
    <template v-if="percent === null">
      <span class="relative flex-1 text-right font-medium text-ink">N/A</span>
    </template>
    <template v-else-if="percent === 0">
      <img :src="emptyIcon" alt="" class="relative shrink-0" />
      <span class="relative flex-1 text-right text-critical-text">0%</span>
    </template>
    <template v-else>
      <!-- The fill is at least as wide as the icon so it stays visible on low levels. Black reads on
           orange and lime; on red there's only the icon, in white. -->
      <span
        class="absolute inset-y-0 left-0"
        :class="[fillColor, percent === 100 ? 'rounded-2xl' : 'rounded-l-2xl']"
        :style="{ width: fillWidth }"
      />
      <span class="absolute inset-0 flex items-center gap-1 px-4 text-ink-black" aria-hidden="true">
        <TintedIcon :src="levelIcon" :color="fillColor === 'bg-critical-accent' ? 'bg-white' : 'bg-ink-black'" class="size-6 shrink-0" />
        <span class="flex-1 text-right">{{ percent }}%</span>
      </span>
    </template>
  </div>
</template>
