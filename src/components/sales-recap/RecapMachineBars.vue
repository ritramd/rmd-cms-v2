<script setup lang="ts">
// The ten best selling machines as bars from zero (v1 components/sales-recap/machine-bars). The line below them
// reads out the machine that is pointed at, focused or tapped.
import { computed, ref } from 'vue'
import type { MachineRecapRow } from '@/types/salesRecap'
import { formatRupiah, formatRupiahCompact } from '@/utils/format'
import { formatCount } from '@/utils/salesRecap'

const props = defineProps<{
  machines: MachineRecapRow[]
  /** Machines without sales. */
  idleCount: number
}>()

defineEmits<{
  /** Show this machine's products. */
  drill: [machineId: number]
  showIdle: []
}>()

const SHOWN = 10

const top = computed(() =>
  props.machines
    .filter((machine) => machine.gross > 0)
    .sort((a, b) => b.gross - a.gross)
    .slice(0, SHOWN),
)
const pickedId = ref<number | null>(null)
const picked = computed(() => top.value.find((machine) => machine.machine_id === pickedId.value) ?? top.value[0])

const linkClass =
  'min-h-11 rounded-lg px-2 text-sm font-semibold text-action-hover hover:underline focus-visible:outline-2 focus-visible:outline-action-hover lg:min-h-9'
</script>

<template>
  <figure
    aria-label="Mesin dengan Penjualan Tertinggi"
    data-tour="recap-chart"
    class="rounded-2xl border border-line/50 bg-surface p-4 font-inter shadow-card md:px-8 md:py-6"
  >
    <figcaption class="mb-3 flex flex-wrap items-center justify-between gap-x-4">
      <span class="text-sm font-semibold text-ink-black">
        {{ top.length ? `${top.length} Mesin dengan Penjualan Tertinggi (Gross)` : 'Penjualan per Mesin (Gross)' }}
      </span>
      <button v-if="idleCount" type="button" class="-mx-2" :class="linkClass" @click="$emit('showIdle')">
        Lihat {{ formatCount(idleCount) }} mesin tanpa penjualan
      </button>
    </figcaption>
    <p v-if="!picked" class="py-8 text-center text-sm text-ink">Belum ada penjualan pada periode ini.</p>
    <template v-else>
      <ul>
        <li v-for="machine in top" :key="machine.machine_id">
          <button
            type="button"
            :aria-label="`${machine.code}, ${machine.name}: ${formatRupiah(machine.gross)}`"
            class="flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-left text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-action-hover lg:min-h-8"
            :class="picked.machine_id === machine.machine_id && 'bg-canvas'"
            @mouseenter="pickedId = machine.machine_id"
            @focus="pickedId = machine.machine_id"
            @click="pickedId = machine.machine_id"
          >
            <span class="w-24 shrink-0 truncate text-ink md:w-40">{{ machine.code }}</span>
            <span class="min-w-0 flex-1">
              <span
                class="block h-4 min-w-0.5 rounded-r bg-selected-accent"
                :style="{ width: `${(machine.gross / top[0].gross) * 100}%` }"
              />
            </span>
            <span class="w-20 shrink-0 text-right text-ink-black tabular-nums">{{ formatRupiahCompact(machine.gross) }}</span>
          </button>
        </li>
      </ul>
      <div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-3 text-sm text-ink">
        <p class="min-w-52 flex-1">
          <strong class="font-semibold text-ink-black">{{ picked.code }}</strong> — {{ picked.name }}
        </p>
        <p>
          {{ formatRupiah(picked.gross) }} · {{ formatCount(picked.transactions) }} trx · {{ formatCount(picked.qty) }} qty
        </p>
        <button type="button" class="-mx-2" :class="linkClass" @click="$emit('drill', picked.machine_id)">Lihat produk</button>
      </div>
    </template>
  </figure>
</template>
