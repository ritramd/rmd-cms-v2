<script setup lang="ts">
// Figma mobile: stock level tabs on Stok Vending (1097:62180), with the limits and colours of the desktop bars.
import { STOCK_TABS, type StockTab } from '@/utils/stock'

defineProps<{
  /** null until the machines are loaded. */
  counts: Record<StockTab, number> | null
}>()

const tab = defineModel<StockTab>({ required: true })

const idleColors: Record<StockTab, string> = {
  all: 'border-line bg-surface text-ink',
  low: 'border-danger/50 bg-danger-soft text-danger-strong',
  mid: 'border-warning/50 bg-warning-soft text-warning-strong',
  high: 'border-success/50 bg-success-soft text-success-strong',
}
</script>

<template>
  <!-- Scrolls sideways inside itself, up to the screen edges. -->
  <div role="tablist" aria-label="Level stok" class="-mx-4 flex gap-2 overflow-x-auto px-4">
    <button
      v-for="item in STOCK_TABS"
      :key="item.id"
      type="button"
      role="tab"
      :aria-selected="tab === item.id"
      class="min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-hover"
      :class="tab === item.id ? 'border-primary bg-primary text-white' : idleColors[item.id]"
      @click="tab = item.id"
    >
      {{ item.label }}<template v-if="counts"> ({{ counts[item.id] }})</template>
    </button>
  </div>
</template>
