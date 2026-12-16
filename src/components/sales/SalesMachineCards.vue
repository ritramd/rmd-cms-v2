<script setup lang="ts">
// Figma mobile: machine list on Penjualan (1097:60219). Phones only, rendered by SalesMachineTable.
import { RouterLink } from 'vue-router'
import devicesIcon from '@/assets/icons/devices.svg'
import chevronIcon from '@/assets/icons/line-chevron-right.svg'
import downloadIcon from '@/assets/sales/download.svg'
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import EntriesMore from '@/components/ui/EntriesMore.vue'
import TintedIcon from '@/components/ui/TintedIcon.vue'
import type { MachineSalesSummary, SalesMachine } from '@/types/sales'
import { formatRupiah } from '@/utils/format'
import { formatCount } from '@/utils/salesRecap'

const props = defineProps<{
  machines: SalesMachine[]
  total: number
  totalPages: number
  /** Where a row goes for a machine code. */
  detailPath: (code: string) => string
  /** Adds the period's transactions and sales to each machine. */
  salesSummary?: MachineSalesSummary
  /** Machine id whose single download is running. */
  downloadingId?: number | null
  loading?: boolean
  error?: string | null
  /** Download button on each row. */
  downloadable?: boolean
  /** Rows show checkboxes, and tapping one picks it instead of opening it. */
  selecting?: boolean
  selectedIds: Set<number>
  emptyText?: string
}>()

defineEmits<{
  retry: []
  download: [machine: SalesMachine]
  toggle: [machine: SalesMachine, on: boolean]
}>()

const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })

/** "12 transaksi · Rp 120.000" in the chosen period. */
function soldText(id: number): string | null {
  const summary = props.salesSummary
  if (!summary) return null
  if (summary.loading) return 'Memuat penjualan…'
  if (!summary.byMachine) return null
  const sold = summary.byMachine.get(id)
  return sold ? `${formatCount(sold.transactions)} transaksi · ${formatRupiah(sold.gross)}` : 'Belum ada penjualan'
}

const rowClass =
  'flex min-h-[72px] min-w-0 flex-1 items-center gap-3 py-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-action-hover'
</script>

<template>
  <div class="flex flex-col gap-4">
    <div v-if="error" role="alert" class="rounded-2xl bg-surface px-4 py-12 text-center text-sm text-ink shadow-card">
      {{ error }}
      <button type="button" class="min-h-11 px-3 font-bold text-action-hover hover:underline" @click="$emit('retry')">
        Coba lagi
      </button>
    </div>
    <div v-else-if="loading && !machines.length" class="divide-y divide-line rounded-2xl bg-surface shadow-card" aria-busy="true">
      <div v-for="i in 6" :key="i" class="flex h-[72px] items-center gap-3 px-4">
        <div class="size-9 shrink-0 animate-pulse rounded-lg bg-surface-muted" />
        <div class="h-8 flex-1 animate-pulse rounded-lg bg-surface-muted" />
      </div>
    </div>
    <p v-else-if="!machines.length" class="rounded-2xl bg-surface px-4 py-12 text-center text-sm text-ink shadow-card">
      {{ emptyText ?? 'Tidak ada mesin yang cocok.' }}
    </p>
    <ul
      v-else
      aria-label="Daftar mesin"
      class="divide-y divide-line overflow-clip rounded-2xl bg-surface shadow-card transition-opacity"
      :class="loading && 'opacity-60'"
      :aria-busy="loading"
    >
      <li v-for="machine in machines" :key="machine.id" class="flex items-center pr-2 pl-4" :class="selecting && selectedIds.has(machine.id) && 'row-selected'">
        <component
          :is="selecting ? 'label' : RouterLink"
          :to="selecting ? undefined : detailPath(machine.code)"
          :class="[rowClass, selecting && 'cursor-pointer']"
        >
          <span v-if="selecting" class="flex size-9 shrink-0 items-center justify-center">
            <AppCheckbox
              :model-value="selectedIds.has(machine.id)"
              :label="`Pilih ${machine.code}`"
              @update:model-value="$emit('toggle', machine, $event)"
            />
          </span>
          <span v-else class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-selected-bg">
            <TintedIcon :src="devicesIcon" color="bg-action" class="h-[22px] w-[18px]" />
          </span>
          <span class="min-w-0 flex-1">
            <span class="block truncate text-sm font-bold text-ink-black">{{ machine.code }}</span>
            <span class="block truncate text-xs text-ink">{{ machine.name || '-' }}</span>
            <span v-if="soldText(machine.id)" class="mt-0.5 block truncate text-xs font-semibold text-ink tabular-nums">{{ soldText(machine.id) }}</span>
          </span>
        </component>
        <template v-if="!selecting">
          <button
            v-if="downloadable"
            type="button"
            :aria-label="`Unduh penjualan ${machine.code}`"
            :disabled="downloadingId === machine.id"
            class="flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-action-hover disabled:cursor-wait disabled:opacity-50"
            @click="$emit('download', machine)"
          >
            <TintedIcon :src="downloadIcon" color="bg-action" class="size-4" />
          </button>
          <TintedIcon :src="chevronIcon" color="bg-neutral-accent" class="mr-1 size-4 shrink-0" />
        </template>
      </li>
    </ul>
    <EntriesMore
      v-if="!error && machines.length"
      v-model:page="page"
      v-model:page-size="pageSize"
      :count="machines.length"
      :total="total"
      :total-pages="totalPages"
      :loading="loading"
    />
  </div>
</template>
