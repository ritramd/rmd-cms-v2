<script setup lang="ts">
// Each product's part of gross sales: the five best sellers plus one slice for the others
// (v1 components/sales-recap/product-donut). The list beside the ring names every slice with its amount, so the
// colours never carry the meaning alone.
import { computed, ref, watch } from 'vue'
import type { ProductRecapRow } from '@/types/salesRecap'
import { formatRupiah } from '@/utils/format'
import { formatCount, recapPercent } from '@/utils/salesRecap'

const props = defineProps<{
  /** Best sellers first. */
  products: ProductRecapRow[]
  gross: number
}>()

defineEmits<{ showAll: [] }>()

/** Told apart in this order with any kind of colour blindness; no status colours. */
const COLORS = ['#2563eb', '#eb6834', '#1baf7a', '#eda100', '#8b5cf6']
const OTHERS_COLOR = '#cbd5e1'
const RADIUS = 42
const LENGTH = 2 * Math.PI * RADIUS
/** White space between slices. */
const GAP = 1.2

const slices = computed(() => {
  const selling = props.products.filter((row) => row.gross > 0).sort((a, b) => b.gross - a.gross)
  const others = selling.slice(COLORS.length)
  const list = selling
    .slice(0, COLORS.length)
    .map((row, i) => ({ name: row.product, gross: row.gross, color: COLORS[i], short: `#${i + 1}` }))
  if (others.length) {
    list.push({
      name: `${formatCount(others.length)} produk lainnya`,
      gross: others.reduce((sum, row) => sum + row.gross, 0),
      color: OTHERS_COLOR,
      short: 'Lainnya',
    })
  }
  let before = 0
  return list.map((slice) => {
    const percent = recapPercent(slice.gross, props.gross)
    const length = (percent / 100) * LENGTH
    const drawn = { ...slice, percent, dash: Math.max(length - (list.length > 1 ? GAP : 0), 0.5), offset: -before }
    before += length
    return drawn
  })
})

/** The slice under the pointer, focused or last tapped. */
const picked = ref<number | null>(null)
watch(
  () => props.products,
  () => (picked.value = null),
)

const center = computed(() => {
  const slice = picked.value === null ? undefined : slices.value[picked.value]
  if (slice) return { percent: slice.percent, label: slice.short }
  const top = slices.value.slice(0, COLORS.length)
  return { percent: top.reduce((sum, s) => sum + s.percent, 0), label: `Top ${top.length} produk` }
})

const formatPercent = (percent: number) =>
  `${percent.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`
</script>

<template>
  <figure
    aria-label="Kontribusi Produk"
    data-tour="recap-chart"
    class="rounded-2xl border border-line/50 bg-surface p-4 font-inter shadow-card md:px-8 md:py-6"
  >
    <figcaption class="text-sm font-semibold text-ink-black">Kontribusi Produk (Gross)</figcaption>
    <p v-if="!slices.length" class="py-8 text-center text-sm text-ink">Belum ada penjualan pada periode ini.</p>
    <div v-else class="mt-4 flex flex-col items-center gap-4 md:flex-row md:gap-10">
      <svg viewBox="0 0 120 120" class="size-44 shrink-0 md:size-52" aria-hidden="true">
        <g transform="rotate(-90 60 60)">
          <circle
            v-for="(slice, i) in slices"
            :key="slice.short"
            cx="60"
            cy="60"
            :r="RADIUS"
            fill="none"
            stroke-width="16"
            :stroke="slice.color"
            :stroke-dasharray="`${slice.dash} ${LENGTH}`"
            :stroke-dashoffset="slice.offset"
            :opacity="picked === null || picked === i ? 1 : 0.35"
            class="transition-opacity"
            @mouseenter="picked = i"
            @mouseleave="picked = null"
            @click="picked = i"
          />
        </g>
        <text x="60" y="61" text-anchor="middle" class="fill-ink-black text-[14px] font-bold">
          {{ formatPercent(center.percent) }}
        </text>
        <text x="60" y="73" text-anchor="middle" class="fill-ink text-[8px]">{{ center.label }}</text>
      </svg>
      <div class="w-full min-w-0 flex-1">
        <ul>
          <li v-for="(slice, i) in slices" :key="slice.short">
            <button
              type="button"
              class="flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-left text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-action-hover lg:min-h-9"
              :class="picked === i && 'bg-canvas'"
              @mouseenter="picked = i"
              @mouseleave="picked = null"
              @focus="picked = i"
              @blur="picked = null"
              @click="picked = i"
            >
              <span class="size-3 shrink-0 rounded-sm" :style="{ background: slice.color }" />
              <span class="min-w-0 flex-1 truncate text-ink" :title="slice.name">{{ slice.name }}</span>
              <span class="shrink-0 font-semibold text-ink-black tabular-nums">{{ formatRupiah(slice.gross) }}</span>
              <span class="w-13 shrink-0 text-right text-ink tabular-nums">{{ formatPercent(slice.percent) }}</span>
            </button>
          </li>
        </ul>
        <button
          type="button"
          class="min-h-11 rounded-lg px-2 text-sm font-semibold text-action-hover hover:underline focus-visible:outline-2 focus-visible:outline-action-hover lg:min-h-9"
          @click="$emit('showAll')"
        >
          Lihat semua produk
        </button>
      </div>
    </div>
  </figure>
</template>
