<script setup lang="ts">
// Digital rack of a template (v1 components/kelola-vending/rack.vue): a tile per slot, ten slot numbers per
// shelf. Products from ProductPalette and other slots can be dropped on a tile; tapping does the same without a
// mouse. `locked` only shows the layout; `viewOnly` lets filled slots be picked, but nothing moves.
import { computed, ref } from 'vue'
import { storageUrl } from '@/config/env'
import type { RackTile } from '@/types/planogramTemplate'
import { planogramStockLevel, SHELF_SLOTS as SHELF, STOCK_PILL } from '@/utils/planogram'
import { readDrag, startDrag, type RackDrag } from '@/utils/planogramTemplate'

const props = defineProps<{
  tiles: RackTile[]
  selectedKey?: number | null
  locked?: boolean
  viewOnly?: boolean
}>()

const emit = defineEmits<{
  pick: [key: number]
  drop: [key: number, dragged: RackDrag]
}>()

const shelves = computed(() => {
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
    tiles,
  }))
})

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
  <div class="@container flex flex-col gap-3 font-inter">
    <section v-for="{ shelf, label, tiles: shelfTiles } in shelves" :key="shelf" class="rounded-xl border border-line bg-canvas p-2" :aria-label="label">
      <p class="mb-1.5 px-1 text-xs font-semibold text-ink">{{ label }}</p>
      <ul class="grid grid-cols-3 gap-1.5 @md:grid-cols-5 @4xl:grid-cols-10">
        <li v-for="tile in shelfTiles" :key="tile.key" :data-slot="tile.slot">
          <!-- Not a <button>: Firefox doesn't start a drag on one. -->
          <div
            :role="pickable(tile) ? 'button' : undefined"
            :tabindex="pickable(tile) ? 0 : undefined"
            :aria-label="pickable(tile) ? describe(tile) : undefined"
            :aria-pressed="locked || viewOnly ? undefined : selectedKey === tile.key"
            :data-invalid-slot="tile.error ? '' : undefined"
            :draggable="!locked && !viewOnly && !!tile.name"
            class="flex h-30 flex-col items-center rounded-lg border p-1.5 text-center transition-colors select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover"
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
            <span class="pointer-events-none flex w-full items-baseline justify-between text-[11px] text-ink tabular-nums">
              <b class="text-ink-black">{{ tile.slot ?? '?' }}</b>
              <span
                v-if="tile.stock !== undefined"
                class="rounded-full px-1.5 font-semibold"
                :class="STOCK_PILL[planogramStockLevel({ stock: tile.stock, capacity: tile.capacity ?? 0 })]"
              >
                {{ tile.stock }}/{{ tile.capacity ?? '?' }}
              </span>
              <span v-else-if="tile.name">{{ tile.capacity ?? '?' }} pcs</span>
            </span>
            <template v-if="tile.name">
              <img v-if="tile.photo" :src="storageUrl(tile.photo) ?? ''" alt="" loading="lazy" class="pointer-events-none h-12 max-w-full object-contain" />
              <span class="pointer-events-none my-auto line-clamp-2 w-full text-[11px] leading-tight break-words text-ink-black">{{ tile.name }}</span>
            </template>
            <span v-else class="pointer-events-none my-auto text-sm text-ink">{{ locked || viewOnly ? 'Kosong' : '+' }}</span>
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>
