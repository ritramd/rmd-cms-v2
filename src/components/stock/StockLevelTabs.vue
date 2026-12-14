<script setup lang="ts">
// Figma mobile: stock level tabs on Stok Vending (1097:62180), with the limits and colours of the desktop bars.
import { computed } from 'vue'
import FilterTabs from '@/components/ui/FilterTabs.vue'
import { STOCK_TABS, type StockTab } from '@/utils/stock'

const props = defineProps<{
  /** null until the machines are loaded. */
  counts: Record<StockTab, number> | null
}>()

const tab = defineModel<StockTab>({ required: true })

const TONES = { all: undefined, low: 'danger', mid: 'warning', high: 'success' } as const
const items = computed(() => STOCK_TABS.map((item) => ({ ...item, tone: TONES[item.id], count: props.counts?.[item.id] })))
</script>

<template>
  <FilterTabs :model-value="tab" label="Level stok" :items="items" @update:model-value="tab = $event as StockTab" />
</template>
