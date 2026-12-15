<script setup lang="ts">
// Gross sales per period as bars (v1 components/sales-recap/trend-chart). One series, so no legend; the best
// period stands out and the table below the chart holds the same figures.
import { computed, ref, useTemplateRef } from 'vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import type { SalesRecapGroupBy, SalesRecapRow } from '@/types/salesRecap'
import { formatRupiah, formatRupiahCompact } from '@/utils/format'
import { formatCount, formatRecapPeriod, formatRecapPeriodShort } from '@/utils/salesRecap'

const props = defineProps<{
  rows: SalesRecapRow[]
  groupBy: SalesRecapGroupBy
}>()

const GRID_STEPS = 3
/** Above this many bars they get a fixed minimum width and the plot scrolls. */
const DENSE_FROM = 45

const { isMobile } = useBreakpoint()
const buttons = useTemplateRef<HTMLButtonElement[]>('buttons')

/** The bar under the pointer, focused or last tapped. */
const picked = ref<number | null>(null)

/** Index of the best period; -1 when fewer than two periods have sales, as there is nothing to compare. */
const best = computed(() => {
  const selling = props.rows.filter((row) => row.gross > 0)
  if (selling.length < 2) return -1
  const highest = Math.max(...selling.map((row) => row.gross))
  return props.rows.findIndex((row) => row.gross === highest)
})
const shownIndex = computed(() => {
  if (picked.value !== null) return picked.value
  return best.value >= 0 ? best.value : props.rows.findIndex((row) => row.gross > 0)
})
const shown = computed(() => props.rows[shownIndex.value])

/** Top of the axis, rounded up so the gridlines carry round amounts. */
const axisMax = computed(() => {
  const highest = Math.max(...props.rows.map((row) => row.gross), 0)
  if (!highest) return 1
  const rough = highest / GRID_STEPS
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= rough) ?? rough
  return step * GRID_STEPS
})
const gridlines = computed(() =>
  Array.from({ length: GRID_STEPS + 1 }, (_, i) => ({
    top: `${(i / GRID_STEPS) * 100}%`,
    label: formatRupiahCompact((axisMax.value / GRID_STEPS) * (GRID_STEPS - i)),
    baseline: i === GRID_STEPS,
  })),
)

const dense = computed(() => props.rows.length > DENSE_FROM)
/** Spread over the visible width; a scrolling plot gets one per 14 bars, so there is always one in view. */
const labelEvery = computed(() => {
  const spread = Math.max(1, Math.ceil(props.rows.length / (isMobile.value ? 4 : 8)))
  return dense.value ? Math.min(spread, 14) : spread
})

/** Evenly spaced labels plus the last one; one that would touch the last is left out. */
function showLabel(i: number) {
  const fromEnd = props.rows.length - 1 - i
  return fromEnd === 0 || (i % labelEvery.value === 0 && fromEnd >= labelEvery.value * 0.75)
}

/** Labels at the edges stay inside the plot. */
function labelSide(i: number) {
  if (props.rows.length > 1 && i === 0) return 'left-0'
  if (props.rows.length > 1 && i === props.rows.length - 1) return 'right-0'
  return 'left-1/2 -translate-x-1/2'
}

function barColor(i: number) {
  if (i === picked.value) return 'bg-primary-hover'
  return i === best.value || best.value < 0 ? 'bg-primary' : 'bg-primary/50'
}

/** The bars are one tab stop; arrows move between them. */
function move(event: KeyboardEvent, from: number) {
  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
  event.preventDefault()
  const to = from + (event.key === 'ArrowRight' ? 1 : -1)
  buttons.value?.[to]?.focus()
}
</script>

<template>
  <figure
    aria-label="Tren Penjualan"
    class="rounded-2xl border border-line-faint/50 bg-surface p-4 font-inter shadow-card md:px-8 md:py-6"
  >
    <!-- The height is reserved on phones, so reading another bar does not move the page. -->
    <figcaption class="mb-5 flex min-h-17 flex-wrap items-baseline justify-between gap-x-6 gap-y-1 md:min-h-6">
      <span class="text-sm font-semibold text-ink-strong">Tren Penjualan (Gross)</span>
      <span v-if="shown" class="text-sm text-ink" aria-live="polite">
        {{ formatRecapPeriod(shown.period, groupBy) }}
        <span
          v-if="shownIndex === best"
          class="rounded bg-primary-soft px-1.5 py-0.5 text-xs font-medium text-primary-hover"
        >
          Tertinggi
        </span>
        <strong class="mx-1 font-semibold text-ink-strong">{{ formatRupiah(shown.gross) }}</strong>
        · {{ formatCount(shown.transactions) }} trx · {{ formatCount(shown.qty) }} qty
      </span>
    </figcaption>

    <div class="flex gap-3">
      <div class="relative h-44 w-14 shrink-0 text-xs text-ink-muted tabular-nums md:h-52" aria-hidden="true">
        <span
          v-for="line in gridlines"
          :key="line.top"
          class="absolute right-0 -translate-y-1/2 whitespace-nowrap"
          :style="{ top: line.top }"
        >
          {{ line.label }}
        </span>
      </div>
      <div class="min-w-0 flex-1 overflow-x-auto">
        <div :style="{ minWidth: dense ? `${rows.length * 7}px` : undefined }">
          <div class="relative h-44 md:h-52">
            <div
              v-for="line in gridlines"
              :key="line.top"
              class="absolute inset-x-0 border-t"
              :class="line.baseline ? 'border-line-strong' : 'border-line-faint'"
              :style="{ top: line.top }"
            />
            <div
              role="group"
              aria-label="Penjualan per periode"
              class="absolute inset-0 flex"
              :class="dense ? 'gap-px' : 'gap-0.5'"
              @mouseleave="picked = null"
            >
              <!-- The button is the whole column, so short bars are as easy to reach as tall ones. -->
              <button
                v-for="(row, i) in rows"
                :key="row.period"
                ref="buttons"
                type="button"
                :aria-label="`${formatRecapPeriod(row.period, groupBy)}: ${formatRupiah(row.gross)}`"
                :tabindex="i === Math.max(shownIndex, 0) ? 0 : -1"
                class="flex h-full min-w-0 flex-1 items-end justify-center rounded-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-hover"
                @mouseenter="picked = i"
                @focus="picked = i"
                @click="picked = i"
                @keydown="move($event, i)"
              >
                <span
                  class="w-full max-w-14"
                  :class="[barColor(i), dense ? 'rounded-t-sm' : 'rounded-t']"
                  :style="{ height: `${(row.gross / axisMax) * 100}%` }"
                />
              </button>
            </div>
          </div>
          <div class="mt-2 flex h-4 text-xs text-ink-muted" :class="dense ? 'gap-px' : 'gap-0.5'" aria-hidden="true">
            <div v-for="(row, i) in rows" :key="row.period" class="relative min-w-0 flex-1">
              <span v-if="showLabel(i)" class="absolute whitespace-nowrap" :class="labelSide(i)">
                {{ formatRecapPeriodShort(row.period, groupBy) }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </figure>
</template>
