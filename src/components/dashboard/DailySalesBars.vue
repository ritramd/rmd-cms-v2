<script setup lang="ts">
// Figma mobile: bars in the Penjualan Hari Ini card (1097:56298). One bar per day, today last and highlighted.
import { computed, ref } from 'vue'
import type { SalesRecapRow } from '@/types/salesRecap'
import { formatRupiah } from '@/utils/format'
import { formatRecapPeriod } from '@/utils/salesRecap'

const props = defineProps<{
  days: SalesRecapRow[]
}>()

const selectedPeriod = ref<string | null>(null)

const bars = computed(() => {
  const highest = Math.max(...props.days.map((day) => day.gross), 0)
  return props.days.map((day, i) => ({
    period: day.period,
    date: formatRecapPeriod(day.period, 'day'),
    amount: formatRupiah(day.gross),
    height: highest > 0 ? `${(day.gross / highest) * 100}%` : '0%',
    isToday: i === props.days.length - 1,
  }))
})
const selected = computed(() => bars.value.find((bar) => bar.period === selectedPeriod.value))

function toggle(period: string) {
  selectedPeriod.value = selectedPeriod.value === period ? null : period
}

function barColor(bar: { period: string; isToday: boolean }) {
  if (bar.period === selectedPeriod.value) return 'bg-ink-black'
  return bar.isToday ? 'bg-action-pressed' : 'bg-selected-accent'
}
</script>

<template>
  <div>
    <div role="group" aria-label="Penjualan 7 hari terakhir" class="flex h-12">
      <!-- The button is the whole column, so short bars are as easy to tap as tall ones. -->
      <button
        v-for="bar in bars"
        :key="bar.period"
        type="button"
        :aria-label="`${bar.date}: ${bar.amount}`"
        :aria-pressed="bar.period === selectedPeriod"
        class="flex h-full min-w-0 flex-1 items-end justify-center rounded-sm px-px focus-visible:outline-2 focus-visible:outline-action-hover"
        @click="toggle(bar.period)"
      >
        <span class="min-h-0.5 w-full max-w-6 rounded-t" :class="barColor(bar)" :style="{ height: bar.height }" />
      </button>
    </div>
    <!-- Two lines are always reserved, so tapping a bar does not move the page. -->
    <div class="mt-1.5 min-h-8 text-xs text-ink" aria-live="polite">
      <template v-if="selected">
        <p>{{ selected.date }}</p>
        <p class="font-bold text-ink-black">{{ selected.amount }}</p>
      </template>
      <p v-else>7 hari terakhir</p>
    </div>
  </div>
</template>
