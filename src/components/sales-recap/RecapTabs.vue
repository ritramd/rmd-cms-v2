<script setup lang="ts">
// The three views of Rekap Penjualan (v1 pages/sales-recap/index.vue tablist). Not in Figma.
import type { RecapTab } from '@/types/salesRecap'
import { RECAP_TABS } from '@/utils/salesRecap'

const tab = defineModel<RecapTab>({ required: true })
</script>

<template>
  <div
    role="tablist"
    aria-label="Tampilan rekap"
    data-tour="recap-tabs"
    class="grid grid-cols-3 gap-1 rounded-xl border border-line bg-surface p-1 font-inter shadow-card"
  >
    <button
      v-for="item in RECAP_TABS"
      :key="item.id"
      type="button"
      role="tab"
      :aria-selected="tab === item.id"
      class="min-h-11 rounded-lg px-2 py-2 text-center transition-colors focus-visible:outline-2 focus-visible:outline-primary-hover md:px-4"
      :class="tab === item.id ? 'bg-primary-soft text-primary-hover' : 'text-ink hover:bg-surface-muted'"
      @click="tab = item.id"
    >
      <span class="block text-sm font-semibold whitespace-nowrap">{{ item.label }}</span>
      <span class="hidden text-xs text-ink-muted md:block">{{ item.description }}</span>
    </button>
  </div>
</template>
