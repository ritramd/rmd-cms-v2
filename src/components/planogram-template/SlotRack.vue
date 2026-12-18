<script setup lang="ts">
// Digital rack of a template (v1 components/kelola-vending/rack.vue): a tile per slot. With `machineType` the
// shelves are as wide as that machine's; without it they hold ten slot numbers and wrap. Products from ProductPalette and other slots can be dropped on a tile; tapping does the same without a
// mouse. `locked` only shows the layout; `viewOnly` lets filled slots be picked, but nothing moves.
import { computed, ref } from 'vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { storageUrl } from '@/config/env'
import type { RackTile } from '@/types/planogramTemplate'
import { planogramStockLevel, SHELF_SLOTS as SHELF, STOCK_PILL } from '@/utils/planogram'
import { rackShelves, readDrag, startDrag, type RackDrag, type RackShelf } from '@/utils/planogramTemplate'

const props = defineProps<{
  tiles: RackTile[]
  selectedKey?: number | null
  locked?: boolean
  viewOnly?: boolean
  /** null for a template without a type. */
  machineType?: string | null
}>()

const emit = defineEmits<{
  pick: [key: number]
  drop: [key: number, dragged: RackDrag]
}>()

const layout = computed(() => (props.machineType === undefined ? null : rackShelves(props.tiles, props.machineType, !props.viewOnly)))
const shelves = computed<RackShelf<RackTile>[]>(() => {
  if (layout.value) return layout.value.shelves
  const map = new Map<number, RackTile[]>()
  const sorted = [...props.tiles].sort((a, b) => (a.slot ?? Infinity) - (b.slot ?? Infinity))
  for (const tile of sorted) {
    // Slots still without a number stand on a shelf of their own, at the end.
    const shelf = tile.slot ? Math.floor((tile.slot - 1) / SHELF) : Infinity
    map.set(shelf, [...(map.get(shelf) ?? []), tile])
  }
  return [...map].map(([shelf, tiles]) => ({
    shelf,
    label: shelf === Infinity ? 'Tanpa nomor' : `Rak ${shelf + 1} (Slot ${shelf * SHELF + 1}–${(shelf + 1) * SHELF})`,
    places: tiles.map((tile) => ({ tile })),
  }))
})

// Phones and tablets: a shelf of more than 6 slots stands in two even rows (8 → 4 + 4, 10 → 5 + 5, 12 → 6 + 6).
const MOBILE_ROW_MAX = 6
const { isMobile } = useBreakpoint()
const rowWidth = computed(() => {
  if (!layout.value) return 0
  const { columns } = layout.value
  return isMobile.value && columns > MOBILE_ROW_MAX ? Math.ceil(columns / 2) : columns
})
function placeStyle(column?: number, span = 1) {
  if (!column) return undefined
  const width = rowWidth.value
  const col = ((column - 1) % width) + 1
  // A double tile at the end of a row doesn't run into the next one.
  return { gridRow: `${Math.floor((column - 1) / width) + 1}`, gridColumn: `${col} / span ${Math.min(span, width - col + 1)}` }
}

const pickable = (tile: RackTile) => !props.locked && (!props.viewOnly || !!tile.name)

const overKey = ref<number | null>(null)
const draggedKey = ref<number | null>(null)

function onDragStart(event: DragEvent, tile: RackTile) {
  draggedKey.value = tile.key
  startDrag(event, { kind: 'slot', key: tile.key })
}
function onDragOver(event: DragEvent, tile: RackTile) {
  if (props.locked || props.viewOnly) return
  event.preventDefault() // makes the tile accept the drop
  overKey.value = tile.key
}
function onDragLeave(tile: RackTile) {
  if (overKey.value === tile.key) overKey.value = null
}
function onDrop(event: DragEvent, tile: RackTile) {
  overKey.value = null
  draggedKey.value = null
  if (props.locked || props.viewOnly) return
  event.preventDefault()
  const dragged = readDrag(event)
  if (dragged) emit('drop', tile.key, dragged)
}
function onDragEnd() {
  overKey.value = null
  draggedKey.value = null
}

function pick(tile: RackTile) {
  if (pickable(tile)) emit('pick', tile.key)
}

function tileClass(tile: RackTile): string {
  if (overKey.value === tile.key && draggedKey.value !== tile.key) return 'border-action bg-selected-bg ring-2 ring-action/40'
  if (props.selectedKey === tile.key) return 'border-action bg-surface ring-2 ring-action/40'
  if (tile.error) return 'border-critical-accent bg-critical-bg'
  if (tile.changed) return tile.name ? 'border-warning-accent bg-warning-bg' : 'border-dashed border-warning-accent bg-warning-bg'
  if (!tile.name) return 'border-dashed border-control-border/60 bg-surface-muted'
  return 'border-line bg-surface'
}

const describe = (tile: RackTile) =>
  [
    `Slot ${tile.slot ?? 'tanpa nomor'}: ${tile.name ?? 'kosong'}`,
    tile.stock !== undefined ? `stok ${tile.stock}` : null,
    tile.name && tile.capacity !== null ? `kapasitas ${tile.capacity}` : null,
    tile.changed ? 'beda dari mesin acuan' : null,
    tile.error,
  ]
    .filter(Boolean)
    .join(', ')
</script>

<template>
  <div
    class="@container flex flex-col font-inter"
    :class="layout ? 'gap-2 md:gap-3' : 'gap-3'"
    :style="layout && { maxWidth: `${rowWidth * 10}rem` }"
  >
    <section v-for="{ shelf, label, places } in shelves" :key="shelf" class="rounded-xl border border-line bg-canvas"
      :class="layout ? 'p-1 md:p-2' : 'p-2'"
      :aria-label="label"
    >
      <p class="mb-1.5 px-1 text-xs font-semibold text-ink">{{ label }}</p>
      <ul
        class="grid"
        :class="layout ? 'grid-flow-dense gap-0.5 md:gap-1' : 'grid-cols-3 gap-1.5 @md:grid-cols-5 @4xl:grid-cols-10'"
        :style="layout && { gridTemplateColumns: `repeat(${rowWidth}, minmax(0, 1fr))` }"
      >
        <li
          v-for="{ tile, column, span } in places"
          :key="tile.key"
          :data-slot="tile.slot"
          class="min-w-0"
          :class="layout && '@container'"
          :style="placeStyle(column, span)"
        >
          <!-- A narrow tile shows number, photo and capacity; the name is one tap away.
               Not a <button>: Firefox doesn't start a drag on one. -->
          <div
            :role="pickable(tile) ? 'button' : undefined"
            :tabindex="pickable(tile) ? 0 : undefined"
            :aria-label="pickable(tile) ? describe(tile) : undefined"
            :aria-pressed="locked || viewOnly ? undefined : selectedKey === tile.key"
            :data-invalid-slot="tile.error ? '' : undefined"
            :draggable="!locked && !viewOnly && !!tile.name"
            class="flex h-full min-h-18 flex-col items-center overflow-hidden rounded-md border p-0.5 text-center @min-[4.5rem]:min-h-30 @min-[4.5rem]:rounded-lg @min-[4.5rem]:p-1.5 transition-colors select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover"
            :class="[
              tileClass(tile),
              pickable(tile) && (tile.name && !viewOnly ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'),
              viewOnly && tile.name && 'hover:border-action',
              draggedKey === tile.key && 'opacity-40',
            ]"
            @click="pick(tile)"
            @keydown.enter.prevent="pick(tile)"
            @keydown.space.prevent="pick(tile)"
            @dragstart="onDragStart($event, tile)"
            @dragover="onDragOver($event, tile)"
            @dragleave="onDragLeave(tile)"
            @drop="onDrop($event, tile)"
            @dragend="onDragEnd"
          >
            <span class="pointer-events-none flex w-full flex-wrap items-baseline justify-center text-[11px] @min-[4.5rem]:flex-nowrap @min-[4.5rem]:justify-between text-ink tabular-nums">
              <b class="text-ink-black">{{ tile.slot ?? '?' }}</b>
              <span
                v-if="tile.stock !== undefined"
                class="rounded-full px-1.5 font-semibold"
                :class="STOCK_PILL[planogramStockLevel({ stock: tile.stock, capacity: tile.capacity ?? 0 })]"
              >
                {{ tile.stock }}/{{ tile.capacity ?? '?' }}
              </span>
              <span v-else-if="tile.name" class="hidden @min-[4.5rem]:inline">{{ tile.capacity ?? '?' }} pcs</span>
            </span>
            <template v-if="tile.name">
              <img v-if="tile.photo" :src="storageUrl(tile.photo) ?? ''" alt="" loading="lazy" class="pointer-events-none my-auto h-8 max-w-full object-contain @min-[4.5rem]:my-0 @min-[4.5rem]:h-12" />
              <span class="pointer-events-none my-auto line-clamp-2 w-full text-[9px] leading-tight wrap-anywhere text-ink-black @min-[4.5rem]:text-[11px]"
                :class="tile.photo && 'hidden @min-[4.5rem]:[display:-webkit-box]'"
              >{{ tile.name }}</span>
              <span class="pointer-events-none text-[10px] leading-none text-ink tabular-nums @min-[4.5rem]:hidden">{{ tile.capacity ?? '?' }}</span>
            </template>
            <span v-else class="pointer-events-none my-auto text-sm text-ink"><template v-if="locked || viewOnly"><span class="hidden @min-[4.5rem]:inline">Kosong</span></template><template v-else>+</template></span>
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>
