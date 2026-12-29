<script setup lang="ts">
// Figma mobile: a machine in Daftar Mesin (1097:56509). Phones only; wider screens use VendingTableRow.
import { computed } from 'vue'
import IconButton from '@/components/ui/IconButton.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import type { VendingMachine } from '@/types/vending'
import { formatRupiah, formatTemperature } from '@/utils/format'
import { formatCount } from '@/utils/salesRecap'
import { stockBand } from '@/utils/stock'

const props = defineProps<{
  machine: VendingMachine
  /** Today's transactions; the tile is left out when unknown. */
  transactions?: number
}>()

defineEmits<{
  actions: []
}>()

const stock = computed(() =>
  props.machine.stock === null ? null : Math.round(Math.min(Math.max(props.machine.stock, 0), 100)),
)
const stockColor = computed(
  () => ({ low: 'mark-critical', mid: 'mark-warning', high: 'mark-online' })[stockBand(stock.value ?? 0)],
)
const tileClass = 'flex min-w-0 flex-col gap-1 rounded-xl bg-surface-muted p-2.5'
</script>

<template>
  <article :aria-label="machine.name" class="rounded-2xl border border-white bg-surface px-4 pt-4 pb-1 shadow-card">
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0">
        <h3 class="text-base font-bold break-words text-ink-black">{{ machine.name }}</h3>
        <p class="truncate text-xs text-ink">
          ID: #{{ machine.id }}
          <template v-if="machine.temperature !== null"> · Suhu {{ formatTemperature(machine.temperature) }}</template>
        </p>
      </div>
      <StatusBadge :status="machine.status" class="shrink-0" />
    </div>

    <div
      class="mt-3 grid gap-2"
      :class="transactions === undefined ? 'grid-cols-2' : 'grid-cols-[1fr_1.35fr_0.95fr]'"
    >
      <div :class="tileClass">
        <p class="text-xs text-ink">Kapasitas</p>
        <p class="text-sm font-bold text-ink-black">{{ stock === null ? 'N/A' : `${stock}%` }}</p>
        <div
          class="mt-auto h-2 overflow-clip rounded-full bg-line"
          role="progressbar"
          aria-label="Kapasitas stok"
          :aria-valuenow="stock ?? undefined"
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <div v-if="stock !== null" class="h-full rounded-full" :class="stockColor" :style="{ width: `${stock}%` }" />
        </div>
      </div>
      <div :class="tileClass">
        <p class="text-xs text-ink">Penjualan</p>
        <p class="text-sm font-bold text-ink-black">
          {{ machine.revenue === undefined ? '—' : formatRupiah(machine.revenue) }}
        </p>
      </div>
      <div v-if="transactions !== undefined" :class="tileClass">
        <p class="text-xs text-ink">Transaksi</p>
        <p class="text-sm font-bold text-ink-black">{{ formatCount(transactions) }}</p>
      </div>
    </div>

    <div class="mt-3 flex items-center justify-between border-t border-line">
      <RouterLink
        :to="`/vending-sales/${machine.id}`"
        class="flex min-h-11 items-center text-sm font-bold text-action-hover focus-visible:outline-2 focus-visible:outline-action-hover"
      >
        Lihat Detail
      </RouterLink>
      <IconButton
        :label="`Aksi untuk ${machine.name}`"
        aria-haspopup="dialog"
        class="-mr-2 size-11"
        @click="$emit('actions')"
      />
    </div>
  </article>
</template>
