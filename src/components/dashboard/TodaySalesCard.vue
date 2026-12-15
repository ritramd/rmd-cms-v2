<script setup lang="ts">
// Figma mobile: Penjualan Hari Ini card (1097:56298). Phones only; the desktop design has no such card.
import { computed } from 'vue'
import DailySalesBars from '@/components/dashboard/DailySalesBars.vue'
import type { SalesRecapRow } from '@/types/salesRecap'
import { formatRupiahCompact } from '@/utils/format'

const props = defineProps<{
  total: number | null
  /** Percent change vs. the same hours yesterday; missing on older backends. */
  growth?: number
  loading?: boolean
  error?: string | null
  /** Last seven days, today last; null leaves the chart out. */
  days: SalesRecapRow[] | null
}>()

defineEmits<{
  retry: []
}>()

const falling = computed(() => props.growth !== undefined && props.growth < 0)
const growthLabel = computed(() =>
  props.growth === undefined
    ? null
    : `${props.growth > 0 ? '+' : ''}${props.growth.toLocaleString('id-ID', { maximumFractionDigits: 1 })}% vs kemarin`,
)
</script>

<template>
  <section class="flex flex-col gap-2 rounded-2xl border border-white bg-surface p-4 shadow-card" :aria-busy="loading">
    <h2 class="text-sm font-medium text-ink-muted">Penjualan Hari Ini</h2>
    <template v-if="loading">
      <div class="h-7 w-24 animate-pulse rounded-lg bg-surface-muted" />
      <div class="h-16 animate-pulse rounded-lg bg-surface-muted" />
    </template>
    <div v-else-if="error" class="flex flex-col items-start gap-2">
      <p class="text-sm text-ink-muted">{{ error }}</p>
      <button type="button" class="max-md:min-h-11 text-sm font-bold text-primary hover:underline" @click="$emit('retry')">
        Coba lagi
      </button>
    </div>
    <template v-else>
      <p class="text-xl font-bold text-ink-strong">{{ formatRupiahCompact(total ?? 0) }}</p>
      <span
        v-if="growthLabel"
        class="inline-flex items-center gap-1 self-start rounded-full px-2 py-1 text-[11px] font-semibold"
        :class="falling ? 'bg-danger-soft text-danger-strong' : 'bg-success-soft text-success-strong'"
      >
        <!-- Takes the text color, which the trending-up icon (white, for the revenue card) cannot. -->
        <svg
          viewBox="0 0 16 16"
          class="size-3 shrink-0"
          :class="falling && '-scale-y-100'"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M1.5 11.5 6 7l3 3 5.5-5.5M10.5 4.5h4v4" />
        </svg>
        {{ growthLabel }}
      </span>
    </template>
    <DailySalesBars v-if="!loading && days?.length" :days="days" class="mt-auto pt-2" />
  </section>
</template>
