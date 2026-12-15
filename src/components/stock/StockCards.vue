<script setup lang="ts">
// Figma mobile: machines on Stok Vending (1097:62180) and the sheet behind ⋮ (1097:62427). Its "Lihat Stok" is
// left out: the page it opened was retired.
import { computed, ref } from 'vue'
import emptyIcon from '@/assets/stock/empty.svg'
import ActionSheet from '@/components/ui/ActionSheet.vue'
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import IconButton from '@/components/ui/IconButton.vue'
import type { StockMachine } from '@/types/stock'
import type { SheetAction } from '@/types/ui'
import { STOCK_TABS, stockBand, stockPercent } from '@/utils/stock'

const props = defineProps<{
  machines: StockMachine[]
  hasMore: boolean
  loading?: boolean
  error?: string | null
  emptyText: string
  /** Rows show checkboxes, and tapping one picks it. */
  selecting?: boolean
}>()

const emit = defineEmits<{
  retry: []
  more: []
  download: [machine: StockMachine]
}>()

const selected = defineModel<StockMachine[]>('selected', { required: true })
const selectedIds = computed(() => new Set(selected.value.map((machine) => machine.id)))

function toggle(machine: StockMachine, on: boolean) {
  selected.value = on ? [...selected.value, machine] : selected.value.filter((m) => m.id !== machine.id)
}

const bandStyles = {
  empty: { badge: 'border-critical-accent/50 bg-critical-bg text-critical-text', bar: '', text: 'text-critical-text' },
  low: {
    badge: 'border-critical-accent/50 bg-critical-bg text-critical-text',
    bar: 'mark-critical',
    text: 'text-critical-text',
  },
  mid: {
    badge: 'border-warning-accent/50 bg-warning-bg text-warning-text',
    bar: 'mark-warning',
    text: 'text-warning-text',
  },
  high: {
    badge: 'border-online-text/30 bg-online-bg text-online-text',
    bar: 'mark-online',
    text: 'text-online-text',
  },
}

const rows = computed(() =>
  props.machines.map((machine) => {
    const percent = stockPercent(machine.isi)
    if (percent === null) return { machine, percent, level: null }
    const band = stockBand(percent)
    return { machine, percent, level: { ...bandStyles[percent === 0 ? 'empty' : band], label: STOCK_TABS.find((tab) => tab.id === band)?.label } }
  }),
)

const ACTIONS: SheetAction[] = [{ key: 'download', label: 'Unduh Laporan', icon: 'download' }]
const actionMachine = ref<StockMachine | null>(null)

function closeActions() {
  actionMachine.value = null
}

function downloadActionMachine(machine: StockMachine | null) {
  if (machine) emit('download', machine)
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <div v-if="error" class="rounded-2xl bg-surface px-4 py-12 text-center text-sm text-ink shadow-card">
      {{ error }}
      <button type="button" class="min-h-11 px-3 font-bold text-action-hover hover:underline" @click="$emit('retry')">
        Coba lagi
      </button>
    </div>
    <div v-else-if="loading && !machines.length" class="divide-y divide-line rounded-2xl bg-surface shadow-card" aria-busy="true">
      <div v-for="i in 6" :key="i" class="p-4"><div class="h-20 animate-pulse rounded-lg bg-surface-muted" /></div>
    </div>
    <p v-else-if="!machines.length" class="rounded-2xl bg-surface px-4 py-12 text-center text-sm text-ink shadow-card">
      {{ emptyText }}
    </p>
    <ul
      v-else
      aria-label="Stok mesin"
      class="divide-y divide-line overflow-clip rounded-2xl bg-surface shadow-card"
      :aria-busy="loading"
    >
      <li v-for="{ machine, percent, level } in rows" :key="machine.id" :class="selecting && selectedIds.has(machine.id) && 'row-selected'">
        <component :is="selecting ? 'label' : 'div'" class="flex gap-3 px-4 pt-4 pb-2" :class="selecting && 'cursor-pointer'">
          <AppCheckbox
            v-if="selecting"
            :model-value="selectedIds.has(machine.id)"
            :label="`Pilih ${machine.vmcode}`"
            class="mt-1"
            @update:model-value="toggle(machine, $event)"
          />
          <div class="min-w-0 flex-1">
            <div class="flex items-start justify-between gap-3">
              <p class="min-w-0 text-sm font-bold break-all text-ink-black">{{ machine.vmcode }}</p>
              <span
                v-if="level"
                class="flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold"
                :class="level.badge"
              >
                <img v-if="percent === 0" :src="emptyIcon" alt="" class="size-3.5" />
                {{ percent }}%
              </span>
            </div>
            <p class="mt-0.5 truncate text-xs text-ink">{{ machine.name || '-' }}</p>
            <div
              v-if="level"
              class="mt-3 h-2 overflow-clip rounded-full bg-line"
              role="meter"
              :aria-label="`Level stok ${percent}%`"
              :aria-valuenow="percent ?? undefined"
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <div class="h-full rounded-full" :class="level.bar" :style="{ width: `${percent}%` }" />
            </div>
            <div class="mt-1 flex min-h-11 items-center justify-between">
              <span class="text-xs font-semibold" :class="level ? level.text : 'text-ink'">
                {{ level ? level.label : 'N/A' }}
              </span>
              <IconButton
                v-if="!selecting"
                :label="`Aksi untuk ${machine.vmcode}`"
                aria-haspopup="dialog"
                class="-mr-3 size-11"
                @click="actionMachine = machine"
              />
            </div>
          </div>
        </component>
      </li>
    </ul>
    <button
      v-if="!error && hasMore"
      type="button"
      class="min-h-11 w-full rounded-xl border border-line bg-surface text-sm font-bold text-action-hover focus-visible:outline-2 focus-visible:outline-action-hover"
      @click="$emit('more')"
    >
      Muat lebih banyak
    </button>

    <ActionSheet
      :open="actionMachine !== null"
      :title="actionMachine?.vmcode ?? ''"
      :subtitle="actionMachine?.name ?? undefined"
      :actions="ACTIONS"
      @close="closeActions"
      @select="downloadActionMachine(actionMachine)"
    />
  </div>
</template>
